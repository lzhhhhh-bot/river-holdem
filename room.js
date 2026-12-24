'use strict';
// Room authority lives in the host tab. Only per-seat snapshots cross the wire.
const Room = (() => {
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codeOf=n=>Array.from({length:n},()=>chars[Poker.rand(chars.length)]).join('');
  const clean=s=>typeof s==='string'?s.trim().replace(/[\x00-\x1F\u202a-\u202e\u2066-\u2069]/g,'').slice(0,10):'';
  const key=code=>'river-session-'+code;
  let peer,game,timer,waiter,channel,mode='practice',room='',me='host',live=false;
  let epoch=0,connections=new Map(),tokens=new Map(),hooks,deadline=0,serial=0;
  function stop(){
    epoch++;clearTimeout(timer);clearTimeout(waiter);live=false;
    if(mode==='host')for(const c of connections.values())if(c.open)c.send({type:'end'});
    const old=peer;if(old)setTimeout(()=>old.destroy(),120);
    connections.clear();tokens.clear();peer=null;channel=null;deadline=0;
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
  function update(){
    clearTimeout(timer);deadline=0;
    const p=game.players[game.turn];
    if(p){
      if(p.bot||!p.online)timer=setTimeout(()=>auto(p),p.online?740:1000);
      else if(mode==='host'){
        const rev=game.revision;deadline=Date.now()+45000;
        timer=setTimeout(()=>{
          if(game.revision===rev&&Poker.act(game,p.id,Poker.options(game).call?'fold':'call',0,rev))update();
        },45000);
      }
    }
    broadcast();
  }
  function broadcast(){
    if(mode==='host')for(const [id,c] of connections)if(c.open)
      c.send({type:'state',id,game:Poker.view(game,id),remaining:Math.max(0,deadline-Date.now())});
    hooks.show(Poker.view(game,me),me,mode,room,deadline);
  }
  function handle(id,msg){
    const p=game.players.find(p=>p.id===id);
    if(!p||!p.online||!msg)return;
    if(msg.type==='act'&&Poker.act(game,id,msg.action,msg.to,msg.rev))return update();
    if(msg.type==='buy'&&!game.running&&p.stack===0){
      p.stack=Poker.BUY;p.bought+=Poker.BUY;p.tag='已补分';Poker.log(game,p.name+' · 补入 1000 分');broadcast();
    }
    if(msg.type==='start'&&id==='host'&&!game.running){
      for(const b of game.players)if(b.bot&&!b.stack){b.bought+=Poker.BUY;b.stack=Poker.BUY}
      if(Poker.start(game))update();
    }
    if(msg.type==='remove'&&id==='host'&&!game.running){
      const i=game.players.findIndex(q=>!q.online&&q.id===msg.id);
      if(i<0)return;
      for(const [k,v] of tokens)if(v===msg.id)tokens.delete(k);
      if(game.dealer>=i)game.dealer--;
      game.players.splice(i,1);broadcast();
    }
  }
  function send(msg){
    if(mode==='guest'){if(channel?.open&&live)channel.send(msg);return}
    handle(me,msg);
  }
  function accept(c,e){
    let id;
    const drop=()=>{
      if(e!==epoch||!id||connections.get(id)!==c)return;
      connections.delete(id);
      const p=game.players.find(p=>p.id===id);p.online=false;
      Poker.log(game,p.name+' · 离线');broadcast();
    };
    c.on('close',drop);c.on('error',drop);
    c.on('data',msg=>{
      if(e!==epoch||!msg)return;
      if(id){if(connections.get(id)===c)handle(id,msg);return}
      function reject(text){c.send({type:'denied',text});setTimeout(()=>c.close(),500)}
      const name=clean(msg.name);
      if(msg.type!=='join'||!name||typeof msg.token!=='string'||!/^[A-Z2-9]{32}$/.test(msg.token))return reject('入座资料不完整');
      let next=tokens.get(msg.token);
      if(!next){
        if(game.players.some(q=>q.name===name))return reject('昵称已被使用，请换一个昵称');
        next='p'+(++serial);
        if(!Poker.seat(game,next,name))return reject('本桌已满，最多 6 人');
        tokens.set(msg.token,next);
      }
      id=next;const old=connections.get(id);connections.set(id,c);old?.close();
      const p=game.players.find(p=>p.id===id);p.online=true;
      Poker.log(game,p.name+' · 入座');broadcast();
    });
  }
  function connect(name,code=''){
    if(!window.Peer)return hooks.fail('浏览器未能载入联机模块');
    stop();const e=epoch;room=code||codeOf(6);mode=code?'guest':'host';me='host';
    hooks.busy(code?'正在连接好友桌…':'正在创建房间…');
    const fail=text=>{
      if(epoch!==e)return;
      const wasLive=live;stop();
      if(!wasLive)practice(name);
      hooks.fail(text,wasLive&&code?code:'');
    };
    waiter=setTimeout(()=>fail('连接超时，请检查房间号或尝试切换网络'),20000);
    const prefix='river-lzh-v1-';
    try{peer=new Peer(code?undefined:prefix+room,{debug:0})}
    catch{fail('此浏览器不支持 WebRTC');return}
    peer.on('error',err=>{
      if(e!==epoch)return;
      if(live&&mode==='host'){hooks.note('联机服务暂时不稳定，已连接玩家可继续');return}
      fail(err.type==='peer-unavailable'?'未找到房间，请检查房间号和房主是否在线':'网络连接失败，请重试或换个网络');
    });
    peer.on('disconnected',()=>{
      if(e!==epoch||!live)return;
      setTimeout(()=>{if(e===epoch&&peer.disconnected&&!peer.destroyed)peer.reconnect()},1500);
    });
    peer.on('connection',c=>{if(e===epoch&&mode==='host'&&live)accept(c,e);else c.close()});
    peer.on('open',()=>{
      if(e!==epoch||live)return;
      if(!code){
        game=Poker.fresh();Poker.seat(game,me,name);live=true;clearTimeout(waiter);hooks.ready();update();
        return;
      }
      const c=channel=peer.connect(prefix+room,{reliable:true,serialization:'json'});
      c.on('open',()=>{
        let token=codeOf(32);
        try{token=sessionStorage.getItem(key(code))||token;sessionStorage.setItem(key(code),token)}catch{}
        c.send({type:'join',name,token});
      });
      c.on('data',msg=>{
        if(e!==epoch)return;
        if(msg.type==='denied')return fail(msg.text);
        if(msg.type==='end')return fail('房主已解散牌桌');
        if(msg.type!=='state')return;
        if(!live){live=true;clearTimeout(waiter);hooks.ready()}
        me=msg.id;game=msg.game;
        hooks.show(game,me,mode,room,msg.remaining?Date.now()+msg.remaining:0);
      });
      c.on('close',()=>fail('与房主的连接已断开'));
      c.on('error',()=>fail('未能保持连接，请检查网络'));
    });
  }
  return {init:h=>hooks=h,practice,send,connect,clean,stop};
})();
