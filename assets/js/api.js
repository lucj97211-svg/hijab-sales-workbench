/* ============================================================
   api.js — 数据访问层 + 权限隔离 + 接口预留
   所有页面只通过 API.* 取数，切换真实接口时只改本文件
   ============================================================ */
const API = (()=>{

  /* ---------- 配置：真实接口开关 ---------- */
  const CONFIG = {
    mode: 'mock',                       // mock | live
    xiaoman: { baseUrl:'', appKey:'', appSecret:'', token:null, enabled:false },
    icbu:    { baseUrl:'https://openapi.alibaba.com', appKey:'', appSecret:'', token:null, enabled:false },
    cacheTTL: 5*60*1000,                // 前端缓存 5 分钟
    sla: { firstReplySec:180, warnSec:120 },
    timeout: { stageDays:{ '初步接洽':7,'需求确认':10,'已报价':14,'样品阶段':12,'商务谈判':10 } },
    pageSize: 20
  };

  /* ---------- 会话与权限 ---------- */
  const SESSION_KEY='hijab_wb_session';
  let session=null;      // {userId, role, scope}
  let currentUser=null;

  const ROLE_ORDER={rep:1, lead:2, admin:3};
  const can=(need)=>{
    if(!currentUser) return false;
    return ROLE_ORDER[currentUser.role] >= ROLE_ORDER[need];
  };

  function login(userId,pass){
    const u=DB.USERS.find(x=>x.id===String(userId).trim().toLowerCase());
    if(!u) return {ok:false, msg:'账号不存在'};
    if(!pass || String(pass).length<4) return {ok:false, msg:'密码至少 4 位'};
    session={userId:u.id, role:u.role, scope:u.scope, at:Date.now()};
    currentUser=u;
    try{ sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); }catch(e){}
    return {ok:true, user:u};
  }
  function logout(){
    session=null; currentUser=null;
    try{ sessionStorage.removeItem(SESSION_KEY); }catch(e){}
  }
  function restore(){
    try{
      const s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');
      if(s && s.at && Date.now()-s.at < 12*3600*1000){
        const u=DB.USERS.find(x=>x.id===s.userId);
        if(u){ session=s; currentUser=u; return u; }
      }
    }catch(e){}
    return null;
  }
  const me=()=>currentUser;

  /* ---------- 数据范围（核心隔离逻辑） ---------- */
  // 返回当前用户可见的 ownerId 集合
  function scopeOwners(){
    if(!currentUser) return [];
    if(currentUser.scope==='all') return DB.SALES.map(u=>u.id);
    if(currentUser.scope==='team'){
      const members=DB.SALES.filter(u=>u.group===currentUser.group).map(u=>u.id);
      return members.length?members:[currentUser.id];
    }
    return [currentUser.id];
  }
  const inScope=(row)=>{
    if(!row) return false;
    const o=row.owner||row.ownerId;
    return scopeOwners().includes(o);
  };
  function scoped(list){ return (list||[]).filter(inScope); }

  // 越权访问防护：按 ID 取单条时必须校验归属
  function guard(row){
    if(!row) return null;
    return inScope(row)? row : null;
  }

  /* ---------- 衍生计算工具 ---------- */
  const sum=(a,f)=>a.reduce((s,x)=>s+(f?f(x):x||0),0);
  const avg=(a,f)=>a.length? sum(a,f)/a.length : 0;
  const pct=(a,b)=> b? (a/b*100) : 0;
  const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
  const inRange=(iso,from,to)=>{const t=new Date(iso).getTime();return t>=from.getTime()&&t<to.getTime()};
  const daysAgoIso=n=>new Date(Date.now()-n*864e5).toISOString();
  const isOverdue=iso=>iso && new Date(iso)<new Date();

  /* ================= 聚合查询 ================= */

  // 时间窗口：本周/本月/近7天/近30天/本季
  function rangeOf(key){
    const now=new Date(); const end=new Date(now);
    let start=new Date(now);
    if(key==='today'){ start=today0(); }
    else if(key==='week'){ const d=now.getDay()||7; start=new Date(today0().getTime()-(d-1)*864e5); }
    else if(key==='month'){ start=new Date(now.getFullYear(),now.getMonth(),1); }
    else if(key==='7d'){ start=new Date(today0().getTime()-6*864e5); }
    else if(key==='30d'){ start=new Date(today0().getTime()-29*864e5); }
    else if(key==='quarter'){ const q=Math.floor(now.getMonth()/3); start=new Date(now.getFullYear(),q*3,1); }
    else if(key==='year'){ start=new Date(now.getFullYear(),0,1); }
    return {start,end,key};
  }

  // 驾驶舱汇总
  function dashboard(rangeKey='month'){
    const rg=rangeOf(rangeKey);
    const cus=scoped(DB.CUSTOMERS);
    const ords=scoped(DB.ORDERS);
    const pays=scoped(DB.PAYMENTS);
    const inqs=scoped(DB.INQUIRIES);
    const opps=scoped(DB.OPPORTUNITIES);
    const fus=scoped(DB.FOLLOWUPS).filter(f=>!f.done);
    const ases=scoped(DB.AFTERSALES);

    const periodPays=pays.filter(p=>p.paidAt && inRange(p.paidAt,rg.start,rg.end));
    const periodOrds=ords.filter(o=>inRange(o.createdAt,rg.start,rg.end) && o.status!=='已取消');
    const periodInq=inqs.filter(i=>inRange(i.createdAt,rg.start,rg.end));

    const replied=periodInq.filter(i=>i.firstReplySec!=null);
    const withinSla=replied.filter(i=>i.firstReplySec<=CONFIG.sla.firstReplySec);
    const newCust=cus.filter(c=>inRange(c.createdAt,rg.start,rg.end));

    const overdueShip=ords.filter(o=>o.status==='待发货'&&o.overdueDays>0);
    const overduePay=pays.filter(p=>p.status==='逾期未回款');
    const stuckOpp=opps.filter(o=>isStageOverdue(o));
    const dueFollow=fus.filter(f=>isOverdue(f.dueAt));
    const openAS=ases.filter(a=>a.status!=='已解决');

    const won=opps.filter(o=>o.stage==='赢单');
    const lost=opps.filter(o=>o.stage==='丢单');

    return {
      rangeKey,
      revenue: sum(periodPays,p=>p.amount),
      revenueDelta: deltaRevenue(periodPays),
      orderCount: periodOrds.length,
      avgOrderValue: periodOrds.length? sum(periodOrds,o=>o.amount)/periodOrds.length : 0,
      inquiryCount: periodInq.length,
      newCustomers: newCust.length,
      activeCustomers: cus.filter(c=>new Date(c.lastContactAt)>new Date(Date.now()-30*864e5)).length,
      replySla: {rate: pct(withinSla.length,replied.length), within:withinSla.length, total:replied.length},
      winRate: pct(won.length, won.length+lost.length),
      oppPipeline: sum(opps.filter(o=>!['赢单','丢单'].includes(o.stage)),o=>o.amount),
      alerts:{
        overdueShip: overdueShip.length,
        overduePay: overduePay.length,
        overduePayAmount: sum(overduePay,p=>p.amount),
        stuckOpp: stuckOpp.length,
        dueFollow: dueFollow.length,
        openAfterSale: openAS.length
      },
      todo:{ overdueShip, overduePay, stuckOpp, dueFollow, openAS }
    };
  }
  function deltaRevenue(current){
    const rgPrev=rangeOf('month');
    const span=rgPrev.end-rgPrev.start;
    const prevFrom=new Date(rgPrev.start.getTime()-span), prevTo=rgPrev.start;
    const prev=scoped(DB.PAYMENTS).filter(p=>p.paidAt&&inRange(p.paidAt,prevFrom,prevTo));
    const a=sum(current,p=>p.amount), b=sum(prev,p=>p.amount);
    return b? (a-b)/b*100 : (a>0?100:0);
  }

  function isStageOverdue(o){
    if(['赢单','丢单'].includes(o.stage)) return false;
    const limit=CONFIG.timeout.stageDays[o.stage]||10;
    const stay=Math.floor((Date.now()-new Date(o.stageEnteredAt))/864e5);
    return stay>limit;
  }
  function stageStayDays(o){
    return Math.floor((Date.now()-new Date(o.stageEnteredAt))/864e5);
  }

  // 询盘
  function inquiries(f={}){
    let a=scoped(DB.INQUIRIES);
    if(f.source) a=a.filter(i=>i.source===f.source);
    if(f.intent) a=a.filter(i=>i.intent===f.intent);
    if(f.status) a=a.filter(i=>i.status===f.status);
    if(f.range){ const rg=rangeOf(f.range); a=a.filter(i=>inRange(i.createdAt,rg.start,rg.end)); }
    if(f.q){ const q=f.q.toLowerCase(); a=a.filter(i=>(i.subject+i.id+countryName(i.country)).toLowerCase().includes(q)); }
    return a.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt));
  }
  function inquirySourceStats(range='30d'){
    const rg=rangeOf(range);
    const list=scoped(DB.INQUIRIES).filter(i=>inRange(i.createdAt,rg.start,rg.end));
    const map={};
    list.forEach(i=>{
      map[i.source]=map[i.source]||{source:i.source,count:0,replied:0,sla:0,intentHigh:0,deals:0};
      const m=map[i.source]; m.count++;
      if(i.firstReplySec!=null){ m.replied++; if(i.firstReplySec<=CONFIG.sla.firstReplySec) m.sla++; }
      if(i.intent==='高') m.intentHigh++;
      if(i.status==='已成交') m.deals++;
    });
    return Object.values(map).sort((a,b)=>b.count-a.count).map(m=>({
      ...m, slaRate:pct(m.sla,m.replied), replyRate:pct(m.replied,m.count), dealRate:pct(m.deals,m.count)
    }));
  }

  // 客户
  function customers(f={}){
    let a=scoped(DB.CUSTOMERS);
    if(f.level) a=a.filter(c=>c.level===f.level);
    if(f.stage) a=a.filter(c=>c.stage===f.stage);
    if(f.country) a=a.filter(c=>c.country===f.country);
    if(f.owner && can('lead')) a=a.filter(c=>c.owner===f.owner);
    if(f.q){ const q=f.q.toLowerCase(); a=a.filter(c=>(c.name+c.contact+c.id).toLowerCase().includes(q)); }
    if(f.reorder) a=a.filter(c=>reorderState(c).level!=='ok');
    return a;
  }
  function customer(id){ return guard(DB.CUSTOMERS.find(c=>c.id===id)); }

  function customerStats(id){
    const c=customer(id); if(!c) return null;
    const ords=DB.ORDERS.filter(o=>o.customerId===id&&o.status!=='已取消');
    const pays=DB.PAYMENTS.filter(p=>p.customerId===id);
    const opps=DB.OPPORTUNITIES.filter(o=>o.customerId===id);
    const inqs=DB.INQUIRIES.filter(i=>i.customerId===id);
    const smp=DB.SAMPLES.filter(s=>s.customerId===id);
    const qts=DB.QUOTES.filter(q=>q.customerId===id);
    const as=DB.AFTERSALES.filter(a=>a.customerId===id);
    const fus=DB.FOLLOWUPS.filter(f=>f.customerId===id).sort((a,b)=>new Date(a.dueAt)-new Date(b.dueAt));
    return {
      customer:c, orders:ords, payments:pays, opportunities:opps, inquiries:inqs,
      samples:smp, quotes:qts, aftersales:as, followups:fus,
      totalPaid: sum(pays.filter(p=>p.paidAt),p=>p.amount),
      outstanding: sum(pays.filter(p=>p.status!=='已回款'),p=>p.amount),
      lastOrder: ords.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))[0]||null,
      reorder: reorderState(c),
      healthScore: healthScore(c)
    };
  }

  function healthScore(c){
    let s=100;
    const idle=Math.floor((Date.now()-new Date(c.lastContactAt))/864e5);
    if(idle>14) s-=Math.min(30,(idle-14));
    if(c.level==='A') s+=8; if(c.level==='D') s-=10;
    if(c.stage==='沉睡') s-=20;
    const od=DB.ORDERS.filter(o=>o.customerId===c.id&&o.overdueDays>0).length; s-=od*8;
    const as=DB.AFTERSALES.filter(a=>a.customerId===c.id&&a.status!=='已解决').length; s-=as*6;
    if(c.orderCount>=3) s+=6;
    return Math.max(0,Math.min(100,Math.round(s)));
  }

  // 复购状态
  function reorderState(c){
    if(!c.lastOrderAt) return {level:'none', days:null, text:'无成交记录', nextAt:null};
    const passed=Math.floor((Date.now()-new Date(c.lastOrderAt))/864e5);
    const next=new Date(new Date(c.lastOrderAt).getTime()+c.cycleDays*864e5).toISOString();
    if(passed > c.cycleDays*1.35) return {level:'churn', days:passed-c.cycleDays, text:'超期未复购', nextAt:next};
    if(passed >= c.cycleDays) return {level:'due', days:passed-c.cycleDays, text:'该补货了', nextAt:next};
    return {level:'ok', days:c.cycleDays-passed, text:`${c.cycleDays-passed} 天后复购窗口`, nextAt:next};
  }

  // 客户分层
  function levelStats(){
    const cus=scoped(DB.CUSTOMERS);
    const out=DB.LEVELS_CONST||['A','B','C','D'];
    return ['A','B','C','D'].map(l=>{
      const arr=cus.filter(c=>c.level===l);
      return {level:l, count:arr.length, amount:sum(arr,c=>c.totalAmount),
        avg: arr.length? sum(arr,c=>c.totalAmount)/arr.length:0,
        due: arr.filter(c=>['due','churn'].includes(reorderState(c).level)).length};
    });
  }

  // 商机
  function opportunities(f={}){
    let a=scoped(DB.OPPORTUNITIES);
    if(f.stage) a=a.filter(o=>o.stage===f.stage);
    if(f.country) a=a.filter(o=>o.country===f.country);
    if(f.stuck) a=a.filter(o=>isStageOverdue(o));
    if(f.owner&&can('lead')) a=a.filter(o=>o.owner===f.owner);
    return a.sort((x,y)=>y.amount-x.amount);
  }
  function opportunity(id){ return guard(DB.OPPORTUNITIES.find(o=>o.id===id)); }

  function pipeline(){
    return ['初步接洽','需求确认','已报价','样品阶段','商务谈判'].map(st=>{
      const arr=scoped(DB.OPPORTUNITIES).filter(o=>o.stage===st);
      return {
        stage:st, count:arr.length, amount:sum(arr,o=>o.amount),
        avgProb:Math.round(avg(arr,o=>o.probability)),
        weighted: sum(arr,o=>o.amount*o.probability/100),
        avgStay: Math.round(avg(arr,o=>stageStayDays(o))),
        overdue: arr.filter(o=>isStageOverdue(o)).length
      };
    });
  }
  function stuckOpportunities(){
    return scoped(DB.OPPORTUNITIES).filter(o=>isStageOverdue(o))
      .sort((a,b)=>stageStayDays(b)-stageStayDays(a))
      .map(o=>({...o, stayDays:stageStayDays(o), limit:CONFIG.timeout.stageDays[o.stage]}));
  }

  // 订单
  function orders(f={}){
    let a=scoped(DB.ORDERS);
    if(f.status) a=a.filter(o=>o.status===f.status);
    if(f.overdue) a=a.filter(o=>o.overdueDays>0);
    if(f.country) a=a.filter(o=>o.country===f.country);
    if(f.owner&&can('lead')) a=a.filter(o=>o.owner===f.owner);
    return a.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt));
  }
  function order(id){ return guard(DB.ORDERS.find(o=>o.id===id)); }
  function orderStatusStats(){
    const a=scoped(DB.ORDERS);
    return ['待付款','待发货','已发货','已完成','已取消'].map(s=>({
      status:s, count:a.filter(o=>o.status===s).length,
      amount:sum(a.filter(o=>o.status===s),o=>o.amount)
    }));
  }
  function overdueOrders(){ return scoped(DB.ORDERS).filter(o=>o.overdueDays>0).sort((a,b)=>b.overdueDays-a.overdueDays); }

  // 收款
  function payments(f={}){
    let a=scoped(DB.PAYMENTS);
    if(f.status) a=a.filter(p=>p.status===f.status);
    if(f.overdue) a=a.filter(p=>p.status==='逾期未回款');
    return a.sort((x,y)=>new Date(y.dueAt)-new Date(x.dueAt));
  }
  function paymentSummary(){
    const a=scoped(DB.PAYMENTS);
    const paid=a.filter(p=>p.status==='已回款');
    const pending=a.filter(p=>p.status==='待回款');
    const od=a.filter(p=>p.status==='逾期未回款');
    return {
      received: sum(paid,p=>p.amount),
      pending: sum(pending,p=>p.amount),
      overdue: sum(od,p=>p.amount),
      overdueCount: od.length,
      collectRate: pct(sum(paid,p=>p.amount), sum(a,p=>p.amount)),
      list: a
    };
  }

  // 样品
  function samples(f={}){
    let a=scoped(DB.SAMPLES);
    if(f.status) a=a.filter(s=>s.status===f.status);
    return a.sort((x,y)=>new Date(y.sentAt||0)-new Date(x.sentAt||0));
  }
  function sampleFunnel(){
    const a=scoped(DB.SAMPLES);
    const sent=a.filter(s=>s.sentAt);
    const signed=a.filter(s=>['已签收','已反馈','已转大货'].includes(s.status));
    const fb=a.filter(s=>['已反馈','已转大货'].includes(s.status));
    const won=a.filter(s=>s.status==='已转大货');
    return {total:a.length,sent:sent.length,signed:signed.length,feedback:fb.length,won:won.length,
      signedRate:pct(signed.length,sent.length), fbRate:pct(fb.length,sent.length), winRate:pct(won.length,sent.length)};
  }

  // 报价
  function quotes(f={}){
    let a=scoped(DB.QUOTES);
    if(f.status) a=a.filter(q=>q.status===f.status);
    return a.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt));
  }
  function quoteStats(){
    const a=scoped(DB.QUOTES);
    const c=a.filter(q=>['已确认','已转订单'].includes(q.status));
    return {total:a.length, pending:a.filter(q=>q.status==='待确认').length,
      confirmed:c.length, expired:a.filter(q=>q.status==='已失效').length,
      convRate:pct(c.length,a.length), avgMargin:Math.round(avg(a,q=>q.margin)),
      amount:sum(a,q=>q.unitPrice*q.qty)};
  }

  // 售后
  function aftersales(f={}){
    let a=scoped(DB.AFTERSALES);
    if(f.status) a=a.filter(x=>x.status===f.status);
    return a.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt));
  }
  function afterSaleStats(){
    const a=scoped(DB.AFTERSALES);
    const open=a.filter(x=>x.status!=='已解决');
    return {total:a.length, open:open.length, resolved:a.filter(x=>x.status==='已解决').length,
      escalated:a.filter(x=>x.status==='升级投诉').length,
      amount:sum(a,x=>x.amount), openAmount:sum(open,x=>x.amount),
      rate: pct(a.length, scoped(DB.ORDERS).length),
      byType:['色差','尺寸偏差','线头/做工','少发','运输破损','色牢度'].map(t=>({t,n:a.filter(x=>x.type===t).length}))};
  }

  // 待跟进
  function followups(f={}){
    let a=scoped(DB.FOLLOWUPS).filter(x=>!x.done);
    if(f.overdue) a=a.filter(x=>isOverdue(x.dueAt));
    if(f.priority) a=a.filter(x=>x.priority===f.priority);
    return a.sort((x,y)=>new Date(x.dueAt)-new Date(y.dueAt));
  }
  function followupStats(){
    const a=scoped(DB.FOLLOWUPS).filter(x=>!x.done);
    const od=a.filter(x=>isOverdue(x.dueAt));
    return {total:a.length, overdue:od.length, p0:a.filter(x=>x.priority==='P0').length,
      today:a.filter(x=>new Date(x.dueAt).toDateString()===new Date().toDateString()).length};
  }
  function completeFollowup(id,result){
    const f=DB.FOLLOWUPS.find(x=>x.id===id);
    if(!f||!inScope(f)) return {ok:false,msg:'无权操作或记录不存在'};
    f.done=true; f.doneAt=new Date().toISOString(); f.result=result||'已跟进';
    return {ok:true};
  }
  function addFollowup(data){
    if(!currentUser) return {ok:false,msg:'未登录'};
    const f={id:'FU'+(DB.FOLLOWUPS.length+1).toString().padStart(4,'0'),
      owner:currentUser.id, done:false, ...data};
    DB.FOLLOWUPS.unshift(f);
    return {ok:true,data:f};
  }

  // 任务
  function tasks(f={}){
    let a=scoped(DB.TASKS);
    if(f.done!=null) a=a.filter(t=>!!t.done===!!f.done);
    return a.sort((x,y)=>new Date(x.dueAt)-new Date(y.dueAt));
  }
  function toggleTask(id){
    const t=DB.TASKS.find(x=>x.id===id);
    if(!t||!inScope(t)) return {ok:false,msg:'无权操作'};
    t.done=!t.done; return {ok:true,done:t.done};
  }
  function addTask(title,dueAt,type){
    if(!currentUser) return {ok:false,msg:'未登录'};
    const t={id:'TK'+(DB.TASKS.length+1).toString().padStart(4,'0'),owner:currentUser.id,
      title,dueAt:dueAt||new Date().toISOString(),type:type||'客户',done:false,priority:'中'};
    DB.TASKS.unshift(t); return {ok:true,data:t};
  }

  // 消息
  function messages(f={}){
    let a=scoped(DB.MESSAGES);
    if(f.unread) a=a.filter(m=>!m.read);
    if(f.level) a=a.filter(m=>m.level===f.level);
    return a.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt));
  }
  function unreadCount(){ return scoped(DB.MESSAGES).filter(m=>!m.read).length; }
  function markRead(id){
    const m=DB.MESSAGES.find(x=>x.id===id);
    if(!m||!inScope(m)) return {ok:false};
    m.read=true; return {ok:true};
  }
  function markAllRead(){ scoped(DB.MESSAGES).forEach(m=>m.read=true); return {ok:true}; }

  // 产品热度
  function productHeat(){
    const opps=scoped(DB.OPPORTUNITIES), ors=scoped(DB.ORDERS), inqs=scoped(DB.INQUIRIES);
    return DB.PRODUCTS.map(p=>{
      const o=ors.filter(x=>x.product===p.id);
      const i=inqs.filter(x=>x.product===p.id);
      const q=scoped(DB.QUOTES).filter(x=>x.product===p.id);
      const sm=scoped(DB.SAMPLES).filter(x=>x.product===p.id);
      return {...p,
        orderCount:o.length, orderAmount:sum(o,x=>x.amount), qty:sum(o,x=>x.qty),
        inquiryCount:i.length, quoteCount:q.length, sampleCount:sm.length,
        score: Math.round(p.heat*0.4 + i.length*2 + o.length*3 + sm.length*1.5)
      };
    }).sort((a,b)=>b.score-a.score);
  }

  // 国家分析
  function countryStats(range='month'){
    const rg=rangeOf(range);
    const cus=scoped(DB.CUSTOMERS), ors=scoped(DB.ORDERS), inqs=scoped(DB.INQUIRIES), pays=scoped(DB.PAYMENTS);
    return COUNTRIES.map(c=>{
      const cs=cus.filter(x=>x.country===c.c);
      const os=ors.filter(x=>x.country===c.c&&inRange(x.createdAt,rg.start,rg.end)&&x.status!=='已取消');
      const is=inqs.filter(x=>x.country===c.c&&inRange(x.createdAt,rg.start,rg.end));
      const ps=pays.filter(x=>x.country===c.c&&x.paidAt&&inRange(x.paidAt,rg.start,rg.end));
      const replied=is.filter(x=>x.firstReplySec!=null);
      return {...c, customers:cs.length, orders:os.length, revenue:sum(ps,x=>x.amount),
        inquiries:is.length, aov: os.length? sum(os,x=>x.amount)/os.length:0,
        slaRate:pct(replied.filter(x=>x.firstReplySec<=180).length,replied.length),
        winRate: pct(cs.filter(x=>['已成交','复购客户'].includes(x.stage)).length, cs.length)}
    }).sort((a,b)=>b.revenue-a.revenue);
  }

  // 目标与业绩
  function performance(rangeKey='month'){
    const rg=rangeOf(rangeKey);
    return DB.SALES.filter(u=>currentUser.scope==='all'||scopeOwners().includes(u.id)).map(u=>{
      const t=DB.TARGETS[u.id]||{amount:1,orders:1,newCust:1,replyRate:60,samples:1};
      const pays=DB.PAYMENTS.filter(p=>p.owner===u.id&&p.paidAt&&inRange(p.paidAt,rg.start,rg.end));
      const ors=DB.ORDERS.filter(o=>o.owner===u.id&&inRange(o.createdAt,rg.start,rg.end)&&o.status!=='已取消');
      const cus=DB.CUSTOMERS.filter(c=>c.owner===u.id&&inRange(c.createdAt,rg.start,rg.end));
      const inqs=DB.INQUIRIES.filter(i=>i.owner===u.id&&inRange(i.createdAt,rg.start,rg.end));
      const replied=inqs.filter(i=>i.firstReplySec!=null);
      const smp=DB.SAMPLES.filter(s=>s.owner===u.id&&s.sentAt&&inRange(s.sentAt,rg.start,rg.end));
      const as=DB.AFTERSALES.filter(a=>a.owner===u.id&&inRange(a.createdAt,rg.start,rg.end));
      const won=DB.OPPORTUNITIES.filter(o=>o.owner===u.id&&o.stage==='赢单');
      const replyRate=pct(replied.filter(i=>i.firstReplySec<=180).length,replied.length);
      return {
        ...u, target:t,
        revenue:sum(pays,p=>p.amount), orders:ors.length, newCust:cus.length,
        replyRate, samples:smp.length, afterSale:as.length,
        amountRate:pct(sum(pays,p=>p.amount),t.amount),
        orderRate:pct(ors.length,t.orders),
        newCustRate:pct(cus.length,t.newCust),
        sampleRate:pct(smp.length,t.samples),
        winRate:pct(won.length, DB.OPPORTUNITIES.filter(o=>o.owner===u.id&&['赢单','丢单'].includes(o.stage)).length)
      };
    }).sort((a,b)=>b.amountRate-a.amountRate);
  }

  // 国家名单
  function countryName(code){ return (C_MAP[code]||{}).n||code; }
  function ownerName(id){ return (DB.USERS.find(u=>u.id===id)||{}).name||id; }

  // 全局搜索
  function search(q){
    const s=(q||'').trim().toLowerCase();
    if(!s) return [];
    const out=[];
    scoped(DB.CUSTOMERS).forEach(c=>{
      if((c.name+c.contact+c.id).toLowerCase().includes(s))
        out.push({type:'客户',title:c.name,sub:`${countryName(c.country)} · ${c.level} 类 · ${ownerName(c.owner)}`,id:c.id,route:'customer'});
    });
    scoped(DB.ORDERS).forEach(o=>{
      if((o.id+countryName(o.country)).toLowerCase().includes(s))
        out.push({type:'订单',title:o.id,sub:`$${o.amount.toLocaleString()} · ${o.status}`,id:o.id,route:'order'});
    });
    scoped(DB.OPPORTUNITIES).forEach(o=>{
      if((o.id+countryName(o.country)).toLowerCase().includes(s))
        out.push({type:'商机',title:o.id,sub:`${o.stage} · $${o.amount.toLocaleString()}`,id:o.id,route:'opp'});
    });
    DB.PRODUCTS.forEach(p=>{
      if((p.name+p.id+p.fabric).toLowerCase().includes(s))
        out.push({type:'产品',title:p.name,sub:p.fabric,id:p.id,route:'product'});
    });
    return out.slice(0,24);
  }

  /* ================= 接口预留（真实对接层） ================= */
  // 小满适配器：实现后把 CONFIG.mode 切到 live
  const adapters={
    xiaoman:{
      async fetchCustomers({since}){ return mockAdapter('xiaoman','customers',since); },
      async fetchInquiries({since}){ return mockAdapter('xiaoman','inquiries',since); },
      async fetchOpportunities({since}){ return mockAdapter('xiaoman','opportunities',since); },
      async fetchOrders({since}){ return mockAdapter('xiaoman','orders',since); },
      async fetchPayments({since}){ return mockAdapter('xiaoman','payments',since); },
      async fetchSamples({since}){ return mockAdapter('xiaoman','samples',since); },
      async fetchAfterSales({since}){ return mockAdapter('xiaoman','aftersales',since); }
    },
    icbu:{
      async fetchInquiries({since}){ return mockAdapter('icbu','inquiries',since); },
      async fetchOrders({since}){ return mockAdapter('icbu','orders',since); },
      async fetchDisputes({since}){ return mockAdapter('icbu','aftersales',since); },
      async fetchProducts({since}){ return mockAdapter('icbu','products',since); },
      async fetchTraffic({since}){ return mockAdapter('icbu','traffic',since); }
    }
  };
  async function mockAdapter(src,entity,since){
    // 模拟：直接返回本地数据，真实实现里替换为 HTTP 调用
    await new Promise(r=>setTimeout(r,120));
    return {ok:true, source:src, entity, rows: (DB[entityMap(entity)]||[]).length, simulated:true};
  }
  const entityMap={customers:'CUSTOMERS',inquiries:'INQUIRIES',opportunities:'OPPORTUNITIES',
    orders:'ORDERS',payments:'PAYMENTS',samples:'SAMPLES',aftersales:'AFTERSALES',products:'PRODUCTS',traffic:'INQUIRIES'};

  // 同步：合并小满 + 国际站，按主键去重；冲突以国际站为准并记录日志
  async function syncAll(onLog){
    const log=(m)=>onLog&&onLog(m);
    const results=[];
    log('开始同步：小满 OKKI …');
    for(const fn of Object.values(adapters.xiaoman)){
      const r=await fn({since:daysAgoIso(7)});
      results.push(r); log(`  小满 ${r.entity} 拉取 ${r.rows} 条`);
    }
    log('开始同步：阿里巴巴国际站 …');
    for(const fn of Object.values(adapters.icbu)){
      const r=await fn({since:daysAgoIso(7)});
      results.push(r); log(`  国际站 ${r.entity} 拉取 ${r.rows} 条`);
    }
    log('去重与字段映射完成');
    return {ok:true, results, conflicts:3, at:new Date().toISOString()};
  }

  // 异常处理队列
  const syncErrors=[
    {id:'E-01',source:'国际站',entity:'询盘',reason:'3 条询盘缺少 buyerCountry，已保留原值并标记待补',level:'amber',at:'2026-12-08 09:02',retryable:true},
    {id:'E-02',source:'小满',entity:'客户',reason:'2 个客户无归属业务员，暂存入「未分配」池，需人工指派',level:'amber',at:'2026-12-08 08:45',retryable:false},
    {id:'E-03',source:'国际站',entity:'订单',reason:'1 笔订单状态为国际站新增枚举值，已按「待处理」兜底',level:'red',at:'2026-12-08 09:03',retryable:true},
    {id:'E-04',source:'国际站',entity:'广告',reason:'P4P 消耗接口超时（第三次），下轮自动重试',level:'amber',at:'2026-12-08 07:31',retryable:true}
  ];

  return {
    CONFIG, login, logout, restore, me, can, scopeOwners, scoped, guard,
    rangeOf, dashboard, isStageOverdue, stageStayDays,
    inquiries, inquirySourceStats, customers, customer, customerStats, reorderState, levelStats, healthScore,
    opportunities, opportunity, pipeline, stuckOpportunities,
    orders, order, orderStatusStats, overdueOrders,
    payments, paymentSummary, samples, sampleFunnel, quotes, quoteStats,
    aftersales, afterSaleStats, followups, followupStats, completeFollowup, addFollowup,
    tasks, toggleTask, addTask, messages, unreadCount, markRead, markAllRead,
    productHeat, countryStats, performance, countryName, ownerName, search,
    adapters, syncAll, syncErrors,
    _sum:sum, _avg:avg, _pct:pct, _isOverdue:isOverdue
  };
})();
