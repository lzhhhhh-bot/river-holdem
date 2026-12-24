'use strict';
// Room authority lives in the host tab. Only per-seat snapshots cross the wire.
const Room = (() => {
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codeOf=n=>Array.from({length:n},()=>chars[Poker.rand(chars.length)]).join('');
  const clean=s=>typeof s==='string'?s.trim().replace(/[\x00-\x1F\u202a-\u202e\u2066-\u2069]/g,'').slice(0,10):'';
  const key=code=>'river-session-'+code;
  let peer,game,timer,waiter,channel,mode='practice',room='',me='host',live=false;
  let epoch=0,connections=new Map(),tokens=new Map(),hooks,deadline=0,serial=0;
  let relay,heartbeat,retry,signaling,notifyTimer,token='',tokenRoom='',attempt=0;
  const releases=new Map(),kicked=new Set();
  function leave(){
    if(mode==='guest'&&channel?.open&&live){
      channel.send({type:'leave'});
      // Let the leave message flush before tearing down the transport.
      channel=null;
    }
  }
  function stop(){
    epoch++;clearTimeout(timer);clearTimeout(waiter);clearTimeout(retry);clearInterval(heartbeat);
    clearTimeout(signaling);clearTimeout(notifyTimer);live=false;
    hooks?.voiceStop?.();
    if(mode==='guest'&&channel?.open)channel.close();
    if(mode==='host')for(const c of connections.values())if(c.open)c.send({type:'end'});
    const old=peer,bridge=relay;relay=null;
    setTimeout(()=>{old?.destroy();bridge?.stop()},350);
    for(const t of releases.values())clearTimeout(t);
    releases.clear();kicked.clear();connections.clear();tokens.clear();peer=null;channel=null;deadline=0;
  }
  function practice(name){
    stop();mode='practice';room='';me='host';game=Poker.fresh();
    Poker.seat(game,me,name);
    for(const n of ['竹子','橘老板','大黄'])Poker.seat(game,n,n,true);
    game.dealer=0;Poker.start(game);update();
  }
  function auto(p){
    let o=Poker.options(game),[a,b]=p.cards;
    let strong=a[0]===b[0]||('AKQ'.includes(a[0])&&'AKQ'.includes(b[0]));
    if(game.board.length)strong=Poker.best([...p.cards,...game.board])>=2*15**5;
    let roll=Math.random(),t='call',to=0;
    if(!p.online)t=o.call?'fold':'call';
    else if(o.call&&!strong&&roll<(o.call>60?.64:.14))t='fold';
    else if(o.raise&&roll>(strong?.72:.94)&&game.price<70){
      t='raise';to=Math.min(o.max,Math.max(o.min,game.price+10));
    }
    if(Poker.act(game,p.id,t,to,game.revision))update();
  }
  function update(until=0){
    clearTimeout(timer);deadline=0;
    const p=game.players[game.turn];
    if(p){
      if(p.bot)timer=setTimeout(()=>auto(p),740);
      else if(mode==='host'){
        const rev=game.revision;deadline=until||Date.now()+Poker.TURN_MS;
        timer=setTimeout(()=>{
          if(game.revision===rev&&Poker.act(game,p.id,Poker.options(game).call?'fold':'call',0,rev))update();
        },Math.max(0,deadline-Date.now()));
      }
    }
    broadcast();
  }
  function release(id,reason){
    if(mode!=='host'||id==='host')return;
    const actor=game.players[game.turn],phase=game.phase;
    if(!Poker.vacate(game,id,reason))return;
    clearTimeout(releases.get(id));releases.delete(id);
    for(const [k,v] of tokens)if(v===id){
      tokens.delete(k);
      if(reason==='被房主移出')kicked.add(k);
    }
    const c=connections.get(id);
    connections.delete(id);
    if(c?.open){
      if(reason==='被房主移出')c.send({type:'kicked'});
      setTimeout(()=>c.close(),500);
    }
    // Removing a different seat must not grant the current player extra time.
    update(actor===game.players[game.turn]&&phase===game.phase?deadline:0);
  }
  function broadcast(){
    if(mode==='host')for(const [id,c] of connections)if(c.open){
      const state=Poker.view(game,id);
      const latest=game.history[0]?.hand||0;
      if(c.protocol2&&c.sentHistory===latest)delete state.history;
      c.sentHistory=latest;
      c.send({type:'state',version:2,id,game:state,remaining:Math.max(0,deadline-Date.now())});
    }
    hooks.show(Poker.view(game,me),me,mode,room,deadline);
  }
  function handle(id,msg){
    const p=game.players.find(p=>p.id===id);
    if(!p||!p.online||!msg)return;
    if(msg.type==='mic'&&p.voice&&typeof msg.on==='boolean'){
      if(p.mic!==msg.on){p.mic=msg.on;broadcast()}
      return;
    }
    if(msg.type==='rtc'){
      // Bind both endpoints to the current seats; never trust a sender supplied by a guest.
      const target=game.players.find(q=>q.id===msg.to&&q.online&&q.voice&&q.voice===msg.session);
      if(!p.voice||!target||target===p||!(p.mic||target.mic))return;
      if(typeof msg.signal!=='string'||msg.signal.length>16000)return;
      const packet={type:'rtc',from:id,session:p.voice,signal:msg.signal};
      if(target.id==='host')hooks.signal?.(packet);
      else connections.get(target.id)?.send(packet);
      return;
    }
    if(msg.type==='earlyFold'){
      const actor=game.players[game.turn],phase=game.phase,rev=game.revision;
      if(!Poker.foldEarly(game,id,msg.hand))return;
      if(game.revision===rev)return broadcast();
      return update(actor===game.players[game.turn]&&phase===game.phase?deadline:0);
    }
    if(msg.type==='act'&&Poker.act(game,id,msg.action,msg.to,msg.rev))return update();
    if(msg.type==='buy'&&!game.running&&p.stack===0){
      p.stack=Poker.BUY;p.bought+=Poker.BUY;p.tag='已补分';Poker.log(game,p.name+' · 补入 1000 分');broadcast();
    }
    if(msg.type==='start'&&id==='host'&&!game.running){
      for(const b of game.players)if(b.bot&&!b.stack){b.bought+=Poker.BUY;b.stack=Poker.BUY}
      if(Poker.start(game))update();
    }
    if(msg.type==='remove'&&id==='host')release(msg.id,'被房主移出');
    if(msg.type==='leave'&&id!=='host')release(id,'离桌');
  }
  function send(msg){
    if(mode==='guest'){if(channel?.open&&live)channel.send(msg);return}
    handle(me,msg);
  }
  function accept(c,e){
    let id;
    let last=Date.now();
    const check=setInterval(()=>{
      if(e!==epoch||((!id||c.protocol2)&&Date.now()-last>18000)){drop();c.close()}
    },3000);
    const drop=()=>{
      clearInterval(check);
      if(e!==epoch||!id||connections.get(id)!==c)return;
      connections.delete(id);
      const p=game.players.find(p=>p.id===id);p.online=false;p.mic=false;p.voice='';
      releases.set(id,setTimeout(()=>{
        if(e===epoch&&!p.online)release(id,'掉线超时离桌');
      },30000));
      Poker.log(game,p.name+' · 离线');broadcast();
    };
    c.on('close',drop);c.on('error',drop);
    c.on('data',msg=>{
      if(e!==epoch||!msg)return;
      last=Date.now();
      if(id){
        if(connections.get(id)!==c)return;
        if(msg.type==='ping'){c.send({type:'pong'});return}
        handle(id,msg);return;
      }
      function reject(text){c.send({type:'denied',text});setTimeout(()=>c.close(),500)}
      const name=clean(msg.name);
      if(msg.type!=='join'||!name||typeof msg.token!=='string'||!/^[A-Z2-9]{32}$/.test(msg.token))return reject('入座资料不完整');
      if(kicked.has(msg.token))return reject('房主已将你移出此桌');
      let next=tokens.get(msg.token);
      if(!next){
        if(game.players.some(q=>!q.departed&&q.name===name))return reject('昵称已被使用，请换一个昵称');
        next='p'+(++serial);
        if(!Poker.seat(game,next,name))return reject('本桌已满，最多 '+Poker.LIMIT+' 人');
        tokens.set(msg.token,next);
      }
      c.protocol2=msg.version===2;
      id=next;const old=connections.get(id);connections.set(id,c);
      clearTimeout(releases.get(id));releases.delete(id);
      if(old?.open)old.send({type:'replaced'});
      if(old)setTimeout(()=>old.close(),300);
      const p=game.players.find(p=>p.id===id);p.online=true;
      p.voice=msg.voice===true?codeOf(16):'';p.mic=false;
      Poker.log(game,p.name+' · 入座');broadcast();
    });
  }
  function connect(name,code='',rejoining=false){
    stop();const e=epoch;room=code||codeOf(6);mode=code?'guest':'host';me='host';
    if(!rejoining)attempt=0;
    if(code&&tokenRoom!==code){
      tokenRoom=code;token=codeOf(32);
      try{token=sessionStorage.getItem(key(code))||token;sessionStorage.setItem(key(code),token)}catch{}
    }
    hooks.busy(rejoining?'连接中断，正在恢复原座位…':code?'正在连接房主…':'正在创建房间…');
    const fail=(text,canRetry=true)=>{
      if(epoch!==e)return;
      stop();
      hooks.fail(text,canRetry?code:'');
    };
    const recover=()=>{
      if(e!==epoch)return;
      stop();
      if(attempt>=2)return hooks.fail('暂时联系不上房主，请确认房主仍在原房间。',code);
      hooks.busy('正在重连，保留原座位…');
      retry=setTimeout(()=>connect(name,code,true),++attempt*700);
    };
    waiter=setTimeout(()=>{
      if(rejoining)return recover();
      fail(code?'未收到房主回应。请核对房间号，确保房主页面在前台。若在微信内，请用系统浏览器打开。':'暂时无法连接联机服务，请切换网络后重试。');
    },rejoining?12500:25000);
    notifyTimer=setTimeout(()=>{
      if(epoch===e&&!live)hooks.busy(code?'正在尝试备用中继，请保持房主页面在前台…':'正在连接备用中继…');
    },4500);
    const prefix='river-lzh-v1-';
    function hosted(){
      if(e!==epoch||live||code)return;
      game=Poker.fresh();Poker.seat(game,me,name);
      game.voiceEnabled=true;game.players[0].voice=hooks.voiceCapable?codeOf(16):'';
      live=true;clearTimeout(waiter);hooks.ready();update();
    }
    function opened(c){
      if(e!==epoch||channel){c.close();return}
      if(!code){hosted();accept(c,e);return}
      // Only the first working transport sends a join. Late opens cannot replace it.
      channel=c;
      let last=Date.now();
      const dropped=()=>{if(e===epoch&&channel===c)recover()};
      c.on('close',dropped);c.on('error',dropped);
      c.on('data',msg=>{
        if(e!==epoch||channel!==c||!msg)return;
        last=Date.now();
        if(msg.type==='denied')return fail(msg.text);
        if(msg.type==='kicked')return fail('房主已将你移出此桌。',false);
        if(msg.type==='end')return fail('房主已解散牌桌',false);
        if(msg.type==='replaced')return fail('原座位已在其他页面恢复。',false);
        if(msg.type==='rtc'&&live)return hooks.signal?.(msg);
        if(msg.type!=='state')return;
        if(!live){
          if(msg.version!==2)clearInterval(heartbeat);
          clearTimeout(waiter);live=true;attempt=0;
          relay?.stop(c.relay?c:null);
          if(c.relay){const old=peer;peer=null;old?.destroy()}
          hooks.ready(c.relay?'中继':'直连');
        }
        if(!msg.game.history)msg.game.history=game?.history||[];
        me=msg.id;game=msg.game;
        hooks.show(game,me,mode,room,msg.remaining?Date.now()+msg.remaining:0);
      });
      c.send({type:'join',name,token,version:2,voice:!!hooks.voiceCapable});
      heartbeat=setInterval(()=>{
        if(!c.open||Date.now()-last>(live?14000:9500))return dropped();
        if(live)c.send({type:'ping'});
      },4000);
    }
    function bridge(){
      if(e===epoch&&!relay&&(!code||!channel))relay=Relay.start(room,!code,hosted,opened);
    }
    function direct(){
      if(e!==epoch||channel||!window.Peer||!window.RTCPeerConnection)return bridge();
      let p;
      try{
        // An explicit client ID avoids a separate HTTP request for ID allocation.
        p=peer=new Peer(code?'river-g-'+codeOf(20):prefix+room,{debug:0});
      }catch{return bridge()}
      const current=()=>e===epoch&&p===peer;
      function restore(){
        if(!current()||channel)return;
        clearTimeout(signaling);
        signaling=setTimeout(()=>{
          if(!current()||channel)return;
          if(p.destroyed)return direct();
          if(p.disconnected){
            try{p.reconnect()}catch{restore()}
          }
        },2500+Poker.rand(1000));
      }
      p.on('error',err=>{
        if(!current())return;
        bridge();
        if(err.type==='unavailable-id'&&!code&&!live)return fail('房间号冲突，请重新创建房间。');
        if(p.destroyed||p.disconnected)restore();
      });
      p.on('disconnected',restore);
      p.on('connection',c=>{if(current()&&!code)opened(c);else c.close()});
      p.on('open',()=>{
        if(!current()||channel)return;
        if(!code)return hosted();
        const c=p.connect(prefix+room,{reliable:true,serialization:'json'});
        if(!c)return bridge();
        c.on('open',()=>opened(c));
        c.on('error',()=>{if(current()&&!channel)bridge()});
      });
    }
    if(!code)bridge();
    else setTimeout(bridge,1000);
    direct();
  }
  return {init:h=>hooks=h,practice,send,connect,clean,stop,leave};
})();
