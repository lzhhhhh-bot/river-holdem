'use strict';
const Poker = (() => {
  const SB=5, BB=10, BUY=1000, LIMIT=10, TURN_MS=15000;
  const REBUY_MS=30000,MEDIAN_BB=100,SHORT_BB=25;
  const OPEN_HANDS=3,OPEN_CAP=200,SHORT_STACK=200,SHOVE_LOCK=2;
  const BIG_RATIO=3,FREE_FOLDS=2,MAX_ANTE_PERCENT=3;
  const specials={
    bomb:['炸弹底池','不设大小盲，每人投入两个大盲，筹码不足则全下。直接发三张公共牌，从翻牌圈开始下注。'],
    rivers:['双河牌','前四张公共牌共用，河牌同时发两张，只下注一轮。摊牌时两条河各分一半，每个池的单数余分归第一条河。'],
    open:['明一张','每人第一张底牌从发牌起公开，第二张保密。弃牌后明牌仍可见，正常下注和比牌。'],
    pot:['底池限注','下注最多一个底池。加注时先算跟注后的底池，再以此为最大加注增量。其他限注仍生效。'],
    short:['短牌风暴','只用 6 到 A 的 36 张牌。牌型大小不变，A 只作高牌，最小顺子是 6、7、8、9、10。'],
    fast:['闪电摊牌','只有翻牌前一轮下注。只要还有两家留在局内，就连续发完五张公共牌，直接摊牌比大小。']
  };
  const ranks='23456789TJQKA', suits='♠♥♣♦';
  const PROPS=['鸡蛋','西红柿','拖鞋','鲜花','烟花','锦鲤'];
  const FIREWORK_STARS=3;
  function canThrow(g,id,i){
    if(!Number.isInteger(i)||i<0||i>=PROPS.length)return false;
    if(i<4)return true;
    const prize=g.tournament?.entries.find(e=>e.id===id)?.prize;
    return !!(g.prizes&&prize&&(i===4?prize.stars>=FIREWORK_STARS:prize.lucky));
  }
  // Apply once at settlement. A prize never enters the pot or the ranking calculation.
  function reward(g,p){
    const e=g.tournament.entries.find(q=>q.id===p.id);
    const last=e.prize||{stars:0,run:0,lucky:false};
    if(last.hand===g.hand||p.departed)return;
    const run=p.delta>0?Math.max(0,last.run)+1:p.delta<0?Math.min(0,last.run)-1:0;
    const heavy=p.delta<0&&-2*p.delta>=e.before;
    const comfort=heavy||(run<0&&run%3===0);
    const gain=run>=2?2:run===1||comfort?1:0;
    const stars=last.stars+gain;
    const reason=heavy?'再接再厉':comfort?'时来运转':run>=2?run+' 连胜':run===1?'赢牌':'';
    const unlock=[];
    if(comfort&&!last.lucky)unlock.push('锦鲤');
    if(last.stars<FIREWORK_STARS&&stars>=FIREWORK_STARS)unlock.push('烟花');
    e.prize={hand:g.hand,stars,run,gain,reason,comfort,lucky:last.lucky||comfort,unlock};
    if(gain)log(g,p.name+' · '+reason+' +'+gain+' 星'+(unlock.length?' · 解锁'+unlock.join('、'):''));
  }
  const QUIPS=[
    '你有东西吗？','再想想？','谢谢老板！','就这？','有本事全下！','跟得起吗？','你是真敢啊！','河牌救我！',
    '你这把演谁呢？','耳机里有教练？','别光摸筹码啊！','你敢亮我就信。','加这点，试水温？','你连呼吸都在诈。','来，抓我个现行！','底池给你捂热了。',
    '我先弃为敬。','这手算我请的。','我跟的是人情。','发牌的，自己人！','又拿到说明书了。','我就差五张牌。','河牌是你亲戚？','这牌我奶奶都扔。',
    '够特','2kb','jieshubu','发x条了','你要是不allin xx不xx','玩的最好，运气最差'
  ];
  const FUN_CD=1800;
  const cheers=['你们打牌，我来收租！','这就没人跟了？','谢谢各位老板捧场！','别急，排队给我送！','你们的筹码真好用！','下把记得带点牌来！','这桌我坐庄，谁有意见？','你们先聊，我数个钱。'];
  // Titles only use public actions, public showdowns and voluntary two-card reveals.
  const titles=[
    ['忍者神龟','最长连续弃牌，至少 10 手',s=>s.streak>=10?s.streak:0],
    ['空城计大师','加注赢下未摊牌的底池，亮两张证实只有高牌',s=>s.bluffs],
    ['河牌亲儿子','转牌落后，河牌反超赢池次数最多',s=>s.rivers],
    ['大冤种','转牌领先，河牌被反超落空最多',s=>s.beaten],
    ['赌场泥头车','淘汰对手最多',s=>s.kos],
    ['祖安全推王','主动全下次数最多',s=>s.shoves],
    ['散财童子','本场第一个补分',s=>s.first],
    ['皇家缩头龟','参赛至少 3 手，弃牌率最高',s=>s.hands>=3?s.folds/s.hands:0],
    ['天选之人','公开摊牌中打出最强牌型',s=>s.best],
    ['慈善赌王','累计净亏损最多',s=>-s.net]
  ];
  function awards(t){
    return titles.map(([, ,score])=>{
      let high=0,holder=null;
      for(const e of t.entries){
        const value=score(e.stats||{});
        if(value>high){high=value;holder=e.id}
      }
      return holder;
    });
  }
  function stats(g,p){
    const entry=g.tournament.entries.find(e=>e.id===p.id);
    return entry.stats??={hands:0,folds:0,run:0,streak:0,net:0,shoves:0,kos:0,rivers:0,beaten:0,bluffs:0,best:0};
  }
  function recordHand(g,alive,ranking){
    const turn=new Map();
    if(alive.length>1&&g.board.length===5){
      for(const p of alive)turn.set(p,best([...p.cards,...g.board.slice(0,4)]));
    }
    const lead=Math.max(...turn.values()),final=Math.max(...ranking.values());
    for(const p of g.players){
      if(!p.playing)continue;
      if(g.prizes)reward(g,p);
      const s=stats(g,p);
      s.hands++;s.net+=p.delta;
      if(p.pushed)s.shoves++;
      if(p.shoveLock>0)p.shoveLock--;
      p.shoveRun=p.pushed&&!p.shortPush?(p.shoveRun||0)+1:0;
      if(p.shoveRun===2){
        p.shoveLock=SHOVE_LOCK;p.shoveRun=0;
        log(g,p.name+' · 连续两手主动全下，接下来两手限制主动全下');
      }
      if(p.fold){s.folds++;s.run++}else s.run=0;
      p.bigFolds=p.bigStack&&p.fold?(p.bigFolds||0)+1:0;
      s.streak=Math.max(s.streak,s.run);
      if(!p.reveal)continue;
      s.best=Math.max(s.best,ranking.get(p));
      if(turn.get(p)<lead&&ranking.get(p)===final&&p.win)s.rivers++;
      if(turn.get(p)===lead&&ranking.get(p)<final&&!p.win)s.beaten++;
    }
  }
  function showCards(g,p,hand,mask){
    if(g.running||hand!==g.hand||!p?.playing||!p.online||p.departed||p.reveal||p.cards.length!==2)return false;
    if(![1,2,3].includes(mask)||(p.shown&mask)===mask)return false;
    p.shown|=mask;
    log(g,p.name+' · 亮牌 '+p.cards.filter((_,i)=>p.shown&(1<<i)).join(' '));
    if(g.tournament&&p.shown===3&&p.win&&p.raised&&g.board.length>=3&&best([...p.cards,...g.board])<15**5)stats(g,p).bluffs++;
    return true;
  }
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
      if(!g.tournament.entries.some(e=>e.rebought))stats(g,p).first=1;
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
      if(!e.quit&&p?.bustedBy){
        const winner=t.entries.find(q=>q.id===p.bustedBy);
        if(winner?.stats)winner.stats.kos++;
      }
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
    for(const k of ['special','brief','pool','river2'])delete g[k];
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
    const phase=g.phase,price=g.price,before=options(g);
    p.fold=true;p.tag='提前弃牌';
    log(g,p.name+' · 提前弃牌');
    advance(g,g.turn-1);
    // Keep an in-flight action valid if the current decision hasn't changed.
    const next=options(g);
    if(!g.running||actor!==g.players[g.turn]||phase!==g.phase||price!==g.price||before.raise!==next.raise||before.max!==next.max)g.revision++;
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
    if(g.tournament?.done)delete g.brief;
    return true;
  }
  function pay(g,p,amount){
    const x=Math.min(p.stack,amount);
    p.stack-=x;p.bet+=x;p.total+=x;g.pot+=x;
  }
  const participants=g=>g.players.filter(p=>!p.departed&&p.stack>0&&(p.online||g.tournament));
  const dominates=(high,low)=>high>=BIG_RATIO*Math.max(BUY,low);
  function anteFor(p,low){
    if(!dominates(p.stack,low)||!(p.bigFolds>=FREE_FOLDS))return 0;
    const percent=Math.min(MAX_ANTE_PERCENT,p.bigFolds-FREE_FOLDS+1);
    return Math.floor((p.stack-low)*percent/100);
  }
  function nextAnte(g,p){
    if(!p||g.running||!g.tournament||g.tournament.done||g.tournament.waiting.length)return 0;
    return anteFor(p,Math.min(...participants(g).map(q=>q.stack)));
  }
  // Lock the stakes before posting. Both the inter-hand preview and the host
  // use the same eligible stacks, including seats held during reconnection.
  function smallBlind(g){
    if(!g.singleRebuy)return SB;
    if(g.running||g.tournament?.done||g.tournament?.waiting.length)return g.sb||SB;
    const stacks=participants(g).map(p=>p.stack).sort((a,b)=>a-b);
    if(stacks.length<2)return g.sb||SB;
    const mid=Math.floor(stacks.length/2);
    const median=stacks.length%2?stacks[mid]:(stacks[mid-1]+stacks[mid])/2;
    // Integer 1:2 blinds. The 1/2 floor takes precedence below 50 chips.
    const spread=dominates(stacks.at(-1),stacks[0]);
    return Math.max(1,Math.min(Math.round(median/(2*MEDIAN_BB)),Math.floor(stacks[0]/(2*(spread?MEDIAN_BB:SHORT_BB)))));
  }
  function confirmSpecial(g,id,hand){
    const b=g.brief;
    if(!b||hand!==b.hand||b.yes.includes(id)||!participants(g).some(p=>p.id===id&&p.online))return false;
    b.yes.push(id);
    return true;
  }
  function trySpecial(g){
    if(!g.brief||g.migrating||g.running||g.tournament?.done)return false;
    const ready=participants(g);
    if(ready.length<2||!ready.every(p=>p.online&&g.brief.yes.includes(p.id)))return false;
    const {kind}=g.brief;
    delete g.brief;
    return deal(g,ready,kind);
  }
  function start(g){
    // A disconnected entrant keeps their seat and continues to pay blinds.
    // A lone online player cannot deal hands against an empty table.
    const ready=participants(g);
    if(g.brief||g.running||ready.filter(p=>p.online).length<2||g.tournament?.done||g.tournament?.waiting.length)return false;
    if(g.singleRebuy&&g.fun&&(g.hand+1)%5===0){
      if(!g.pool?.length)g.pool=Object.keys(specials);
      const kind=g.pool.splice(rand(g.pool.length),1)[0];
      g.brief={kind,hand:g.hand+1,yes:[]};
      g.revision++;
      return true;
    }
    return deal(g,ready,null);
  }
  function deal(g,ready,kind){
    if(g.singleRebuy){
      if(!g.tournament&&g.players.some(p=>!p.online&&p.stack))return false;
      g.tournament??={entries:ready.map(p=>({id:p.id,name:p.name})),waiting:[],carry:0,total:ready.length*BUY};
      for(const p of ready){
        g.tournament.entries.find(e=>e.id===p.id).before=p.stack;
        p.deals=(p.deals||0)+1;
      }
      g.sb=smallBlind(g);
    }
    const small=g.sb||SB,big=small*2;
    g.deck=shuffle();g.board=[];g.hand++;g.running=true;g.phase='翻牌前';g.pot=0;g.results=[];g.log=[];
    g.special=kind;delete g.river2;
    if(kind==='short')g.deck=g.deck.filter(c=>!'2345'.includes(c[0]));
    if(kind)log(g,'特殊局 · '+specials[kind][0]);
    if(g.tournament){
      g.bonus=g.tournament.carry;g.tournament.carry=0;g.pot=g.bonus;
      if(g.bonus)log(g,'退赛筹码并入主池 · '+g.bonus);
      // Dead money: the ante buys no call credit and never creates a side pot.
      const low=Math.min(...ready.map(p=>p.stack));
      for(const p of g.players){
        p.bigStack=ready.includes(p)&&dominates(p.stack,low);
        p.ante=p.bigStack?anteFor(p,low):0;
        if(!p.ante)continue;
        p.stack-=p.ante;g.bonus+=p.ante;g.pot+=p.ante;
        log(g,p.name+' · 连弃 '+p.bigFolds+' 手，额外底注 '+p.ante+' 入主池');
      }
    }
    g.price=big;g.raise=big;g.revision++;
    for(const p of g.players){
      p.playing=ready.includes(p);p.cards=[];p.fold=false;p.bet=p.total=p.delta=0;p.last=null;p.reveal=false;p.win=0;
      p.shown=kind==='open'&&p.playing?1:0;p.shove=0;p.raised=false;p.bustedBy=null;p.pushed=false;p.shortPush=false;
      p.tag=p.playing?'':!p.online?'离线':g.singleRebuy?'观战':'待补分';p.handName='';
    }
    g.dealer=after(g,g.dealer,p=>p.playing);
    const sb=ready.length===2?g.dealer:after(g,g.dealer,p=>p.playing);
    const bb=after(g,sb,p=>p.playing);
    for(let i=0;i<2;i++)for(let k=1;k<=g.players.length;k++){
      let p=g.players[(g.dealer+k)%g.players.length];if(p.playing)p.cards.push(g.deck.pop());
    }
    if(kind==='bomb'){
      for(const p of ready){
        pay(g,p,big*2);log(g,p.name+' · 炸弹底注 '+p.bet);
      }
      street(g);
      advance(g,g.dealer);return true;
    }
    for(const [idx,x,name] of [[sb,small,'小盲'],[bb,big,'大盲']]){
      let p=g.players[idx];pay(g,p,x);p.tag=name;log(g,p.name+' · '+name+' '+p.bet);
    }
    advance(g,bb);return true;
  }
  function bigStackCap(g,p){
    if(!g.running||!p.bigStack||!can(p))return null;
    // Use pre-deal stacks, so a call cannot shrink another player's limit.
    const initial=q=>q.stack+q.total+(q.ante||0);
    let low=Infinity;
    for(const q of g.players)if(q!==p&&can(q))low=Math.min(low,initial(q));
    if(!dominates(initial(p),low))return null;
    return Math.max(4*g.sb,Math.floor(low/5));
  }
  function limits(g,p){
    const short=p.stack<SHORT_STACK;
    const restricted=g.tournament&&p.playing&&!short;
    const opening=!!(restricted&&p.deals<=OPEN_HANDS&&!g.board.length);
    const lock=restricted?p.shoveLock||0:0;
    const full=p.bet+p.stack;
    // The cap applies to the street total, including blinds. Calls never use this ceiling.
    const cap=restricted?bigStackCap(g,p):null;
    const potMax=g.special==='pot'?g.price+g.pot+Math.max(0,g.price-p.bet):full;
    const max=Math.min(opening?OPEN_CAP:full,full-(lock?1:0),cap??full,potMax);
    return {opening,lock,short,full,max,cap};
  }
  function options(g){
    const p=g.players[g.turn];
    if(!g.running||!p)return null;
    const call=Math.max(0,Math.min(g.price-p.bet,p.stack));
    const {max,full}=limits(g,p);
    // Only a real all-in can raise by less than a full increment.
    const min=Math.min(full,g.price+g.raise);
    const raise=max>=min&&max>g.price&&(p.last===null||g.price-p.last>=g.raise)&&g.players.some(q=>q!==p&&can(q));
    return {call,max,min,raise,all:raise&&max===full};
  }
  function act(g,id,type,target,revision){
    const p=g.players[g.turn],o=options(g);
    if(!o||p.id!==id||revision!==g.revision)return false;
    if(type==='fold'){p.fold=true;p.tag='弃牌'}
    else if(type==='call'){
      pay(g,p,o.call);p.tag=!p.stack?'全下':o.call?'跟注':'过牌';
    }else if(type==='raise'&&o.raise&&Number.isSafeInteger(target)&&target>=o.min&&target<=o.max){
      p.raised=true;
      p.pushed=target===p.bet+p.stack;
      p.shortPush=p.pushed&&p.stack<SHORT_STACK;
      pay(g,p,target-p.bet);p.tag=!p.stack?'全下':g.price?'加注':'下注';
      g.raise=Math.max(g.raise,target-g.price);g.price=target;
    }else return false;
    if(!p.stack&&!p.fold)p.shove=p.total;
    p.last=g.price;g.revision++;
    log(g,p.name+' · '+p.tag+(['弃牌','过牌'].includes(p.tag)?'':' '+p.bet));
    advance(g,g.turn);return true;
  }
  function street(g){
    g.deck.pop();
    const n=g.board.length?1:3;
    for(let t=0;t<n;t++)g.board.push(g.deck.pop());
    g.phase=({3:'翻牌',4:'转牌',5:'河牌'})[g.board.length];
    log(g,g.phase+' · '+g.board.slice(-n).join(' '));
    if(g.special==='rivers'&&g.board.length===5){
      g.deck.pop();g.river2=g.deck.pop();log(g,'第二河牌 · '+g.river2);
    }
    for(const p of g.players){p.last=null;p.bet=0;if(can(p))p.tag=''}
    g.price=0;g.raise=g.sb?g.sb*2:BB;
  }
  function advance(g,i){
    for(;;){
      const remaining=g.players.filter(active),movers=g.players.filter(can);
      if(remaining.length===1)return settle(g);
      if(movers.length===1)g.price=Math.max(...remaining.map(q=>q.bet));
      const j=after(g,i,q=>can(q)&&(q.bet<g.price||(q.last===null&&movers.length>1)));
      if(j!==-1){g.turn=j;return}
      if(g.board.length===5)return settle(g);
      street(g);i=g.dealer;
      if(g.special==='fast'){
        while(g.board.length<5)street(g);
        return settle(g);
      }
    }
  }
  function settle(g){
    const alive=g.players.filter(active);
    const ranking=new Map();
    const second=g.river2&&alive.length>1?new Map():null;
    for(const p of alive){
      p.reveal=alive.length>1;
      const score=p.reveal?best([...p.cards,...g.board]):0;
      p.handName=p.reveal?label(score):'其余玩家弃牌';ranking.set(p,score);
      if(second){
        const other=best([...p.cards,...g.board.slice(0,4),g.river2]);
        second.set(p,other);p.handName+=' / '+label(other);
      }
    }
    // Refunds must not change which players contributed to later tiers.
    const invested=new Map(g.players.map(p=>[p,p.total]));
    const levels=[...new Set([...invested.values()].filter(Boolean))].sort((a,b)=>a-b);
    function divide(winners,amount){
      const pos=p=>(g.players.indexOf(p)-g.dealer-1+g.players.length)%g.players.length;
      winners.sort((a,b)=>pos(a)-pos(b));
      winners.forEach((p,i)=>{p.win+=Math.floor(amount/winners.length)+(i<amount%winners.length?1:0)});
    }
    function award(eligible,amount){
      const runs=second?[[ranking,Math.ceil(amount/2)],[second,Math.floor(amount/2)]]:[[ranking,amount]];
      for(const [scores,part] of runs){
        if(!part)continue;
        const high=Math.max(...eligible.map(p=>scores.get(p)));
        const winners=eligible.filter(p=>scores.get(p)===high);
        divide(winners,part);
        if(second)log(g,(scores===ranking?'第一河':'第二河')+' · '+winners.map(p=>p.name).join('、')+' 分得 '+part);
        for(const p of eligible)if(!p.stack&&!p.win)p.bustedBy=winners[0].id;
      }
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
      p.bet=0;p.stack+=p.win;p.delta=p.win-p.total-(p.ante||0);g.pot+=p.win;
      if(p.win){p.wins++;g.results.push({name:p.name,amount:p.win,kind:p.handName});log(g,p.name+' · 赢得 '+p.win+' 分')}
      if(active(p))p.tag=p.handName;
    }
    if(g.tournament)recordHand(g,alive,ranking);
    const lines=g.results.length>1?['这桌的分，我们包了！','我们分，你们看！','多谢各位，见者有份！']:cheers;
    const choices=lines.filter(s=>s!==g.cheer&&(alive.length===1||s!=='这就没人跟了？'));
    g.cheer=choices[rand(choices.length)];
    g.history.unshift({hand:g.hand,special:g.special,results:g.results,scores:g.players.filter(p=>p.playing).map(p=>({name:p.name,delta:p.delta}))});
    g.history.length=Math.min(30,g.history.length);
    g.turn=-1;g.running=false;g.phase='本手结算';delete g.deck;
    compact(g);
    standings(g);
  }
  function view(g,id){
    const {deck,pool,...v}=g;
    if(g.tournament)v.tournament={...g.tournament,awards:awards(g.tournament),entries:g.tournament.entries.map(({stats,...e})=>e),waiting:g.tournament.waiting.slice()};
    const visible=g.players.filter(p=>!p.departed);
    return {...v,turn:visible.indexOf(g.players[g.turn]),dealer:visible.indexOf(g.players[g.dealer]),
      players:visible.map(p=>({...p,cards:p.cards.map((c,i)=>p.id===id||p.reveal||(p.shown&(1<<i))?c:null)}))};
  }
  return {fresh,seat,start,act,canBuy,rebuy,decline,resetTournament,canFold,foldEarly,options,best,label,view,rand,BUY,SB,BB,LIMIT,TURN_MS,REBUY_MS,log,vacate,
    PROPS,QUIPS,FUN_CD,titles,showCards,canThrow,FIREWORK_STARS,limits,OPEN_HANDS,OPEN_CAP,SHORT_STACK,smallBlind,nextAnte,
    specials,participants,confirmSpecial,trySpecial};
})();
if(typeof module!=='undefined')module.exports=Poker;
