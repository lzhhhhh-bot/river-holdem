'use strict';
// Transient effects live outside the seat tree, which is repainted on every action.
const TableFun=(()=>{
  const art=[
    '<path d="M25 4C15 3 7 22 7 30a17 15 0 0 0 34 0C41 20 34 5 25 4" fill="#ecbd85"/><path d="M23 5Q11 10 9 29q1 13 16 11 13-3 11-16Q31 3 23 5" fill="#fff4d7" stroke="none"/><path d="M17 22l7-3-1 6 7-2" fill="none" stroke="#a46c46"/>',
    '<path d="M24 12C0 3-3 43 22 43c27 3 29-40 2-31" fill="#cc3440"/><path d="M24 13C4 6-2 38 20 37Q40 35 36 18Z" fill="#ff604f" stroke="none"/><path d="M24 12 17 5l2 6-9 2 11 2 3 5 3-6 10 1-8-5 3-6-6 3Z" fill="#79bf54"/><path d="M11 25q1-5 5-6" fill="none" stroke="#ffe9b9" stroke-width="3"/>',
    '<g transform="rotate(24 24 24)"><rect x="13" y="4" width="23" height="42" rx="11" fill="#317db2"/><rect x="11" y="2" width="23" height="41" rx="11" fill="#75ddd6"/><path d="M10 27q-2-17 12-19 14 2 14 19l-13-9Z" fill="#ffb642"/><path d="m13 18 9-6 10 6" fill="none" stroke="#fff6bf"/><path d="M17 31h10m-8 4h7" stroke="#317db2"/></g>',
    '<path d="M22 44 30 18M25 36Q4 32 5 20q14 0 20 16m0-4q15-15 19-9-4 10-19 9" fill="#51c285" stroke="#225f51" stroke-width="3"/><path d="M25 19C4 21 11 5 22 8 28-4 40 5 36 12c13 7-2 19-11 7" fill="#ff577a"/><path d="M16 12q2 8 15 1-8-8-11 2m6 7q6-1 11-10" stroke="#ffcbad" fill="none"/>'
  ];
  const colors=['#ffe284','#ff624d','#72e9dd','#ff89ad'];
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
  function menu(id){
    const targets=G.players.filter(p=>p.online&&p.id!==myID);
    const options=targets.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
    popup('fun','牌桌互动','<div class="aim"><b>投掷道具</b><select id="target" aria-label="投给谁">'+(options||'<option>等待好友</option>')+'</select></div>'+
      '<div class="props">'+Poker.PROPS.map((label,i)=>btn('throw',drawing(i)+label,'','data-i="'+i+'" '+(options?'':'disabled'))).join('')+'</div>'+
      '<h3>快捷嘲讽</h3><div class="quips">'+Poker.QUIPS.map((line,i)=>btn('quip',line,'','data-i="'+i+'"')).join('')+'</div>'+
      '<p class="fun-tip">点座位可直接选人 · 互动时仍正常计时</p>');
  }
  function canShow(){
    const p=mine();
    return G.fun&&!G.running&&p?.playing&&!p.reveal&&p.shown!==3&&p.cards.length===2;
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
    if(performance.now()<next)return note('稍等一下再发');
    const to=$('#target').value;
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
    const x=Math.max(61,Math.min(at.w-61,at.x+12));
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
    fx('hit',b.x,b.y,drawing(i),[{opacity:1,transform:reduced()?'none':'scale(1.4) rotate(-18deg)'},{opacity:1,offset:.55},{opacity:0}],630,flight);
    tone(i===3?940:220,i===3?1250:55,.22,flight/1000,.11);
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
  function sync(previous,changed){
    $('#fun').hidden=!G.fun||watching();
    $('#reveal').hidden=!canShow();$('#mode').hidden=!$('#reveal').hidden;
    if(changed)$('#effects').replaceChildren();
    if(!previous||!G.fun)next=0;
    if((modal==='reveal'&&(changed||!canShow()))||(modal==='fun'&&(changed||myTurn()&&previous?.revision!==G.revision)))closeModal();
    if(changed||!G.fun||!previous)return;
    for(const p of G.players){
      const old=previous.players.find(q=>q.id===p.id);
      if(!old)continue;
      if(p.shove&&!old.shove)allIn(p);
      if(p.shown!==old.shown&&p.shown){
        const at=seat(p.id);
        if(at)badge(at,p.shown===3?'亮出双牌':'亮出一张','bubble',1050);
      }
    }
  }
  return {click,sync,play,title,medals};
})();
