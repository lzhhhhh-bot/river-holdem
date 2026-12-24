'use strict';
// Transient effects live outside the seat tree, which is repainted on every action.
const TableFun=(()=>{
  const art=[
    '<path d="M25 4C15 3 7 22 7 30a17 15 0 0 0 34 0C41 20 34 5 25 4" fill="#ecbd85"/><path d="M23 5Q11 10 9 29q1 13 16 11 13-3 11-16Q31 3 23 5" fill="#fff4d7" stroke="none"/><path d="M17 22l7-3-1 6 7-2" fill="none" stroke="#a46c46"/>',
    '<path d="M24 12C0 3-3 43 22 43c27 3 29-40 2-31" fill="#cc3440"/><path d="M24 13C4 6-2 38 20 37Q40 35 36 18Z" fill="#ff604f" stroke="none"/><path d="M24 12 17 5l2 6-9 2 11 2 3 5 3-6 10 1-8-5 3-6-6 3Z" fill="#79bf54"/><path d="M11 25q1-5 5-6" fill="none" stroke="#ffe9b9" stroke-width="3"/>',
    '<g transform="rotate(24 24 24)"><rect x="13" y="4" width="23" height="42" rx="11" fill="#317db2"/><rect x="11" y="2" width="23" height="41" rx="11" fill="#75ddd6"/><path d="M10 27q-2-17 12-19 14 2 14 19l-13-9Z" fill="#ffb642"/><path d="m13 18 9-6 10 6" fill="none" stroke="#fff6bf"/><path d="M17 31h10m-8 4h7" stroke="#317db2"/></g>',
    '<path d="M22 44 30 18M25 36Q4 32 5 20q14 0 20 16m0-4q15-15 19-9-4 10-19 9" fill="#51c285" stroke="#225f51" stroke-width="3"/><path d="M25 19C4 21 11 5 22 8 28-4 40 5 36 12c13 7-2 19-11 7" fill="#ff577a"/><path d="M16 12q2 8 15 1-8-8-11 2m6 7q6-1 11-10" stroke="#ffcbad" fill="none"/>'
  ];
  art.push(
    '<g transform="rotate(32 24 24)"><path d="M24 23v22" stroke="#fcc56e" stroke-width="4"/><path d="M17 10h14v22H17z" fill="#de4146"/><path d="M17 15v5l14 7v-5zm0 11v4l5 2h9z" fill="#ffde7c" stroke="none"/><path d="m12 13 12-12 12 12Z" fill="#ff8056"/></g><path d="M6 12v10m-5-5h10M40 30v8m-4-4h8" stroke="#ffdc77" stroke-width="3"/>',
    '<path d="M21 27Q10 26 2 34l9 2-6 9q16-1 22-13M30 14Q18 2 11 12l8 12M35 26q10 3 8 12l-13-4" fill="#ff8847"/><path d="M16 33C9 15 29 1 42 5Q48 15 37 28 29 37 16 33Z" fill="#fff2cf"/><path d="M25 11q4 3 2 9-9 7-10-1 2-5 8-8M36 6l6-1q3 6-2 12l-8-6ZM18 31l9-5 6 4q-6 5-15 1" fill="#f65435" stroke="none"/><circle cx="35" cy="16" r="2.2" fill="#291924"/>'
  );
  const colors=['#ffe284','#ff624d','#72e9dd','#ff89ad','#ffda62','#69ffe0'];
  const drawing=i=>'<svg viewBox="0 0 48 48" stroke="#37231d" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+art[i]+'</svg>';
  let next=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function title(id){
    const n=G.tournament?.awards?.indexOf(id)??-1;
    return n<0?'':Poker.titles[n][0];
  }
  function medals(){
    const t=G.tournament;
    return '<div class="ranking medals">'+Poker.titles.map(([label,why],i)=>{
      const who=t?.entries.find(e=>e.id===t.awards?.[i]);
      return '<div class="'+(who?'earned':'')+'"><b>'+label+'</b><strong>'+ (who?esc(who.name):'虚位以待')+'</strong><small>'+why+'</small></div>';
    }).join('')+'</div><p class="foot">按本场已结算的牌局评选 · 同分先入座者优先</p>';
  }
  const prizeOf=id=>G.tournament?.entries.find(e=>e.id===id)?.prize;
  function receipt(id){
    const r=prizeOf(id);
    if(!r?.gain||r.hand!==G.hand||G.running)return '';
    return '<small class="receipt '+(r.comfort?'comfort':'')+'">'+r.reason+' +'+r.gain+' 星'+(r.unlock.length?' · 解锁'+r.unlock.join('、'):'')+'</small>';
  }
  function prizes(){
    const list=G.tournament?.entries||G.players;
    const rows=[...list].sort((a,b)=>(b.prize?.stars||0)-(a.prize?.stars||0)).map(e=>{
      const r=e.prize;
      const props=[4,5].filter(i=>Poker.canThrow(G,e.id,i)).map(i=>drawing(i)+Poker.PROPS[i]);
      return '<div class="prize-row'+(e.id===myID?' self':'')+'"><b>'+esc(e.name)+'</b><strong>★ '+(r?.stars||0)+'</strong><span>'+(props.join(' ')||'待解锁')+'</span></div>';
    }).join('');
    return '<div class="prize-rules"><b>集 '+Poker.FIREWORK_STARS+' 星领烟花</b><p>本手净赢得 1 星，连胜从第二手起每手得 2 星。</p>'+
      '<b>逆风送锦鲤</b><p>每连亏 3 手，或一手亏掉起手筹码的一半及以上，送 1 颗安慰星和锦鲤。同手只送一次。</p></div>'+
      '<div class="ranking">'+rows+'</div><p class="foot">道具在「互动」里使用，本场不限次数。<br>星星不计入筹码或排名，下场清零。</p>';
  }
  function specials(){
    if(!G.prizes)return '';
    const ready=G.players.some(p=>p.online&&p.id!==myID);
    const stars=prizeOf(myID)?.stars||0;
    return '<div class="specials">'+[4,5].map(i=>{
      const unlocked=Poker.canThrow(G,myID,i);
      const desc=unlocked?'已解锁':i===4?stars+' / '+Poker.FIREWORK_STARS+' 星':'逆风安慰';
      return btn('throw',drawing(i)+'<span>'+Poker.PROPS[i]+'<small>'+desc+'</small></span>','','data-i="'+i+'" '+(unlocked&&ready?'':'disabled'));
    }).join('')+'</div>';
  }
  function quips(page){
    const start=page*8;
    return Poker.QUIPS.slice(start,start+8).map((line,i)=>btn('quip',esc(line),line.length>8?'long':'','data-i="'+(start+i)+'"')).join('');
  }
  function menu(id){
    const targets=G.players.filter(p=>p.online&&p.id!==myID);
    const options=targets.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
    popup('fun','牌桌互动','<div class="aim"><b>投掷道具</b><select id="target" aria-label="投给谁">'+(options||'<option>等待好友</option>')+'</select></div>'+
      '<div class="props">'+Poker.PROPS.slice(0,4).map((label,i)=>btn('throw',drawing(i)+label,'','data-i="'+i+'" '+(options?'':'disabled'))).join('')+'</div>'+specials()+
      '<div class="quip-header"><b>快捷嘲讽</b><div>'+['常用','叫阵','接梗','祖安'].map((s,i)=>btn('quipTab',s,'','data-page="'+i+'" aria-pressed="'+(i===0)+'"')).join('')+'</div></div>'+
      '<div class="quips">'+quips(0)+'</div>'+
      '<p class="fun-tip">点座位可直接选人 · 互动时仍正常计时</p>');
  }
  function canShow(){
    const p=mine();
    return G.fun&&!G.running&&!G.brief&&p?.playing&&!p.reveal&&p.shown!==3&&p.cards.length===2;
  }
  function reveal(){
    const p=mine();
    popup('reveal','主动亮牌','<p>点一张向全桌公开，另一张会保密。亮牌后本手不能撤回。</p><div class="show-choice">'+
      p.cards.map((c,i)=>{
        const visible=p.shown&(1<<i);
        return btn('showCards',card(c)+(visible?'已亮出':i?'亮右牌':'亮左牌'),'','data-mask="'+(1<<i)+'" '+(visible?'disabled':''));
      }).join('')+'</div>'+(!p.shown?btn('showCards','两张都亮','gold wide','data-mask="3"'):''));
  }
  function click(b){
    if(!G?.fun||watching())return;
    const action=b.dataset.go;
    if(action==='fun')return menu(b.dataset.id);
    if(action==='reveal'){if(canShow())reveal();return}
    if(action==='showCards'){
      if(modal!=='reveal'||!canShow())return;
      closeModal();Room.send({type:'show',mask:Number(b.dataset.mask),hand:G.hand});return;
    }
    if(modal!=='fun')return;
    if(action==='quipTab'){
      for(const tab of document.querySelectorAll('.quip-header button'))tab.setAttribute('aria-pressed',String(tab===b));
      $('.quips').innerHTML=quips(Number(b.dataset.page));
      return;
    }
    if(performance.now()<next)return note('稍等一下再发');
    const to=$('#target').value;
    if(action==='throw'&&!Poker.canThrow(G,myID,Number(b.dataset.i)))return;
    if(action==='throw'&&!G.players.some(p=>p.id===to&&p.online))return note('对方已离线，请重新选人');
    next=performance.now()+Poker.FUN_CD;
    closeModal();Room.send({type:'fun',kind:action,index:Number(b.dataset.i),to,hand:G.hand});
  }
  function tone(hz,end,seconds,delay=0,volume=.06){
    if(!sound||!audio||audio.state!=='running')return;
    const oscillator=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay;
    oscillator.type='sine';oscillator.frequency.setValueAtTime(hz,at);
    oscillator.frequency.exponentialRampToValueAtTime(end,at+seconds);
    gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(volume,at+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    oscillator.connect(gain).connect(audio.destination);oscillator.start(at);oscillator.stop(at+seconds);
  }
  function point(node){
    if(!node)return null;
    const rect=node.getBoundingClientRect(),field=$('#effects').getBoundingClientRect();
    return {x:rect.left+rect.width/2-field.left,y:rect.top+rect.height/2-field.top,w:field.width,h:field.height};
  }
  function seat(id){
    return point([...document.querySelectorAll('.seat')].find(el=>el.dataset.player===id)?.querySelector('.face'));
  }
  function fx(cls,x,y,html,frames,ms,delay=0){
    const layer=$('#effects');
    if(layer.childElementCount>75)layer.firstElementChild.remove();
    const el=document.createElement('div');el.className='fx '+cls;el.innerHTML=html;
    el.style.left=x+'px';el.style.top=y+'px';layer.append(el);
    const animation=el.animate(frames,{duration:ms,delay,fill:'both'});
    animation.onfinish=()=>el.remove();
    return el;
  }
  function badge(at,html,cls,ms,delay=0){
    const edge=html.length>8?96:78;
    const x=Math.max(edge,Math.min(at.w-edge,at.x+12));
    const y=at.y<at.h/2?Math.min(at.h*.37,at.y+44):Math.max(at.h*.63,at.y-46);
    const dy=reduced()?0:9;
    fx(cls,x,Math.max(18,Math.min(y,at.h-18)),html,[
      {opacity:0,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none',offset:.12},
      {opacity:1,offset:.8},{opacity:0,transform:'translateY(-'+dy+'px)'}
    ],ms,delay);
  }
  function burst(at,color,delay,count){
    if(reduced())return;
    for(let i=0;i<count;i++){
      const angle=i*Math.PI*2/count,d=24+(i%3)*9;
      const x=Math.cos(angle)*d,y=Math.sin(angle)*d;
      fx('spark',at.x,at.y,'',[{background:color,transform:'scale(.4)'},
        {opacity:1,transform:'translate('+x+'px,'+y+'px)',offset:.6},
        {opacity:0,transform:'translate('+x*1.3+'px,'+(y+12)+'px) scale(.3)'}],410,delay);
    }
  }
  function play(event){
    if(!G?.fun||event.hand!==G.hand||!Number.isInteger(event.index))return;
    const a=seat(event.from),i=event.index;
    if(!a)return;
    if(event.kind==='quip'&&Poker.QUIPS[i]){
      badge(a,esc(Poker.QUIPS[i]),'bubble',1900);tone(440,690,.095);return;
    }
    const b=seat(event.to);
    if(!b||!art[i])return;
    const dx=b.x-a.x,dy=b.y-a.y,flight=reduced()?0:480;
    if(flight){
      const path=Array.from({length:17},(_,j)=>{
        const t=j/16,h=Math.min(96,Math.hypot(dx,dy)*.4,(a.y+b.y)*.36);
        return {transform:'translate('+dx*t+'px,'+(dy*t-4*t*(1-t)*h)+'px) rotate('+(i===3?-22:520*t)+'deg) scale('+(1+.36*Math.sin(Math.PI*t))+')'};
      });
      fx('projectile',a.x,a.y,drawing(i),path,flight);
      tone(290,850,.16);
    }
    burst(b,colors[i],flight,11);
    if(i===4){
      burst({...b,x:b.x-21,y:b.y-22},'#ff708c',flight+155,10);
      burst({...b,x:b.x+21,y:b.y-12},'#8aeaff',flight+300,10);
      tone(800,1450,.16,flight/1000+.32);
    }
    if(i===5)badge(b,'好运接住！','bubble fish',1300,flight);
    fx('hit',b.x,b.y,drawing(i),[{opacity:1,transform:reduced()?'none':'scale(1.4) rotate(-18deg)'},{opacity:1,offset:.55},{opacity:0}],630,flight);
    tone(i>=3?940:220,i>=3?1250:55,.22,flight/1000,.11);
  }
  function allIn(p){
    const a=seat(p.id),pot=point($('.pot'));
    if(!a||!pot)return;
    badge(a,'全下 · '+p.shove,'all-in',1370);
    tone(116,42,.32,0,.16);tone(98,38,.36,.24,.14);
    if(reduced())return;
    const arena=$('.arena');
    arena.animate([{transform:'none'},{transform:'translateY(2px)'},{transform:'translateY(-2px)'},{transform:'none'}],185);
    fx('flare',a.x,a.y,'',[{opacity:0},{opacity:1,offset:.2},{opacity:0}],740);
    for(let i=0;i<12;i++){
      const x=pot.x-a.x+(i%5-2)*6,y=pot.y-a.y;
      fx('flying-chip',a.x,a.y,chip,[{opacity:0,transform:'scale(.5)'},{opacity:1,offset:.1},
        {transform:'translate('+(x*.53+Math.sin(i)*25)+'px,'+(y*.54-40)+'px) rotate(195deg) scale(1.32)',offset:.55},
        {transform:'translate('+x+'px,'+y+'px) rotate(340deg)',opacity:0}],410,i*19);
      if(i%3===0)tone(1300+i*50,660,.055,.34+i*.021,.037);
    }
    burst(pot,'#ffd276',480,12);
  }
  // The table keeps its seat order. Move only the winners' portraits for the encore.
  function celebrate(){
    $('.victory')?.remove();
    const winners=G.players.filter(p=>p.win>0);
    if(!winners.length)return;
    const field=$('.arena'),box=field.getBoundingClientRect(),still=reduced();
    const scene=document.createElement('div');
    scene.className='victory'+(winners.length>2?' group':'')+(still?' still':'');
    const cols=Math.min(winners.length,Math.max(2,Math.floor((box.width-20)/74)),5);
    scene.style.setProperty('--cols',cols);
    scene.innerHTML='<div class="rain"></div><div class="encore"><div class="banter">'+esc(G.cheer||'多谢各位，承让了！')+'</div>'+
      '<div class="stars">'+winners.map(p=>'<div class="star">'+face(p.icon)+'<div class="prize-name"><b>'+esc(p.name)+'</b><strong>赢得 '+p.win+'</strong></div></div>').join('')+'</div></div>';
    field.append(scene);
    const duration=still?1550:2450;
    const anim=scene.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.88},{opacity:0}],duration);
    anim.onfinish=()=>{
      if(!scene.isConnected)return;
      scene.remove();
      if(G.tournament?.done&&!modal)podium();
    };
    if(still)return;
    const targets=scene.querySelectorAll('.star .face');
    winners.forEach((p,i)=>{
      const origin=field.querySelector('.seat[data-player="'+CSS.escape(p.id)+'"] .face')?.getBoundingClientRect();
      if(!origin)return;
      const end=targets[i].getBoundingClientRect();
      const dx=origin.left-end.left+(origin.width-end.width)/2,dy=origin.top-end.top+(origin.height-end.height)/2;
      const start='translate('+dx+'px,'+dy+'px) scale('+(origin.width/end.width)+')';
      targets[i].animate([{transform:start},{transform:'scale(1.14) rotate(-7deg)',offset:.18},
        {transform:'none',offset:.25},{transform:'rotate(5deg)',offset:.47},{transform:'none',offset:.57},
        {transform:'scale(1.06)',offset:.86},{transform:start}],{duration,easing:'linear'});
    });
    const rain=scene.querySelector('.rain');
    for(let i=0;i<(box.width<500?32:54);i++){
      const coin=document.createElement('i'),left=Math.random()*box.width,drift=(Math.random()-.5)*110;
      const size=12+Math.random()*13;
      coin.style.cssText='left:'+left+'px;width:'+size+'px';
      rain.append(coin);
      coin.animate([{transform:'translateY(-35px) rotateY(0deg)'},
        {transform:'translate('+drift+'px,'+(box.height+35)+'px) rotateY(900deg) rotate(70deg)'}],
        {duration:800+Math.random()*530,delay:240+Math.random()*930,easing:'ease-in',fill:'both'});
    }
    [784,988,1175,1568].forEach((hz,i)=>tone(hz,hz*1.03,.17,.24+i*.093,.045));
  }
  function sync(previous,changed){
    $('#fun').hidden=!G.fun||watching();
    $('#reveal').hidden=!canShow();$('#mode').hidden=!$('#reveal').hidden;
    if(changed||G.running&&!previous?.running){$('#effects').replaceChildren();$('.victory')?.remove()}
    if(!previous||!G.fun)next=0;
    if((modal==='reveal'&&(changed||!canShow()))||(modal==='fun'&&(changed||myTurn()&&previous?.revision!==G.revision)))closeModal();
    const blindFinish=previous&&G.hand===previous.hand+1&&G.hostId===previous.hostId&&G.cheer;
    if(!G.running&&G.hand&&(blindFinish||(!changed&&previous?.running)))celebrate();
    if(changed||!G.fun||!previous)return;
    for(const p of G.players){
      const old=previous.players.find(q=>q.id===p.id);
      if(!old)continue;
      if(p.shove&&!old.shove)allIn(p);
      const r=prizeOf(p.id);
      if(G.prizes&&previous.running&&!G.running&&r?.hand===G.hand&&r.gain){
        const at=seat(p.id),wait=p.shove&&!old.shove?1240:100;
        if(at){
          badge(at,r.reason+' +'+r.gain+' ★',r.comfort?'bubble fish':'bubble gold',1650,wait);
          burst(at,r.comfort?colors[5]:colors[4],wait,8);
        }
        if(p.id===myID)tone(r.comfort?490:660,r.comfort?660:1100,.24,wait/1000);
      }
      if(p.shown!==old.shown&&p.shown){
        const at=seat(p.id);
        if(at)badge(at,p.shown===3?'亮出双牌':'亮出一张','bubble',1050);
      }
    }
  }
  return {click,sync,play,title,medals,prizes,receipt};
})();
