'use strict';
const $=s=>document.querySelector(s);
const icons={
 talk:'<path d="M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-6 4v-4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M8 11q4 5 8 0M8 8h.1M16 8h.1"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
 micOff:'<path d="M9 5a3 3 0 0 1 6 0v6M9 10v2a3 3 0 0 0 4 3M5 10v2a7 7 0 0 0 11 6m3-4v-4M12 19v3m-4 0h8M3 3l18 18"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.4 2.65Q12 12.4 12 14m0 3h.01"/>',
 chips:'<ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v4c0 4 14 4 14 0V6M3 10v4c0 4 14 4 14 0v-4M7 17c1 4 14 4 14 0v-5q0-2-4-3m0 6q3 0 4-2"/>',
 cup:'<path d="M6 3h12v5a6 6 0 0 1-12 0Zm0 2H2q0 7 5 6m11-6h4q0 7-5 6M12 14v4m-5 3h10m-8-1 3-3 3 3"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 friends:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-2q0-5 7-5t7 5v2M16 4q6 3 0 8m2 2q4 0 4 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 enter:'<path d="M13 4h7v16h-7M2 12h13m-5-5 5 5-5 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 person:'<circle cx="12" cy="8" r="4"/><path d="M5 20q0-6 7-6t7 6"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 up:'<path d="m5 15 7-7 7 7m-14 5 7-7 7 7"/>'
};
const icon=n=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const signed=n=>n>0?'+'+n:String(n);
const chip='<i class="chip"></i>';
const btn=(go,text,cls='',attr='')=>'<button class="'+cls+'" data-go="'+go+'" '+attr+'>'+text+'</button>';
const animals=[
 '<path fill="#f38032" d="M9 31 7 7l17 10q8-3 16 0L57 7l-2 24 6 10-29 17L3 41z"/><path fill="#5b352f" d="m11 14 9 7-7 6m40-13-9 7 7 6"/><path fill="#fff1d9" d="M4 40q11-8 23 1l5-15 5 15q12-9 23-1L32 58z"/>',
 '<g fill="#202335"><circle cx="14" cy="17" r="11"/><circle cx="50" cy="17" r="11"/></g><ellipse cx="32" cy="35" rx="27" ry="23" fill="#fff9e8"/><g fill="#292c3e"><ellipse cx="20" cy="34" rx="8" ry="10" transform="rotate(30 20 34)"/><ellipse cx="44" cy="34" rx="8" ry="10" transform="rotate(-30 44 34)"/></g>',
 '<path fill="#ffbf58" d="M7 35 9 8l16 9h14L55 8l2 27q1 22-25 22T7 35"/><path fill="#b86b36" d="M23 17h6l-2 9m3-9h5l-3 12m4-12h5l-3 9M7 32l10 4-9 2m49-6-10 4 9 2"/><path fill="#ffe6c4" d="M10 45q15-11 22-4 7-7 22 4-5 12-22 12T10 45"/>',
 '<ellipse cx="32" cy="35" rx="24" ry="23" fill="#cf8351"/><path fill="#693f38" d="M25 14Q6 9 4 31t12 5zm14 0q19-5 21 17T48 36z"/><path fill="#ffebcf" d="M26 14h12l-3 21q25 17-3 23-28-6-3-23z"/>',
 '<ellipse cx="32" cy="34" rx="25" ry="26" fill="#293244"/><path fill="#fff3de" d="M32 27c-13-17-29 6-17 22q16 17 34 0c12-16-4-39-17-22"/>',
 '<path fill="#a5b5c6" d="M8 34Q3 2 22 15h20Q61 2 56 34l5 8-29 15L3 42z"/><path fill="#33415a" d="m7 29 20-4 5 14 5-14 20 4-5 14-20 8-20-8z"/><ellipse cx="32" cy="47" rx="12" ry="8" fill="#f0ecdd"/>',
 '<g fill="#ffeadc"><ellipse cx="21" cy="19" rx="8" ry="18"/><ellipse cx="43" cy="19" rx="8" ry="18"/><ellipse cx="32" cy="38" rx="24" ry="20"/></g><path stroke="#ef9ea4" stroke-width="6" stroke-linecap="round" d="M21 7v10m22-10v10"/>',
 '<g fill="#aa633f"><circle cx="13" cy="16" r="10"/><circle cx="51" cy="16" r="10"/><ellipse cx="32" cy="35" rx="25" ry="23"/></g><ellipse fill="#ffce94" cx="32" cy="45" rx="13" ry="10"/>',
 '<path fill="#e4bc77" d="M10 23 3 3l22 13h14L61 3l-7 20q9 35-22 36T10 23"/><path fill="#fff0d8" d="M32 27C12 7-4 47 30 46l2 8 2-8c34 1 18-39-2-19"/>',
 '<g fill="#acd6cd"><circle cx="13" cy="17" r="12"/><circle cx="51" cy="17" r="12"/><ellipse cx="32" cy="34" rx="23" ry="24"/></g><ellipse fill="#e0f4dc" cx="32" cy="43" rx="17" ry="12"/>'
];
function face(i){
  const dark=i===1||i===5,w=dark?'#fff5db':'#262032';
  return '<svg class="face" viewBox="0 0 64 64" style="background:'+['#61394a','#466d60','#425d86','#715144','#735b87','#506472','#994968','#446461','#624476','#375382'][i]+'">'+animals[i]+
    '<g fill="'+w+'"><ellipse cx="21" cy="33" rx="2.6" ry="3.8"/><ellipse cx="43" cy="33" rx="2.6" ry="3.8"/></g>'+
    (i===4?'<path fill="#f39f45" d="M24 40h16l-8 8z"/>':'<path fill="#241e28" d="M27 42q5-3 10 0l-5 6z"/><path stroke="#241e28" fill="none" stroke-width="1.6" d="M32 46q-2 5-6 2m6-2q2 5 6 2"/>')+'</svg>';
}
function card(c,shown=false){
  if(!c)return '<div class="card back"></div>';
  return '<div class="card '+(shown===true?'public ':'')+('♦♥'.includes(c[1])?'red':'')+'"><b>'+(c[0]==='T'?'10':esc(c[0]))+'</b><small>'+esc(c[1])+'</small><em>'+esc(c[1])+'</em></div>';
}
let G,myID,mode,code,deadline,tab='board',modal='',name='小狐狸',sound=true,audio,toastTimer;
try{name=Room.clean(localStorage.getItem('river-name'))||name;sound=localStorage.getItem('river-mute')!=='1'}catch{}
function ding(high=false){
  if(!audio||!sound)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.frequency.value=high?780:380;o.frequency.exponentialRampToValueAtTime(high?1050:160,t+.09);
  g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.14);
  o.connect(g).connect(audio.destination);o.start();o.stop(t+.15);
}
function soundIcon(){
  const b=$('#sound');
  b.innerHTML=icon(sound?'sound':'mute');b.title=sound?'关闭音效和语音收听':'开启音效和语音收听';
  b.setAttribute('aria-label',b.title);
}
function micIcon(visible,on,pending){
  const b=$('#mic');
  b.hidden=!visible;
  b.setAttribute('aria-pressed',String(on));
  b.title=pending?'取消开麦':on?'关闭麦克风':'开启麦克风，同桌玩家可以听见你';
  b.innerHTML=icon(on?'mic':'micOff')+(pending?'取消':on?'闭麦':'开麦');
}
function note(text){(modal?$('#dialog'):document.body).append($('#toast'));$('#toast').textContent=text;$('#toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),3000)}
function closeModal(){document.body.append($('#toast'));$('#dialog').close();modal='';$('#dialogBody').innerHTML=''}
function popup(kind,title,body,closable=true){
  modal=kind;
  $('#dialogBody').innerHTML='<h2>'+title+(closable?btn('close',icon('x'),'','aria-label="关闭"'):'')+'</h2>'+body;
  if(!$('#dialog').open)$('#dialog').showModal();
}
$('#dialog').oncancel=e=>{e.preventDefault();if(!['busy','fail'].includes(modal))closeModal()};
const mine=()=>G.players.find(p=>p.id===myID);
const turn=()=>G.players[G.turn];
let pendingAction=null;
const myTurn=()=>turn()?.id===myID&&!pendingAction;
const canFoldEarly=()=>G.earlyFold&&!pendingAction&&!myTurn()&&Poker.canFold(G,mine());
const watching=()=>net()&&!mine();
const net=()=>mode!=='practice';
function roomURL(id=''){
  const u=new URL(location.href);
  u.search=id?'?room='+id:'';
  u.hash=id;
  return u.href;
}
const invitation=()=>roomURL(code);
function readRoom(value){
  const text=value.trim().toUpperCase();
  return text.match(/(?:^|[?#&](?:ROOM=)?)([A-Z2-9]{6})(?=$|[^A-Z0-9])/)?.[1]||'';
}
function recentRoom(){
  try{
    const code=localStorage.getItem('river-last-room');
    return code&&/^[A-Z2-9]{6}$/.test(code)&&localStorage.getItem('river-session-'+code)?code:'';
  }catch{return ''}
}
function social(){
  const recent=recentRoom();
  if(!net())return '<h2>'+icon('friends')+'好友锦标赛<small>2–'+Poker.LIMIT+' 人</small></h2>'+
    '<label class="field">'+icon('person')+'<input aria-label="你的昵称" class="nickname" maxlength="10" placeholder="输入你的昵称" value="'+esc(name)+'"></label>'+
    '<div class="pair">'+btn('create',icon('plus')+'创建房间','gold')+btn('join',icon('enter')+'加入房间')+'</div>'+
    (recent?btn('returnSeat',icon('enter')+'回到上桌 · '+recent,'wide'):'');
  const t=G.tournament;
  const deputy=G.players.find(p=>p.id===G.standbyId);
  return '<h2>'+icon('friends')+'好友锦标赛<small>'+(t?t.done?'已结束':t.entries.filter(e=>!e.place&&!e.quit).length+' 人在赛':G.players.length+' / '+Poker.LIMIT+' 席')+'</small></h2>'+
    '<div class="roomcode">房间号 <b>'+code+'</b>'+btn('code',icon('copy'),'','aria-label="复制房间号"')+'</div>'+
    (mode==='guest'?'<div class="viewers network">'+esc(Room.network())+'</div>':'')+
    (deputy?'<small>备用房主 · '+esc(deputy.name)+'　同步完整牌局</small>':'')+
    (G.viewers?.length?'<div class="viewers">观战 '+G.viewers.length+' 人 · '+G.viewers.map(esc).join('、')+'</div>':'')+
    '<div class="pair">'+(t?.done?'':btn('invite',icon('copy')+'邀请好友','gold'))+
    (t?btn('scores',t.done?'比赛排名':'排名',t.done?'gold':''):'')+'</div>'+
    (watching()||t?.done?'':'<div class="viewers">关页或刷新会退赛 · 意外断线保留 30 秒</div>');
}
function blindText(g){
  const small=Poker.smallBlind(g);
  return small+' / '+small*2;
}
function previewBlinds(g){
  return g.tournament&&!g.running&&!g.tournament.done&&!g.tournament.waiting.length;
}
function tournamentBoard(){
  const t=G.tournament;
  const seat=e=>G.players.find(p=>p.id===e.id);
  const chips=e=>seat(e)?.stack||0;
  const rows=t.entries.slice().sort((a,b)=>(a.place||0)-(b.place||0)||chips(b)-chips(a));
  let html='<div class="score caption"><span>选手</span><span>筹码</span><span>补分</span></div><div class="ranking">';
  for(const e of rows){
    const p=seat(e),champ=e.id===t.champion;
    const ante=G.running?p?.ante:Poker.nextAnte(G,p);
    const rank=e.place?'第'+e.place+'名':e.quit?'退赛':t.waiting.includes(e.id)?'待补':!p?.online?'离线':!p.playing&&p.stack?'待上场':'在赛';
    html+='<div class="score'+(champ?' champion':'')+'"><span><small>'+(ante?(G.running?'已付底注 ':'下手底注 ')+ante:rank)+'</small><b>'+esc(e.name)+'</b>'+
      (e.id===myID?'<small>我</small>':e.id===G.hostId?'<small>房主</small>':'')+
      (p&&mode==='host'&&e.id!==myID&&!t.done?btn('remove','踢出','','data-id="'+esc(e.id)+'"'):'')+
      '</span><span>'+(champ?t.total:chips(e))+'</span><strong>'+(e.rebought?'已补':e.place?'—':'可用')+'</strong></div>';
  }
  return html+'</div><p class="foot">'+t.entries.length+' 人参赛 · 总筹码 '+t.total+' · 第 '+G.hand+' 手'+
    (t.done?'':'<br>'+(previewBlinds(G)?'下手盲注 '+blindText(G):'按筹码调整盲注')+' · 每人限补一次'+
      (t.carry?'<br>下一手主池加入退赛筹码 '+t.carry:''))+'</p>';
}
function podium(){
  const t=G.tournament,champ=t.entries.find(e=>e.id===t.champion);
  popup('podium','锦标赛结算','<div class="trophy">'+icon('cup')+'<b>'+(champ?'冠军 · '+esc(champ.name):'比赛结束')+'</b>'+
    (champ?'<span>赢得全部 '+t.total+' 筹码</span>':'')+'</div>'+tournamentBoard()+
    (G.fun?'<div class="pair">'+btn('medals','本场称号')+(G.prizes?btn('prizes','本场奖励'):'')+'</div>':'')+(mode==='host'?btn('reset','筹备下一场','gold wide'):btn('close','返回牌桌','wide')));
}
function ledger(){
  let html='<div class="tabs">'+btn('board',icon('cup')+'计分板',tab==='board'?'chosen':'')+btn('events',icon('list')+'牌局记录',tab==='events'?'chosen':'')+'</div>';
  if(G.fun)html='<div class="tabs trio">'+btn('board','排名',tab==='board'?'chosen':'')+btn('events','记录',tab==='events'?'chosen':'')+btn('medals','称号',tab==='medals'?'chosen':'')+(G.prizes?btn('prizes','奖励',tab==='prizes'?'chosen':''):'')+'</div>';
  if(tab==='prizes'&&G.prizes)return html+TableFun.prizes();
  if(tab==='medals')return html+TableFun.medals();
  if(tab==='board'){
    if(G.tournament)return html+tournamentBoard();
    const netScore=p=>p.stack+(G.running?p.total:0)-p.bought;
    const list=[...G.players].sort((a,b)=>netScore(b)-netScore(a));
    html+='<div class="score caption"><span>玩家</span><span>筹码</span><span>净分</span></div><div class="ranking">';
    for(const p of list){
      const score=netScore(p);
      html+='<div class="score"><span>'+face(p.icon)+'<b>'+esc(p.name)+'</b>'+
        (p.id===myID?'<small>我</small>':p.bot?'<small>AI</small>':p.id===(G.hostId||'host')?'<small>房主</small>':!p.online?'<small>离线</small>':'')+
        (mode==='host'&&p.id!==myID?btn('remove','踢出','','data-id="'+esc(p.id)+'" aria-label="踢出'+esc(p.name)+'"'):'')+
        '</span><span>'+p.stack+'</span><strong class="'+(score>0?'gain':score<0?'loss':'')+'">'+signed(score)+'</strong></div>';
    }
    html+='</div><p class="foot">'+(watching()?'正在观战 · 不占比赛座位':G.singleRebuy?'初始 1000 分 · 每人限补 1000 分一次<br>我的补分机会 '+(mine().bought===Poker.BUY?'1 / 1':'0 / 1'):'净分按已结算的牌局累计 · 初始 1000 分')+'</p>';
  }else{
    html+='<div class="events">'+(G.log.length?'<h4>第 '+G.hand+' 手</h4>'+G.log.map(s=>'<div>'+esc(s)+'</div>').join(''):'等候开局');
    for(const h of G.history)html+='<h4>第 '+h.hand+' 手 · '+(Poker.specials[h.special]?.[0]||'结算')+'</h4>'+
      h.scores.map(p=>'<div>'+esc(p.name)+'<strong class="'+(p.delta>0?'gain':'loss')+'">'+signed(p.delta)+'</strong></div>').join('');
    html+='</div>';
  }
  return html;
}
function players(){
  const index=Math.max(0,G.players.indexOf(mine())),list=G.players.slice(index).concat(G.players.slice(0,index));
  const spots=[[],['bottom'],['bottom','top'],['bottom','left','right'],['bottom','left','top','right'],['bottom','left','tl','tr','right'],['bottom','ll','ul','top','ur','lr']];
  const dense=list.length>6;
  if(dense){
    const topRow={7:['north2','north4'],8:['north3'],9:['north2','north4'],10:['north1','north3','north5']};
    spots[list.length]=['bottom',...(list.length===7?[]:['sw']),'west2','west1',...topRow[list.length],'east1','east2',...(list.length===7?[]:['se'])];
  }
  $('.arena').classList.toggle('dense',dense);
  return list.map((p,i)=>{
    const mine=p.id===myID,now=turn()===p,d=G.players[G.dealer]===p;
    const title=TableFun.title(p.id);
    let text=!p.online?'离线':now?'思考中':p.fold?'已弃牌':p.playing&&!G.running?signed(p.delta):p.tag;
    if(!p.online&&Number.isFinite(p.reconnectMs))text='离线 '+Math.ceil(p.reconnectMs/1000)+'s';
    const wager=G.running&&p.bet>0;
    if(dense&&wager&&!mine)text=(text||'已下')+' '+p.bet;
    return '<div data-player="'+esc(p.id)+'" class="seat '+spots[list.length][i]+(now?' active':'')+(p.fold?' folded':'')+(p.win?' winner':'')+'">'+
    (p.cards.length?'<div class="hand '+(p.cards.some(Boolean)?'open':'')+'">'+p.cards.map((c,j)=>card(c,!!(p.shown&(1<<j)))).join('')+'</div>':'')+
    '<div class="plate">'+face(p.icon)+'<div><b>'+esc(p.name)+(mine?' · 我':'')+'</b><span>'+chip+p.stack+'</span>'+(title?'<small class="byname">'+title+'</small>':'')+'</div>'+
    (G.fun&&p.online&&!watching()?btn('fun','','seat-hit','data-id="'+esc(p.id)+'" aria-label="与'+esc(p.name)+'互动"'):'')+
    (d?'<i class="dealer">D</i>':'')+(p.online&&p.mic?'<i class="live-mic" title="已开麦" aria-label="已开麦">'+icon('mic')+'</i>':'')+'</div>'+
    (text?'<div class="tag"'+(!p.online&&Number.isFinite(p.reconnectMs)?' data-until="'+(Date.now()+p.reconnectMs)+'"':'')+'>'+esc(text)+'</div>':'')+
    (wager&&(!dense||mine)?'<div class="wager">'+chip+p.bet+'</div>':'')+'</div>';
  }).join('');
}
function specialBrief(){
  const b=G.brief,box=$('#brief');
  box.hidden=!b;
  if(!b){box.replaceChildren();return}
  $('.victory')?.remove();
  const [name,rules]=Poker.specials[b.kind],seats=Poker.participants(G);
  const ready=seats.filter(p=>b.yes.includes(p.id)&&p.online);
  const rows=seats.map(p=>'<span class="'+(ready.includes(p)?'agreed':'')+'">'+face(p.icon)+
    '<b>'+esc(p.name)+'</b><small>'+(!p.online?'掉线':ready.includes(p)?'已确认':'待确认')+'</small></span>').join('');
  box.innerHTML='<section><div class="edition">第 '+b.hand+' 手　 /　 特殊局</div><h2>'+name+'</h2><p>'+rules+'</p>'+
    '<div class="roster">'+rows+'</div><footer>已确认 '+ready.length+' / '+seats.length+'　·　全部确认后发牌</footer></section>';
}
function center(){
  if(!G.hand)return '<div class="waiting"><small>房间号</small><strong>'+code+'</strong>'+btn('invite',icon('copy')+'复制邀请链接')+'</div>';
  const cards=Array.from({length:5},(_,i)=>G.board[i]?card(G.board[i]):'<div class="empty"></div>').join('');
  const extra=G.river2?card(G.river2):'';
  return '<div class="pot"><div class="stacks"><i></i><i></i><i></i></div>'+(G.running?'底池':'总池')+' <strong>'+G.pot+'</strong></div><div class="board'+(extra?' two-rivers':'')+'">'+cards+extra+'</div>'+
    '<div class="phase'+(G.special?' special-phase':'')+'"><span>'+(G.special?Poker.specials[G.special][0]+' · ':'')+G.phase+'</span></div>';
}
function bettingNotice(p){
  if(!G.tournament||!p.playing||p.fold||!p.stack)return '';
  const {short,opening,lock,cap,max}=Poker.limits(G,p);
  if(short)return '短筹码 · 可全下';
  if(cap!=null)return '大筹码 · '+(max<=G.price?'仅可跟注或弃牌':'本轮上限 '+max);
  if(G.special==='pot')return '底池限注 · 上限 '+max;
  return [opening?'开局 '+p.deals+'/'+Poker.OPEN_HANDS+' · 上限 '+Poker.OPEN_CAP:'',lock?'全下冷却 '+lock+' 手':''].filter(Boolean).join(' · ');
}
function controls(){
  const p=mine();
  const t=G.tournament;
  if(G.brief){
    const b=G.brief,allowed=Poker.participants(G).includes(p);
    const accepted=b.yes.includes(myID);
    return '<div class="finish"><div><b>'+Poker.specials[b.kind][0]+'</b><small>'+
      (allowed?'全员确认前不发牌、不扣分':'观战无需确认')+'</small></div>'+
      (allowed?btn('readySpecial',accepted?'已确认':'确认参加','gold',accepted?'disabled':''):'')+'</div>';
  }
  if(t?.done)return '<div class="finish"><b>锦标赛结束</b>'+btn('podium','查看排名','gold')+'</div>';
  if(!p&&G.retired)return '<div class="finish"><b>本场已退赛 · 观战中</b>'+btn('scores','查看排名')+'</div>';
  if(!p)return '<div class="finish"><div><b>正在观战</b><small>'+(G.running?'等待 '+esc(turn().name)+' 行动 <span id="clock"></span>':'只看公开牌 · 不占比赛座位')+'</small></div>'+btn('sit',G.players.length>=Poker.LIMIT?'座位已满':'入座参赛','gold',G.players.length>=Poker.LIMIT?'disabled':'')+'</div>';
  if(t?.waiting.length){
    const buy=Poker.canBuy(G,p);
    return '<div class="finish"><div><b>'+(buy?'最后一次补分机会':'等待 '+t.waiting.length+' 人决定补分')+'</b>'+
      '<small><span id="clock"></span> · 超时自动放弃</small>'+TableFun.receipt(myID)+'</div>'+(buy?'<div class="rebuy-actions">'+btn('buy','补入 1000 分','gold')+btn('decline','放弃并观战')+'</div>':btn('scores','查看排名'))+'</div>';
  }
  const out=!!t&&!p.stack;
  if(!G.running){
    const count=G.players.filter(q=>q.online&&(q.stack||q.bot)).length,offline=G.singleRebuy&&(!t||count<2)&&G.players.some(q=>!q.online&&q.stack);
    const result=!G.hand?'等待好友入座':G.results.length>2?G.results.length+' 人分池 · 共 '+G.pot+' 分':G.results.map(r=>esc(r.name)+' · '+esc(r.kind)+' +'+r.amount).join(' / ');
    const buy=Poker.canBuy(G,p);
    const action=buy?btn('buy','补入 1000 分','gold'):mode==='guest'?btn('scores','查看计分'):btn('start',(t&&G.fun&&(G.hand+1)%5===0?'特殊局':G.hand?'下一手':G.singleRebuy?'开始比赛':'开始发牌')+icon('arrow'),'gold',count<2||offline?'disabled':'');
    const status=offline?'等待掉线选手回桌':out?'本场已出局 · 观战中':!G.hand&&G.singleRebuy?'至少 2 人 · 可中途加入':count<2?'至少需要 2 人有筹码入座':mode==='guest'?'等待房主发牌':'已就绪 '+count+' 人';
    const ante=Poker.nextAnte(G,p);
    const reminder=ante?'连弃 '+p.bigFolds+' 手 · 下手底注 '+ante:status;
    return '<div class="finish"><div><b>'+result+'</b><small>'+
      (G.hand&&p.playing?'本手净分 '+signed(p.delta)+'　':'')+reminder+'</small>'+TableFun.receipt(myID)+'</div>'+action+'</div>';
  }
  if(!p.playing&&out)return '<div class="finish"><b>本场已出局 · 观战中</b>'+btn('scores','查看排名')+'</div>';
  if(!p.playing&&t)return '<div class="finish"><div><b>已入座 · 下一手参赛</b><small>初始 1000 分 · 可补分一次</small></div>'+btn('scores','查看排名')+'</div>';
  const o=Poker.options(G),enabled=myTurn(),disabled=enabled?'':'disabled';
  const early=canFoldEarly();
  let hint=enabled?'轮到你行动':!p.playing?'下一手自动入座':p.fold?'你已弃牌':!p.stack?'你已全下':'等待 '+esc(turn().name)+' 行动';
  if(pendingAction)hint='已提交，等待同步…';
  const forced=enabled&&o.call===p.stack;
  const info=forced?'可跟注全下':bettingNotice(p)||(enabled?(o.call?'需跟注 '+o.call:'可以过牌'):'');
  return '<div class="turn"><b class="'+(enabled?'gain':'')+'">'+hint+'</b><span id="clock"></span><small>'+info+'</small></div>'+
    '<div class="actions">'+btn('fold',early?'提前弃牌':p.fold?'已弃牌':'弃牌','fold',early?'':disabled)+btn('call',enabled&&o.call?(o.call===p.stack?'全下 ':'跟注 ')+o.call:'过牌','call',disabled)+
    btn('raise',icon('up')+(G.price?'加注':'下注'),'gold',enabled&&o.raise?'':'disabled')+btn('all','全下','all',enabled&&o.all?'':'disabled')+'</div>';
}
function clock(){
  for(const el of document.querySelectorAll('.tag[data-until]'))el.textContent='离线 '+Math.max(0,Math.ceil((Number(el.dataset.until)-Date.now())/1000))+'s';
  if(deadline)for(const el of document.querySelectorAll('#clock,.buy-clock'))el.textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000))+'s';
}
setInterval(clock,250);
function paint(g,id,m,c,time){
  const previous=G;
  const finished=g.tournament?.done&&!G?.tournament?.done;
  const changed=mode!==m||code!==c||G?.hand!==g.hand||myID!==id;
  const moved=changed||G?.revision!==g.revision;
  const folded=g.players.find(p=>p.id===id)?.fold;
  const foldChanged=changed||folded!==mine()?.fold;
  if(changed||foldChanged||!g.running||(moved&&pendingAction!=='earlyFold'))pendingAction=null;
  G=g;myID=id;mode=m;code=c;deadline=time;
  if(changed&&net()){
    if(readRoom(location.hash)!==code)history.replaceState(null,'',roomURL(code));
    if(!watching())try{localStorage.setItem('river-last-room',code)}catch{}
  }
  if(net())Voice.sync(g,id);
  if(g.brief&&!previous?.brief&&modal&&modal!=='leave')closeModal();
  if(moved&&modal==='raise')closeModal();
  if((modal==='buy'||modal==='decline')&&(changed||!Poker.canBuy(G,mine())))closeModal();
  if(modal==='podium'&&!g.tournament?.done)closeModal();
  if(moved)ding(myTurn()||!g.running);
  $('#mode').textContent=watching()?'观战':g.singleRebuy?'锦标赛':net()?'好友桌':'单人练习';
  const blindLabel=previewBlinds(g)?'下手盲注':'盲注';
  $('.blind-word').textContent=blindLabel;
  $('#blinds').parentElement.title=blindLabel;
  $('#blinds').textContent=blindText(g);
  $('#round').textContent=g.brief?'第 '+g.brief.hand+' 手':g.hand?'第 '+g.hand+' 手':'等待开局';
  $('#friends').textContent=net()?code:'好友联机';
  $('#exitRoom').hidden=!net();
  $('#exitRoom').textContent=watching()?'退出观战':'退出房间';
  $('#center').innerHTML=center();$('#seats').innerHTML=players();
  if(moved||foldChanged||!G.running||watching())$('#controls').innerHTML=controls();
  TableFun.sync(previous,changed);
  specialBrief();
  if(net()||!$('#social').children.length||changed)$('#social').innerHTML=social();
  $('#ledger').innerHTML=ledger();
  if(modal==='scores')$('#dialogBody .details').innerHTML=ledger();
  if(modal==='friends'&&net())$('#dialogBody .details').innerHTML=social();
  if(finished&&!$('.victory'))podium();
  clock();
}
function raiseBox(){
  const o=Poker.options(G);
  if(!myTurn()||!o.raise)return;
  if(o.min===o.max)return act('raise',o.max);
  popup('raise',G.price?'加注到':'下注到',
    (!o.all?'<p class="limit-note">'+bettingNotice(mine())+'<br>本轮可下至 '+o.min+'–'+o.max+' 分，含已投入筹码</p>':'')+
    '<div class="amount">'+btn('minus','−')+'<input type="number" inputmode="numeric" aria-label="目标总额" id="amount" min="'+o.min+'" max="'+o.max+'" value="'+o.min+'">'+btn('more','+')+'</div>'+
    '<input id="range" type="range" aria-label="调整筹码" min="'+o.min+'" max="'+o.max+'" value="'+o.min+'">'+
    '<div class="presets">'+[['最小',o.min],['半池',G.price+Math.round((G.pot+o.call)/2)],['满池',G.price+G.pot+o.call],[o.all?'全下':'上限',o.max]].map(([n,t])=>btn('set',n,'','data-to="'+Math.min(o.max,Math.max(o.min,t))+'"')).join('')+'</div>'+
    btn('confirm','确认下注','gold wide'));
}
function setAmount(x){
  const o=Poker.options(G);
  $('#amount').value=$('#range').value=Math.min(o.max,Math.max(o.min,Math.round(+x)||0));
}
document.addEventListener('paste',e=>{
  if(e.target.id!=='roomInput')return;
  const id=readRoom(e.clipboardData.getData('text'));
  if(id){e.preventDefault();e.target.value=id}
});
document.addEventListener('input',e=>{
  if(e.target.id==='range')setAmount(e.target.value);
  if(e.target.id==='amount')$('#range').value=e.target.value;
  if(e.target.classList.contains('nickname'))name=e.target.value;
  if(e.target.id==='roomInput')e.target.value=e.target.value.replace(/[^a-z0-9]/ig,'').toUpperCase();
});
function act(action,to){
  const early=action==='fold'&&canFoldEarly();
  if(!myTurn()&&!early)return;
  if(action==='raise'){
    const o=Poker.options(G);
    if(!o?.raise)return;
    if(!Number.isSafeInteger(to)||to<o.min||to>o.max)return note('请输入 '+o.min+'–'+o.max+' 的整数');
  }
  closeModal();
  if(mode==='guest'){
    pendingAction=early?'earlyFold':action;
    $('#controls').innerHTML=controls();clock();
  }
  Room.send(early?{type:'earlyFold',hand:G.hand}:{type:'act',action,to,rev:G.revision});
}
function nick(){
  name=Room.clean(name)||'牌友'+(100+Poker.rand(900));
  try{localStorage.setItem('river-name',name)}catch{}
  return name;
}
function join(prefill=''){
  if(name==='小狐狸')name='牌友'+(100+Poker.rand(900));
  popup('join','加入房间','<label>你的昵称<input id="nickname" maxlength="10" value="'+esc(name)+'"></label>'+
    '<label>房间号<input autocapitalize="characters" id="roomInput" value="'+esc(prefill)+'" maxlength="6" placeholder="输入 6 位房间号"></label>'+
    '<p>入座后关页或刷新会退出对局。意外断线可在 30 秒内重连。</p>'+
    '<div class="pair">'+btn('watch','只看牌')+btn('connect','加入牌桌','gold')+'</div>');
  $('#dialogBody #nickname').oninput=e=>name=e.target.value;
  $('#roomInput').focus();
}
async function copy(s){
  try{await navigator.clipboard.writeText(s);note('已复制到剪贴板')}
  catch{popup('copy','长按复制','<input readonly value="'+esc(s)+'">');$('#dialogBody input').select()}
}
function leave(){tab='board';closeModal();history.replaceState(null,'',roomURL());Room.practice(nick());$('#social').innerHTML=social()}
Voice.init(micIcon,note,sound);
Room.init({show:paint,note,fun:TableFun.play,voiceCapable:Voice.capable,voiceStop:Voice.stop,signal:Voice.signal,
  network:text=>{for(const el of document.querySelectorAll('.network'))el.textContent=text},
  ready:(route,restored)=>{closeModal();tab='board';pendingAction=null;G=null;note(restored?'已恢复对局 · '+route:route==='你已接任房主'||route==='牌桌已恢复'?route:route?'已连接好友桌 · '+route:'房间已创建')},
  busy:text=>popup('busy','好友联机','<p>'+text+'</p>'+btn('cancel','取消','wide'),false),
  fail:(s,retry,watch)=>popup('fail','连接提示','<p>'+esc(s)+'</p>'+btn('cancel','返回练习桌','wide')+(retry?btn('editRoom','修改昵称或房间号','wide','data-code="'+esc(retry)+'"')+btn('retry',watch?'重新观战':'重新连接','gold wide','data-code="'+esc(retry)+'"'+(watch?' data-watch="1"':'')):''),false)
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go]');if(!b)return;
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
  switch(b.dataset.go){
    case 'readySpecial':if(G.brief)Room.send({type:'readySpecial',hand:G.brief.hand});break;
    case 'fun':case 'throw':case 'quipTab':case 'quip':case 'reveal':case 'showCards':TableFun.click(b);break;
    case 'sit':if(watching())Room.send({type:'sit'});break;
    case 'mic':Voice.toggle();break;
    case 'sound':sound=!sound;Voice.setSound(sound);soundIcon();ding();try{localStorage.setItem('river-mute',sound?'0':'1')}catch{}break;
    case 'help':popup('help','牌桌说明','<h3>每五手一次特殊局</h3><p>第 5、10、15 手等，先抽取规则，全部在赛选手确认后自动发牌。六种各出现一次，抽完再重新随机。旁观者不必确认。</p>'+Object.values(Poker.specials).map(([title,rules])=>'<p><b>'+title+'</b>　'+rules+'</p>').join('')+'<h3>好友联机</h3><p>进房时选「只看牌」可旁观，观众不能发言或看未公开底牌。有空位时可点「入座参赛」。创建房间，把链接或房间号发给朋友。2–10 人入座，房主发牌。一名在线好友的浏览器会备份完整牌局，请只与信任的好友开桌。房主关页会自动退赛并交接。临时断网后请在 30 秒内用原浏览器重新连接。离线仍下盲注，行动超时自动过牌或弃牌。房主可在计分板踢人。</p><h3>牌桌互动</h3><p>点好友头像投掷道具，或点「互动」从常用、叫阵、接梗和祖安中选一句嘲讽。每次间隔 1.8 秒。结算后点「亮牌」可公开一张或两张自己的底牌，本手内不能收回。计分板的「称号」页展示本场得主。弃牌后自己的牌变灰，其他人仍看到牌背。右上角可单独退出房间或退出观战。</p><h3>赢家与奖励</h3><p>每手赢家在桌心撒金币，配一句随机嘲讽。锦标赛净赢得 1 星，连胜从第二手起每手得 2 星，集 3 星解锁烟花。每连亏 3 手或一手净亏至少一半起手筹码，得 1 星并解锁锦鲤。计分板「奖励」可查进度。动效和星星不影响筹码。</p><h3>牌桌语音</h3><p>进房默认闭麦。点顶部「开麦」并允许使用麦克风，其他入座的好友就能听见你。头像旁的绿色麦克风表示已开麦。点「闭麦」停止采集，喇叭控制收听和音效。切到后台或断线会自动闭麦。</p><h3>游戏与计分</h3><p>每人初始 1000 分，盲注从 5 / 10 开始。用两张底牌和五张公共牌组出最强的五张。加注金额指本轮总额。未全下时可提前弃牌，点击立即生效，本手不能撤回。联机每次行动限时 15 秒，超时自动过牌或弃牌。</p><p>全下按投入分池，同牌平分。单人练习可反复补分。</p><h3>好友桌下注限制</h3><p>每人前 3 手，翻牌前主动加注最多到 200 分，含盲注。连续 2 手主动全下，接下来 2 手不能主动全下。行动时剩余不足 200 分可正常全下。跟注可跟到对方的下注额，筹码不足可跟注全下。短筹码全下、跟注全下和强制盲注不计连推。中途入座单独计数，补分和重连不重置。</p><h3>大筹码与连续弃牌</h3><p>开手至少 3000 分且达到最少筹码的 3 倍时，盲注按最少筹码下调。面对仍能行动的对手，若仍有 3 倍差距，每轮主动下注最多到最小对手开手筹码的 20%，最低两个大盲。比如面对 1000 分最多下到 200。跟注不受限。</p><p>连续两手以大筹码身份弃牌，下一手仍符合条件时，额外交筹码差额的 1% 到主池。继续弃牌升到 2%、3% 后封顶。跟注后弃牌也算。打到摊牌或赢下本手清零。底注不抵盲注、跟注。</p><h3>好友锦标赛</h3><p>有空位时可中途加入，下一手开始参赛。新选手初始 1000 分，已出局者名次顺延。开局盲注 5 / 10，每手发牌前按在赛筹码中位数调整，大盲约为中位数的 1%，且尽量让最少筹码可付 25 次大盲。最低 1 / 2。本手盲注固定，加减按钮每次调一个大盲。首次输光后有 30 秒决定是否补入 1000 分。每场限补一次，放弃、超时或再次输光即出局，可继续观战。房主出局仍可发牌。</p><p>只剩一人拿到全部筹码时自动结算。越晚出局名次越高，同手出局比较本手开始前的筹码，等额并列。关闭、刷新或跳离网页按退出处理，切到后台不主动退赛。意外掉线保留 30 秒，超时自动退赛。退赛后本场只能观战，被踢后不可重进。退赛者的剩余筹码加入下一手主池，若只剩一人则直接归冠军。</p><h3>牌型从大到小</h3><p>皇家同花顺 › 同花顺 › 四条 › 葫芦 › 同花 › 顺子 › 三条 › 两对 › 一对 › 高牌</p>');break;
    case 'close':closeModal();if(!net())$('#social').innerHTML=social();break;
    case 'friends':popup('friends','牌桌','<div class="details">'+social()+'</div>');break;
    case 'scores':popup('scores','本桌战绩','<div class="details">'+ledger()+'</div>');break;
    case 'board':case 'events':case 'medals':case 'prizes':tab=b.dataset.go;$('#ledger').innerHTML=ledger();if(modal==='scores')$('#dialogBody .details').innerHTML=ledger();else if(modal==='podium')popup('scores','本桌战绩','<div class="details">'+ledger()+'</div>');break;
    case 'create':Room.connect(nick());break;
    case 'returnSeat':{
      const id=recentRoom();
      if(id)Room.connect(nick(),id);
      else join();
      break;
    }
    case 'join':join();break;
    case 'watch':case 'connect':{
      let id=$('#roomInput').value.trim().toUpperCase();
      if(!/^[A-Z2-9]{6}$/.test(id)){note('请输入 6 位房间号');break}
      history.replaceState(null,'',roomURL(id));
      if(b.dataset.go==='watch')Room.watch(nick(),id);else Room.connect(nick(),id);
      break;
    }
    case 'code':copy(code);break;
    case 'invite':copy(invitation());break;
    case 'leave':if(watching()){Room.leave();leave();break}popup('leave','退出房间？','<p>'+(mode==='host'?(Room.successor()?'房主将自动转给「'+esc(Room.successor())+'」，其他人继续本局。':'没有可接任的在线好友，离开将结束房间。'):'')+(G.tournament&&!G.tournament.done?'确认离开视为退赛。关页或刷新也会退赛，本场再进只能观战。未全下按弃牌处理，已全下仍结算。剩余筹码转入下一手主池或归冠军。':'')+'</p><div class="pair">'+btn('close','留在牌桌')+btn('cancel','确定退出','fold')+'</div>');break;
    case 'editRoom':leave();join(b.dataset.code);break;
    case 'retry':if(b.dataset.watch)Room.watch(nick(),b.dataset.code);else Room.connect(nick(),b.dataset.code);break;
    case 'cancel':
      if(modal==='leave'){
        if(recentRoom()===code)try{localStorage.removeItem('river-last-room')}catch{}
        Room.leave();
      }
      leave();break;
    case 'fold':case 'call':act(b.dataset.go);break;
    case 'all':if(myTurn()&&Poker.options(G)?.all)act('raise',Poker.options(G).max);break;
    case 'raise':raiseBox();break;
    case 'more':case 'minus':setAmount(+$('#amount').value+(b.dataset.go==='more'?1:-1)*2*Poker.smallBlind(G));break;
    case 'set':setAmount(b.dataset.to);break;
    case 'confirm':act('raise',+$('#amount').value);break;
    case 'remove':{
      const p=G.players.find(x=>x.id===b.dataset.id);
      if(mode!=='host'||!p||p===mine())break;
      popup('kick','踢出玩家？','<p>将「'+esc(p.name)+'」移出房间并立即释放座位。'+(G.tournament?'该玩家将退赛，剩余筹码转入下一手主池或归冠军。':'')+(G.running&&p.playing&&!p.fold?(p.stack?'本手按弃牌处理，已下注的筹码留在底池。':'该玩家已全下，仍参与本手结算。'):'')+'</p><div class="pair">'+btn('close','取消')+btn('kick','确认踢出','fold','data-id="'+esc(p.id)+'"')+'</div>');
      break;
    }
    case 'kick':if(mode==='host'&&modal==='kick'){closeModal();Room.send({type:'remove',id:b.dataset.id})}break;
    case 'start':Room.send({type:'start'});break;
    case 'podium':if(G.tournament?.done)podium();break;
    case 'reset':if(mode==='host'&&G.tournament?.done)Room.send({type:'reset'});break;
    case 'decline':
      if(Poker.canBuy(G,mine()))popup('decline','放弃本场补分？','<p>放弃后本场出局，只能观战。剩余 <span class="buy-clock"></span></p><div class="pair">'+btn('close','返回')+btn('confirmDecline','确认放弃','fold')+'</div>');
      clock();break;
    case 'confirmDecline':
      if(modal==='decline'&&Poker.canBuy(G,mine())){closeModal();Room.send({type:'decline'})}
      break;
    case 'buy':
      if(!Poker.canBuy(G,mine()))break;
      if(!G.singleRebuy){Room.send({type:'buy'});break}
      popup('buy','补入 1000 分？','<p>每场只能补一次，再输光就出局。剩余 <span class="buy-clock"></span></p><div class="pair">'+btn('close','暂不补分')+btn('confirmBuy','确认补分','gold')+'</div>');
      clock();
      break;
    case 'confirmBuy':
      if(modal==='buy'&&Poker.canBuy(G,mine())){closeModal();Room.send({type:'buy'})}
      break;
  }
});
soundIcon();Room.practice(name);
function openInvite(){
  const id=readRoom(location.hash)||readRoom(location.search);
  if(id&&!net()&&modal!=='busy')join(id);
}
window.addEventListener('hashchange',openInvite);
openInvite();
