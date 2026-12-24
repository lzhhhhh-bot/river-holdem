'use strict';
const Poker = (() => {
  const SB=5, BB=10, BUY=1000, LIMIT=10, TURN_MS=15000;
  const REBUY_MS=30000,blindSteps=[5,10,15,25,40,60,100,150,250,400,600,1000];
  const ranks='23456789TJQKA', suits='♠♥♣♦';
  const names=['高牌','一对','两对','三条','顺子','同花','葫芦','四条','同花顺','皇家同花顺'];
  function rand(n){
    const buf=new Uint32Array(1), limit=4294967296-4294967296%n;
    do crypto.getRandomValues(buf); while(buf[0]>=limit);
    return buf[0]%n;
  }
  function shuffle(){
    const d=Array.from({length:52},(_,i)=>ranks[i%13]+suits[i/13|0]);
    for(let i=51;i>0;i--){let j=rand(i+1);[d[i],d[j]]=[d[j],d[i]]}
    return d;
  }
  // Rank in base 15, with the category followed by up to five kickers.
  function five(a){
    const v=a.map(c=>ranks.indexOf(c[0])+2).sort((a,b)=>b-a);
    const u=[...new Set(v)], flush=a.every(c=>c[1]===a[0][1]);
    const straight=u.length===5?(v[0]-v[4]===4?v[0]:v.join()==='14,5,4,3,2'?5:0):0;
    const count=n=>v.filter(x=>x===n).length;
    u.sort((x,y)=>count(y)-count(x)||y-x);
    const m=count(u[0]),n=count(u[1]);
    const kind=straight&&flush?(straight===14?9:8):m===4?7:m===3&&n===2?6:flush?5:straight?4:m===3?3:m===2?(n===2?2:1):0;
    const kick=straight?[straight]:u;
    let score=kind;
    for(let i=0;i<5;i++)score=score*15+(kick[i]||0);
    return score;
  }
  function best(cards){
    let score=-1;
    for(let i=0;i<cards.length-4;i++)for(let j=i+1;j<cards.length-3;j++)
      for(let k=j+1;k<cards.length-2;k++)for(let l=k+1;l<cards.length-1;l++)
        for(let m=l+1;m<cards.length;m++)score=Math.max(score,five([cards[i],cards[j],cards[k],cards[l],cards[m]]));
    return score;
  }
  const label=score=>names[Math.floor(score/15**5)];
  const fresh=()=>({players:[],hand:0,phase:'等候入座',running:false,turn:-1,dealer:-1,board:[],pot:0,log:[],history:[],revision:0,price:0,raise:BB,earlyFold:true});
  function seat(g,id,name,bot=false){
    const seated=g.players.filter(p=>!p.departed);
    if(seated.length>=LIMIT||g.players.some(p=>p.id===id))return false;
    const t=g.tournament,returning=t?.entries.find(e=>e.id===id);
    if(t?.done&&!returning)return false;
    if(t&&!returning){
      // A late entrant ranks ahead of past eliminations, including tied groups.
      for(const e of t.entries)if(e.place)e.place++;
      t.entries.push({id,name,before:BUY});
      t.total+=BUY;
    }
    let icon=0;while(seated.some(p=>p.icon===icon))icon++;
    // Reconnecting live players reuse their existing seat. A vacated entrant can only watch.
    g.players.push({id,name,bot,icon,online:true,stack:returning?0:BUY,bought:returning?.rebought?2*BUY:BUY,bet:0,total:0,delta:0,win:0,cards:[],playing:false,fold:false,tag:returning?'观战':t||g.running?'下一手参赛':'已入座',wins:0});
    return true;
  }
  // The initial buy-in is already in bought. Rebuying must never erase a loss.
  function canBuy(g,p){
    return !g.running&&p.online&&!p.departed&&p.stack===0&&(!g.singleRebuy||
      (p.bought===BUY&&!g.tournament?.done&&g.tournament?.waiting.includes(p.id)));
  }
  function rebuy(g,p){
    if(!canBuy(g,p))return false;
    p.stack=BUY;p.bought+=BUY;p.tag='已补分';
    if(g.tournament){
      g.tournament.total+=BUY;
      g.tournament.entries.find(e=>e.id===p.id).rebought=true;
      standings(g);
    }
    log(g,p.name+' · 补入 '+BUY+' 分'+(g.singleRebuy?'（本桌已用完）':''));
    return true;
  }
  function log(g,s){g.log.unshift(s);g.log.length=Math.min(60,g.log.length)}
  // One roster per tournament. Never derive ranks from which seats are still online.
  function standings(g){
    const t=g.tournament;
    if(!t||t.done||g.running)return;
    const alive=t.entries.filter(e=>!e.place);
    const seatOf=e=>g.players.find(p=>p.id===e.id);
    const pending=alive.filter(e=>!e.quit&&!e.declined&&!e.rebought&&seatOf(e)?.stack===0);
    const sweep=alive.find(e=>e.award===t.total);
    t.waiting=sweep||alive.filter(e=>!e.quit).length>1?pending.map(e=>e.id):[];
    if(t.waiting.length)return;
    const lost=alive.filter(e=>e.quit||!seatOf(e)?.stack);
    // Simultaneous eliminations use stacks at the start of this hand, never click order.
    if(lost.length===alive.length){
      // A departing all-in can still win the entire pot if nobody rebuys.
      const last=sweep||alive.filter(e=>!e.quit).sort((a,b)=>b.before-a.before)[0];
      if(last)lost.splice(lost.indexOf(last),1);
    }
    const rank=alive.length-lost.length;
    for(const e of lost){
      const ahead=lost.filter(q=>q.quit===e.quit?q.before>e.before:!q.quit);
      e.place=rank+1+ahead.length;
      const p=seatOf(e);
      if(p)p.tag='观战';
      log(g,e.name+' · '+(e.quit?'退赛':'淘汰')+' · 第 '+e.place+' 名');
    }
    if(rank>1)return;
    const winner=alive.find(e=>!e.place);
    if(winner){
      const p=seatOf(winner);
      if(p&&!winner.quit){p.stack+=t.carry;t.carry=0}
      winner.place=1;t.champion=winner.id;
      log(g,winner.name+' · 冠军 · '+t.total+' 分');
    }
    t.done=true;g.phase='锦标赛结束';
  }
  function decline(g,id){
    const t=g.tournament;
    if(g.running||!t?.waiting.includes(id))return false;
    t.entries.find(e=>e.id===id).declined=true;
    standings(g);return true;
  }
  function resetTournament(g){
    if(!g.tournament?.done)return false;
    const seated=g.players;
    delete g.tournament;delete g.bonus;delete g.results;delete g.sb;
    Object.assign(g,fresh());
    for(const p of seated){
      seat(g,p.id,p.name);
      Object.assign(g.players[g.players.length-1],{online:p.online,voice:p.voice,mic:p.mic});
    }
    return true;
  }
  function after(g,i,condition){
    for(let k=1;k<=g.players.length;k++){
      const j=(i+k)%g.players.length;
      if(condition(g.players[j]))return j;
    }
    return -1;
  }
  const active=p=>p.playing&&!p.fold, can=p=>active(p)&&p.stack>0;
  function canFold(g,p){
    return !!(g.running&&p&&p.online&&can(p));
  }
  function foldEarly(g,id,hand){
    const p=g.players.find(q=>q.id===id);
    if(hand!==g.hand||!canFold(g,p))return false;
    // The turn may have reached this seat while the message was in transit.
    const actor=g.players[g.turn];
    if(p===actor)return act(g,id,'fold',0,g.revision);
    const phase=g.phase,price=g.price,raise=options(g).raise;
    p.fold=true;p.tag='提前弃牌';
    log(g,p.name+' · 提前弃牌');
    advance(g,g.turn-1);
    // Keep an in-flight action valid if the current decision hasn't changed.
    if(!g.running||actor!==g.players[g.turn]||phase!==g.phase||price!==g.price||raise!==options(g).raise)g.revision++;
    return true;
  }
  // Preserve contributions and the original betting order until pots are settled.
  function compact(g){
    for(let i=g.players.length-1;i>=0;i--){
      const p=g.players[i];
      if(!p.departed||(g.running&&p.playing))continue;
      const t=g.tournament;
      if(t&&!t.done){
        const entry=t.entries.find(e=>e.id===p.id);
        if(entry&&!entry.place){
          if(p.win&&p.stack===t.total)entry.award=p.stack;
          entry.quit=true;t.carry+=p.stack;p.stack=0;
        }
      }
      if(g.dealer>=i)g.dealer--;
      if(g.turn>i)g.turn--;
      g.players.splice(i,1);
    }
  }
  function vacate(g,id,reason){
    const p=g.players.find(q=>q.id===id&&!q.departed);
    if(!p)return false;
    p.online=false;p.departed=true;
    log(g,p.name+' · '+reason);
    if(g.running&&can(p)){
      p.fold=true;
      g.revision++;
      advance(g,g.turn-1);
    }
    compact(g);
    standings(g);
    return true;
  }
  function pay(g,p,amount){
    const x=Math.min(p.stack,amount);
    p.stack-=x;p.bet+=x;p.total+=x;g.pot+=x;
  }
  function start(g){
    // A disconnected entrant keeps their seat and continues to pay blinds.
    // A lone online player cannot deal hands against an empty table.
    const ready=g.players.filter(p=>(p.online||g.tournament)&&p.stack>0);
    if(g.running||ready.filter(p=>p.online).length<2||g.tournament?.done||g.tournament?.waiting.length)return false;
    if(g.singleRebuy){
      if(!g.tournament&&g.players.some(p=>!p.online&&p.stack))return false;
      g.tournament??={entries:ready.map(p=>({id:p.id,name:p.name})),waiting:[],carry:0,total:ready.length*BUY};
      for(const p of ready)g.tournament.entries.find(e=>e.id===p.id).before=p.stack;
      g.sb=blindSteps[Math.min(blindSteps.length-1,Math.floor(g.hand/6))];
    }
    const small=g.sb||SB,big=small*2;
    g.deck=shuffle();g.board=[];g.hand++;g.running=true;g.phase='翻牌前';g.pot=0;g.results=[];g.log=[];
    if(g.tournament){
      g.bonus=g.tournament.carry;g.tournament.carry=0;g.pot=g.bonus;
      if(g.bonus)log(g,'退赛筹码并入主池 · '+g.bonus);
    }
    g.price=big;g.raise=big;g.revision++;
    for(const p of g.players){
      p.playing=ready.includes(p);p.cards=[];p.fold=false;p.bet=p.total=p.delta=0;p.last=null;p.reveal=false;p.win=0;
      p.tag=p.playing?'':!p.online?'离线':g.singleRebuy?'观战':'待补分';p.handName='';
    }
    g.dealer=after(g,g.dealer,p=>p.playing);
    const sb=ready.length===2?g.dealer:after(g,g.dealer,p=>p.playing);
    const bb=after(g,sb,p=>p.playing);
    for(let i=0;i<2;i++)for(let k=1;k<=g.players.length;k++){
      let p=g.players[(g.dealer+k)%g.players.length];if(p.playing)p.cards.push(g.deck.pop());
    }
    for(const [idx,x,name] of [[sb,small,'小盲'],[bb,big,'大盲']]){
      let p=g.players[idx];pay(g,p,x);p.tag=name;log(g,p.name+' · '+name+' '+p.bet);
    }
    advance(g,bb);return true;
  }
  function options(g){
    const p=g.players[g.turn];
    if(!g.running||!p)return null;
    const call=Math.max(0,Math.min(g.price-p.bet,p.stack)),max=p.bet+p.stack;
    const raise=max>g.price&&(p.last===null||g.price-p.last>=g.raise)&&g.players.some(q=>q!==p&&can(q));
    return {call,max,min:Math.min(max,g.price+g.raise),raise};
  }
  function act(g,id,type,target,revision){
    const p=g.players[g.turn],o=options(g);
    if(!o||p.id!==id||revision!==g.revision)return false;
    if(type==='fold'){p.fold=true;p.tag='弃牌'}
    else if(type==='call'){
      pay(g,p,o.call);p.tag=!p.stack?'全下':o.call?'跟注':'过牌';
    }else if(type==='raise'&&o.raise&&Number.isSafeInteger(target)&&target>=o.min&&target<=o.max){
      pay(g,p,target-p.bet);p.tag=!p.stack?'全下':g.price?'加注':'下注';
      g.raise=Math.max(g.raise,target-g.price);g.price=target;
    }else return false;
    p.last=g.price;g.revision++;
    log(g,p.name+' · '+p.tag+(['弃牌','过牌'].includes(p.tag)?'':' '+p.bet));
    advance(g,g.turn);return true;
  }
  function advance(g,i){
    for(;;){
      const remaining=g.players.filter(active),movers=g.players.filter(can);
      if(remaining.length===1)return settle(g);
      if(movers.length===1)g.price=Math.max(...remaining.map(q=>q.bet));
      const j=after(g,i,q=>can(q)&&(q.bet<g.price||(q.last===null&&movers.length>1)));
      if(j!==-1){g.turn=j;return}
      if(g.board.length===5)return settle(g);
      g.deck.pop();
      const n=g.board.length?1:3;
      for(let t=0;t<n;t++)g.board.push(g.deck.pop());
      g.phase=({3:'翻牌',4:'转牌',5:'河牌'})[g.board.length];
      log(g,g.phase+' · '+g.board.slice(-n).join(' '));
      for(const p of g.players){p.last=null;p.bet=0;if(can(p))p.tag=''}
      g.price=0;g.raise=g.sb?g.sb*2:BB;i=g.dealer;
    }
  }
  function settle(g){
    const alive=g.players.filter(active);
    const ranking=new Map();
    for(const p of alive){
      p.reveal=alive.length>1;
      const score=p.reveal?best([...p.cards,...g.board]):0;
      p.handName=p.reveal?label(score):'其余玩家弃牌';ranking.set(p,score);
    }
    // Refunds must not change which players contributed to later tiers.
    const invested=new Map(g.players.map(p=>[p,p.total]));
    const levels=[...new Set([...invested.values()].filter(Boolean))].sort((a,b)=>a-b);
    function award(eligible,amount){
      const high=Math.max(...eligible.map(p=>ranking.get(p)));
      const winners=eligible.filter(p=>ranking.get(p)===high);
      const pos=p=>(g.players.indexOf(p)-g.dealer-1+g.players.length)%g.players.length;
      winners.sort((a,b)=>pos(a)-pos(b));
      winners.forEach((p,i)=>{p.win+=Math.floor(amount/winners.length)+(i<amount%winners.length?1:0)});
    }
    if(g.bonus)award(alive,g.bonus);
    g.bonus=0;
    let last=0;
    for(const level of levels){
      const paid=g.players.filter(p=>invested.get(p)>=level);
      const amount=paid.length*(level-last);last=level;
      if(paid.length===1&&active(paid[0])){paid[0].stack+=amount;paid[0].total-=amount;continue}
      let eligible=paid.filter(active);
      // Early folds can leave a live seat that hasn't had a chance to call yet.
      // Folded bets stay in the pot, without lifting an all-in player's cap.
      if(!eligible.length)eligible=alive.filter(can);
      if(!eligible.length){
        // All contenders for this side pot left before showdown.
        for(const p of paid){p.stack+=amount/paid.length;p.total-=amount/paid.length}
        continue;
      }
      award(eligible,amount);
    }
    g.pot=0;
    for(const p of g.players){
      p.bet=0;p.stack+=p.win;p.delta=p.win-p.total;g.pot+=p.win;
      if(p.win){p.wins++;g.results.push({name:p.name,amount:p.win,kind:p.handName});log(g,p.name+' · 赢得 '+p.win+' 分')}
      if(active(p))p.tag=p.handName;
    }
    g.history.unshift({hand:g.hand,results:g.results,scores:g.players.filter(p=>p.playing).map(p=>({name:p.name,delta:p.delta}))});
    g.history.length=Math.min(30,g.history.length);
    g.turn=-1;g.running=false;g.phase='本手结算';delete g.deck;
    compact(g);
    standings(g);
  }
  function view(g,id){
    const {deck,...v}=g;
    if(g.tournament)v.tournament={...g.tournament,entries:g.tournament.entries.map(e=>({...e})),waiting:g.tournament.waiting.slice()};
    const visible=g.players.filter(p=>!p.departed);
    return {...v,turn:visible.indexOf(g.players[g.turn]),dealer:visible.indexOf(g.players[g.dealer]),
      players:visible.map(p=>({...p,cards:p.id===id||p.reveal?p.cards:p.cards.map(()=>null)}))};
  }
  return {fresh,seat,start,act,canBuy,rebuy,decline,resetTournament,canFold,foldEarly,options,best,label,view,rand,BUY,SB,BB,LIMIT,TURN_MS,REBUY_MS,log,vacate};
})();
if(typeof module!=='undefined')module.exports=Poker;
