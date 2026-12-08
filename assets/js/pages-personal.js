/* ============================================================
   pages-personal.js — 个人工作台页面
   cockpit / inquiry / customer / opp / order / sample / aftersale / target
   ============================================================ */

/* ---------------- 1. 今日业务驾驶舱 ---------------- */
PAGES.cockpit=()=>{
  const d=API.dashboard('month');
  const u=API.me();
  const fu=API.followupStats();
  const perf=API.performance('month').find(p=>p.id===u.id)||API.performance('month')[0];
  const opps=API.stuckOpportunities().slice(0,4);
  const fus=API.followups().slice(0,5);
  const msgs=API.messages({unread:true}).slice(0,3);
  const nextFest=DB.FESTIVALS.map(f=>({...f,dd:Math.round((new Date(f.d)-new Date())/864e5)})).filter(f=>f.dd>0).sort((a,b)=>a.dd-b.dd)[0];

  const todoChips=[
    d.alerts.overdueShip?`<span class="tag t-red">P0 待发货 ${d.alerts.overdueShip}</span>`:'',
    d.alerts.overduePay?`<span class="tag t-amber">待催款 ${d.alerts.overduePay}</span>`:'',
    d.alerts.stuckOpp?`<span class="tag t-violet">商机超时 ${d.alerts.stuckOpp}</span>`:'',
    d.alerts.dueFollow?`<span class="tag t-blue">待跟进 ${d.alerts.dueFollow}</span>`:'',
    d.alerts.openAfterSale?`<span class="tag t-red">售后 ${d.alerts.openAfterSale}</span>`:''
  ].filter(Boolean).join('');

  const header=C.head('今日业务驾驶舱',
    `${u.name} · ${u.title} · ${new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})}`,
    `<button class="btn sm" data-act="goSync">⟳ 同步数据</button>
     <button class="btn primary sm" data-act="newFollow">+ 记录跟进</button>`);

  const alertBar = todoChips? `<div class="card pad mb" style="background:#fffbeb;border-color:#fde68a">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <b style="color:#92400e;font-size:13px">⚠ 今日必办</b>${todoChips}
      <span class="mut" style="margin-left:auto">点击模块查看明细</span>
    </div></div>`:'';

  const kpis=`<div class="grid g4 mb">
    ${C.kpi({label:'本月回款',value:F.moneyK(d.revenue),tone:'brand',sub:`${d.orderCount} 笔订单 · 客单 $${Math.round(d.avgOrderValue).toLocaleString()}`,delta:d.revenueDelta,foot:'已剔除取消与退款'})}
    ${C.kpi({label:'询盘数',value:d.inquiryCount,unit:'条',sub:`首响达标 ${F.pct(d.replySla.rate)}`,tone:d.replySla.rate<60?'amber':null,foot:`SLA ≤180 秒 · 达标 ${d.replySla.within}/${d.replySla.total}`})}
    ${C.kpi({label:'商机在途金额',value:F.moneyK(d.oppPipeline),sub:`赢单率 ${F.pct(d.winRate)}`,foot:`超时商机 ${d.alerts.stuckOpp} 个`})}
    ${C.kpi({label:'待跟进客户',value:fu.total,unit:'个',sub:`逾期 ${fu.overdue} · P0 ${fu.p0}`,tone:fu.overdue?'red':null,foot:'按计划回访自动生成'})}
  </div>`;

  const festCard = nextFest? `<div class="note brand mb" style="justify-content:space-between;align-items:center">
      <div><b>🌙 ${nextFest.n}</b> · 预计 ${nextFest.d} · 距大货截单 <b>${nextFest.dd-60} 天</b></div>
      <a class="btn sm" href="#calendar">查看备货倒推 →</a>
    </div>`:'';

  const targetCard=perf?`<section class="card mb"><div class="card-h"><h3>个人目标进度</h3><span class="sub">本月</span>
    <div class="right"><a class="link" href="#target">明细 →</a></div></div>
    <div class="card-b">
      ${C.rankRow('回款目标',perf.amountRate,100,{sub:`$${Math.round(perf.revenue).toLocaleString()} / $${perf.target.amount.toLocaleString()}`,right:F.pct(perf.amountRate)})}
      ${C.rankRow('订单数',perf.orderRate,100,{sub:`${perf.orders} / ${perf.target.orders} 笔`,color:'#2563eb',right:F.pct(perf.orderRate)})}
      ${C.rankRow('新客数',perf.newCustRate,100,{sub:`${perf.newCust} / ${perf.target.newCust} 个`,color:'#7c3aed',right:F.pct(perf.newCustRate)})}
      ${C.rankRow('极速回复率',perf.replyRate,100,{sub:`目标 ≥${perf.target.replyRate}%`,color:perf.replyRate>=60?'#15803d':'#d97706',right:F.pct(perf.replyRate)})}
    </div></section>`:'';

  const stuckCard=C.card('成交卡点 · 商机超时',
    opps.length? `<div class="lst">${opps.map(o=>{
      const cus=API.customer(o.customerId);
      return `<div class="item">
        <span class="ic" style="background:#f5f3ff;color:#6d28d9">◈</span>
        <div class="bd">
          <div class="hd">${esc(cus?.name||'—')} ${C.tag(o.stage,'violet')}</div>
          <div class="tx">停留 ${o.stayDays} 天（阈值 ${o.limit} 天）· ${esc(o.stuckReason||'需推进')}</div>
        </div>
        <div class="rt"><b>$${Math.round(o.amount).toLocaleString()}</b><div class="mut">${o.probability}% 概率</div></div>
      </div>`}).join('')}</div>`
    :C.empty('没有超时商机'),
    {right:`<a class="link" href="#opp?stuck=1">全部 →</a>`});

  const followCard=C.card('今日待跟进',
    fus.length? `<div class="lst">${fus.map(f=>{
      const cus=API.customer(f.customerId);
      const od=API._isOverdue(f.dueAt);
      return `<div class="item">
        <span class="ic" style="background:${od?'#fef2f2':'#eff6ff'};color:${od?'#b91c1c':'#1d4ed8'}">${od?'!':'✓'}</span>
        <div class="bd">
          <div class="hd">${esc(cus?.name||'—')} ${C.tag(f.priority,f.priority==='P0'?'red':f.priority==='P1'?'amber':'gray')}</div>
          <div class="tx">${esc(f.type)} · ${esc(f.note)}</div>
        </div>
        <div class="rt"><span class="${od?'dn':'mut'}" style="font-size:12px">${F.left(f.dueAt)}</span></div>
      </div>`}).join('')}</div>`
    :C.empty('今日无待跟进'),
    {right:`<a class="link" href="#customer">全部 →</a>`});

  const msgCard=C.card('未读提醒',
    msgs.length? `<div class="lst">${msgs.map(m=>`
      <div class="item">
        <span class="ic" style="background:${m.level==='red'?'#fef2f2':m.level==='amber'?'#fffbeb':'#eff6ff'};
          color:${m.level==='red'?'#b91c1c':m.level==='amber'?'#b45309':'#1d4ed8'}">●</span>
        <div class="bd"><div class="hd">${esc(m.title)}</div><div class="tx">${esc(m.body)}</div></div>
        <div class="rt mut" style="font-size:11.5px">${F.ago(m.createdAt)}</div>
      </div>`).join('')}</div>`
    :C.empty('没有未读消息'),
    {right:`<a class="link" href="#msg">消息中心 →</a>`});

  const funnel=API.pipeline();
  const pipelineCard=C.card('商机漏斗',
    `<div style="display:grid;grid-template-columns:repeat(${funnel.length},1fr);gap:6px;margin-bottom:12px">
      ${funnel.map(s=>`<div style="text-align:center;padding:8px 4px;border:1px solid var(--line);border-radius:8px;background:${s.overdue?'#fef2f2':'#fff'}">
        <div style="font-size:10.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s.stage}</div>
        <div style="font-weight:800;font-size:17px">${s.count}</div>
        <div style="font-size:10.5px;color:#94a3b8">${F.moneyK(s.amount)}</div>
      </div>`).join('')}
    </div>
    <div class="mut">加权在途 ${F.moneyK(funnel.reduce((s,x)=>s+x.weighted,0))} · 平均停留 ${Math.round(funnel.reduce((s,x)=>s+x.avgStay,0)/funnel.length)} 天</div>`,
    {right:'<a class="link" href="#opp">明细 →</a>'});

  return header+alertBar+festCard+kpis+
    `<div class="grid g-2-1 mb">${stuckCard}${followCard}</div>`+
    `<div class="grid g-2-1 mb">${pipelineCard}<div>${msgCard}</div></div>`+
    `<div class="grid g2">${targetCard}
      ${C.card('近 7 日回款趋势',
        C.lineSVG(last7Revenue(),{h:96})+
        `<div style="display:flex;justify-content:space-between;margin-top:6px" class="mut">
          ${last7Labels().map(l=>`<span style="font-size:11px">${l}</span>`).join('')}
        </div>`,
        {right:'<span class="chip">已回款</span>'})}</div>`;
};
function last7Revenue(){
  const out=[];
  for(let i=6;i>=0;i--){
    const from=new Date(); from.setHours(0,0,0,0); from.setDate(from.getDate()-i);
    const to=new Date(from.getTime()+864e5);
    out.push(API._sum(API.scoped(DB.PAYMENTS).filter(p=>p.paidAt&&new Date(p.paidAt)>=from&&new Date(p.paidAt)<to),p=>p.amount));
  }
  return out;
}
function last7Labels(){
  return Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));return (d.getMonth()+1)+'/'+d.getDate()});
}

/* ---------------- 2. 询盘中心 ---------------- */
PAGES.inquiry=()=>{
  const f=STATE.filter.inquiry||{};
  const list=API.inquiries(f);
  const src=API.inquirySourceStats('30d');
  const unreplied=list.filter(i=>i.status==='未回复');
  const breach=list.filter(i=>i.slaBreach).length;

  const head=C.head('询盘中心','全渠道询盘统一收口 · 首响 SLA ≤180 秒',
    `<button class="btn sm" data-act="goSync">⟳ 拉取最新</button>`);

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'询盘总数',value:list.length,unit:'条',sub:'当前筛选范围'})}
    ${C.kpi({label:'未回复',value:unreplied.length,unit:'条',tone:unreplied.length?'red':null,sub:'需优先处理'})}
    ${C.kpi({label:'SLA 超时',value:breach,unit:'条',tone:breach?'amber':null,sub:'首响 >180 秒'})}
    ${C.kpi({label:'平均首响',value:F.dur(Math.round(API._avg(list.filter(i=>i.firstReplySec!=null),i=>i.firstReplySec))),sub:'同行优秀 <150 秒'})}
  </div>`;

  const srcCard=C.card('询盘来源与转化',
    C.table([
      {t:'来源',f:r=>`<b>${esc(r.source)}</b>`},
      {t:'询盘数',align:'right',f:r=>r.count},
      {t:'占比',align:'right',f:r=>`<div style="display:flex;align-items:center;gap:6px;justify-content:flex-end">
        <span style="width:44px">${F.pct(API._pct(r.count,list.length||1),0)}</span></div>`},
      {t:'SLA 达标',align:'right',f:r=>`<span class="${r.slaRate>=80?'up':r.slaRate>=60?'flat':'dn'}">${F.pct(r.slaRate,0)}</span>`},
      {t:'高意向',align:'right',f:r=>r.intentHigh},
      {t:'成交',align:'right',f:r=>r.deals}
    ],src,{empty:'暂无来源数据'}));

  const filters=`<div class="toolbar">
    <label>来源</label>${C.pills(['TM 咨询','询盘 (Inquiry)','RFQ 报价','站内信','WhatsApp','邮件','社媒私信'],f.source,'fInquiry',{all:'全部'})}
    <label style="margin-left:8px">意向</label>${C.pills(['高','中','低'],f.intent,'fIntent',{all:'全部'})}
  </div>`;

  const listCard=C.card('询盘列表',C.table([
    {t:'询盘号',f:r=>`<span class="mut" style="font-family:monospace;font-size:11.5px">${r.id}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return c?`<div style="display:flex;gap:7px;align-items:center">${C.avatar(c.name,24)}
      <div><div style="font-weight:650">${esc(c.name)}</div><div class="mut" style="font-size:11px">${API.countryName(r.country)}</div></div></div>`:'—'}},
    {t:'主题',f:r=>`<div style="max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.subject)}</div>
      <div class="mut" style="font-size:11px">${esc(r.source)} · ${F.num(r.qty)} pcs</div>`},
    {t:'首响',align:'right',f:r=>r.firstReplySec==null
      ? `<span class="tag t-red">未回复</span>`
      : `<span class="${r.firstReplySec<=180?'up':'dn'}">${F.dur(r.firstReplySec)}</span>`},
    {t:'意向',align:'right',f:r=>C.tag(r.intent,r.intent==='高'?'green':r.intent==='中'?'blue':'gray')},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'时间',align:'right',f:r=>`<span class="mut">${F.ago(r.createdAt)}</span>`},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="inquiryDetail" data-id="${r.id}">处理</button>`}
  ],list,{empty:'没有符合条件的询盘'}),{right:`<span class="chip">${list.length} 条</span>`});

  return head+kpi+filters+`<div class="grid g-2-1 mb">${listCard}${srcCard}</div>`;
};

/* ---------------- 3. 客户与跟进 ---------------- */
PAGES.customer=()=>{
  const f=STATE.filter.customer||{};
  const list=API.customers(f);
  const lv=API.levelStats();
  const fuList=API.followups();
  const reorder=API.customers({reorder:true});

  const head=C.head('客户与跟进','客户分层 · 跟进进度 · 复购提醒',
    `<button class="btn sm" data-act="newCustomer">+ 新建客户</button>
     <button class="btn primary sm" data-act="newFollow">+ 记录跟进</button>`);

  const kpi=`<div class="grid g4 mb">
    ${lv.map(l=>C.kpi({label:`${l.level} 类客户`,value:l.count,unit:'个',
      sub:`累计 ${F.moneyK(l.amount)} · 均 $${Math.round(l.avg).toLocaleString()}`,
      tone:l.level==='A'?'brand':null,foot:`待复购 ${l.due} 个`})).join('')}
  </div>`;

  const tierCard=C.card('客户分层与跟进健康度',
    C.table([
      {t:'等级',f:r=>C.tag(r.level+' 类',LEVEL_TONE[r.level])},
      {t:'客户数',align:'right',f:r=>r.count},
      {t:'累计成交',align:'right',f:r=>F.moneyK(r.amount)},
      {t:'客单均值',align:'right',f:r=>F.money(r.avg)},
      {t:'占比',f:r=>C.bar(API._pct(r.amount,API._sum(lv,x=>x.amount)))},
      {t:'待复购',align:'right',f:r=>r.due?`<span class="tag t-amber">${r.due}</span>`:'—'}
    ],lv),{right:'<span class="chip">分层按累计成交 + 复购频次</span>'});

  const reorderCard=C.card('复购提醒',
    reorder.length? `<div class="lst">${reorder.slice(0,6).map(c=>{
      const r=API.reorderState(c);
      return `<div class="item">
        <span class="ic" style="background:${r.level==='churn'?'#fef2f2':'#fffbeb'};color:${r.level==='churn'?'#b91c1c':'#b45309'}">↻</span>
        <div class="bd"><div class="hd">${esc(c.name)} ${C.tag(c.level+' 类',LEVEL_TONE[c.level])}</div>
          <div class="tx">${r.text} · 上次下单 ${F.ago(c.lastOrderAt)} · 周期 ${c.cycleDays} 天</div></div>
        <div class="rt"><button class="btn sm" data-act="customerDetail" data-id="${c.id}">跟进</button></div>
      </div>`}).join('')}</div>`
    :C.empty('暂无需要复购提醒的客户'),
    {right:`<a class="link" href="#customer?reorder=1">全部 →</a>`});

  const filters=`<div class="toolbar">
    <label>等级</label>${C.pills(['A','B','C','D'],f.level,'fLevel',{all:'全部'})}
    <label style="margin-left:8px">阶段</label>${C.pills(['初步接洽','需求确认','已报价','样品阶段','商务谈判','已成交','复购客户','沉睡'],f.stage,'fStage',{all:'全部'})}
  </div>`;

  const listCard=C.card('客户列表',C.table([
    {t:'客户',f:r=>`<div style="display:flex;gap:8px;align-items:center">${C.avatar(r.name,28)}
      <div><div style="font-weight:650">${esc(r.name)}</div>
      <div class="mut" style="font-size:11px">${esc(r.contact)} · ${API.countryName(r.country)}</div></div></div>`},
    {t:'等级',f:r=>C.tag(r.level+' 类',LEVEL_TONE[r.level])},
    {t:'阶段',f:r=>C.tag(r.stage,STAGE_TONE[r.stage]||'gray')},
    {t:'健康度',f:r=>{const s=API.healthScore(r);return `<div style="display:flex;align-items:center;gap:6px">
      <span style="width:56px">${C.bar(s,s>=75?'green':s>=50?'amber':'red')}</span>
      <b class="${s>=75?'up':s>=50?'flat':'dn'}">${s}</b></div>`}},
    {t:'累计成交',align:'right',f:r=>`<b>${F.moneyK(r.totalAmount)}</b><div class="mut" style="font-size:11px">${r.orderCount} 单</div>`},
    {t:'最近联系',align:'right',f:r=>`<span class="mut">${F.ago(r.lastContactAt)}</span>`},
    {t:'复购',f:r=>{const x=API.reorderState(r);return C.tag(x.text,x.level==='churn'?'red':x.level==='due'?'amber':x.level==='none'?'gray':'green')}},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="customerDetail" data-id="${r.id}">详情</button>`}
  ],list,{empty:'没有符合条件的客户'}),{right:`<span class="chip">${list.length} 个客户</span>`});

  return head+kpi+filters+`<div class="grid g-2-1 mb">${listCard}${tierCard}</div>`+
    `<div class="grid g2">${reorderCard}${C.card('待跟进提醒',
      fuList.length?`<div class="lst">${fuList.slice(0,6).map(x=>{
        const c=API.customer(x.customerId);const od=API._isOverdue(x.dueAt);
        return `<div class="item"><span class="ic" style="background:${od?'#fef2f2':'#eff6ff'};color:${od?'#b91c1c':'#1d4ed8'}">${od?'!':'✓'}</span>
        <div class="bd"><div class="hd">${esc(c?.name||'—')} ${C.tag(x.priority,x.priority==='P0'?'red':x.priority==='P1'?'amber':'gray')}</div>
        <div class="tx">${esc(x.type)} · ${esc(x.note)}</div></div>
        <div class="rt"><span class="${od?'dn':'mut'}" style="font-size:11.5px">${F.left(x.dueAt)}</span>
        <div><button class="btn sm" data-act="doneFollow" data-id="${x.id}">完成</button></div></div></div>`;
      }).join('')}</div>`:C.empty('没有待跟进'),
      {right:`<a class="link" href="#task">全部 →</a>`})}</div>`;
};

/* ---------------- 4. 商机漏斗 ---------------- */
PAGES.opp=()=>{
  const f=STATE.filter.opp||{};
  const list=API.opportunities(f);
  const pipe=API.pipeline();
  const stuck=API.stuckOpportunities();
  const won=API.opportunities().filter(o=>o.stage==='赢单');

  const head=C.head('商机漏斗','阶段转化 · 超时预警 · 卡点归因');

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'在途商机',value:list.filter(o=>!['赢单','丢单'].includes(o.stage)).length,unit:'个',
      sub:`金额 ${F.moneyK(API._sum(list,o=>o.amount))}`,tone:'brand'})}
    ${C.kpi({label:'超时商机',value:stuck.length,unit:'个',tone:stuck.length?'red':null,sub:'超阶段停留阈值'})}
    ${C.kpi({label:'赢单率',value:F.pct(API.dashboard('month').winRate),sub:`赢单 ${won.length} 个`})}
    ${C.kpi({label:'平均停留',value:Math.round(API._avg(pipe,p=>p.avgStay)),unit:'天',sub:'各阶段均值'})}
  </div>`;

  const stageFlow=`<section class="card mb"><div class="card-h"><h3>阶段流量与转化</h3>
    <span class="sub">超时按阶段阈值：接洽 7 / 需求 10 / 报价 14 / 样品 12 / 谈判 10 天</span></div>
    <div class="card-b">
      <div style="display:grid;grid-template-columns:repeat(${pipe.length},1fr);gap:8px">
        ${pipe.map((s,i)=>{
          const conv=i<pipe.length-1? API._pct(pipe[i+1].count||0,s.count||1):0;
          return `<div style="border:1px solid ${s.overdue?'#fecaca':'var(--line)'};border-radius:10px;padding:11px;background:${s.overdue?'#fef2f2':'#fff'}">
            <div style="font-size:11.5px;color:var(--mut)">${s.stage}</div>
            <div style="font-size:21px;font-weight:800;letter-spacing:-.5px">${s.count}</div>
            <div style="font-size:11.5px;color:#64748b">${F.moneyK(s.amount)} · 加权 ${F.moneyK(s.weighted)}</div>
            <div style="margin-top:7px">${C.bar(API._pct(s.count,pipe[0].count||1),s.overdue?'red':'green')}</div>
            <div class="mut" style="margin-top:6px;font-size:11px">
              ${i<pipe.length-1?`→ 下阶段转化 ${F.pct(conv,0)}`:''}
              ${s.overdue?`<span class="dn">· 超时 ${s.overdue}</span>`:''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div></section>`;

  const stuckCard=C.card('成交卡点分析',
    stuck.length? `<div class="lst">${stuck.slice(0,8).map(o=>{
      const c=API.customer(o.customerId);
      return `<div class="item">
        <span class="ic" style="background:#fef2f2;color:#b91c1c">!</span>
        <div class="bd"><div class="hd">${esc(c?.name||'—')} ${C.tag(o.stage,'violet')} ${C.tag(`停留 ${o.stayDays} 天`,'red')}</div>
          <div class="tx">卡点：${esc(o.stuckReason||'未填卡点原因')}</div>
          <div class="tx" style="color:#1d4ed8">建议：${esc(suggestForStuck(o))}</div></div>
        <div class="rt"><b>$${Math.round(o.amount).toLocaleString()}</b>
          <div><button class="btn sm" data-act="oppDetail" data-id="${o.id}">处理</button></div></div>
      </div>`}).join('')}</div>`
    :C.empty('没有超时商机'),
    {right:`<span class="chip">共 ${stuck.length} 个</span>`});

  const filters=`<div class="toolbar">
    <label>阶段</label>${C.pills(['初步接洽','需求确认','已报价','样品阶段','商务谈判'],f.stage,'fOppStage',{all:'全部'})}
    ${f.stuck?`<span class="tag t-red">仅看超时</span>`:''}
  </div>`;

  const listCard=C.card('商机列表',C.table([
    {t:'商机号',f:r=>`<span style="font-family:monospace;font-size:11.5px" class="mut">${r.id}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return c?`<div style="font-weight:650">${esc(c.name)}</div>
      <div class="mut" style="font-size:11px">${API.countryName(r.country)}</div>`:'—'}},
    {t:'阶段',f:r=>C.tag(r.stage,STAGE_TONE[r.stage]||'gray')},
    {t:'金额',align:'right',f:r=>`<b>$${Math.round(r.amount).toLocaleString()}</b>`},
    {t:'概率',align:'right',f:r=>r.probability+'%'},
    {t:'停留',align:'right',f:r=>{const d=API.stageStayDays(r);const od=API.isStageOverdue(r);
      return `<span class="${od?'dn':'mut'}">${d} 天</span>`}},
    {t:'预计成交',align:'right',f:r=>`<span class="mut">${F.date(r.expectedClose)}</span>`},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="oppDetail" data-id="${r.id}">详情</button>`}
  ],list,{empty:'没有符合条件的商机'}),{right:`<span class="chip">${list.length} 个</span>`});

  return head+kpi+stageFlow+filters+`<div class="grid g-2-1 mb">${listCard}${stuckCard}</div>`;
};
function suggestForStuck(o){
  const map={
    '已报价':'48 小时内二次触达：强调 MOQ 与交期优势，附同国成交案例',
    '样品阶段':'主动问样品反馈，提供替代色号，推动小批量试单',
    '商务谈判':'锁定决策人，给出阶梯价或付款条件让步换取订单确认',
    '需求确认':'用结构化问卷快速确认数量/颜色/交期，缩短确认周期',
    '初步接洽':'发送色卡 + 目录，约定下次沟通时间'
  };
  return map[o.stage]||'今日内二次触达并记录下一步';
}

/* ---------------- 5. 订单与收款 ---------------- */
PAGES.order=()=>{
  const f=STATE.filter.order||{};
  const list=API.orders(f);
  const st=API.orderStatusStats();
  const ps=API.paymentSummary();
  const od=API.overdueOrders();

  const head=C.head('订单与收款','订单状态 · 逾期提醒 · 回款跟踪',
    `<button class="btn sm" data-act="goSync">⟳ 同步订单</button>`);

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'已回款',value:F.moneyK(ps.received),tone:'brand',sub:`回款率 ${F.pct(ps.collectRate)}`,foot:'口径：国际站信保回款'})}
    ${C.kpi({label:'待回款',value:F.moneyK(ps.pending),sub:'未到期应收'})}
    ${C.kpi({label:'逾期未回款',value:F.moneyK(ps.overdue),tone:'red',sub:`${ps.overdueCount} 笔逾期`})}
    ${C.kpi({label:'交期逾期',value:od.length,unit:'单',tone:od.length?'amber':null,sub:'待发货超期'})}
  </div>`;

  const statusCard=C.card('订单状态分布',
    `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px">
      ${st.map(s=>`<div style="border:1px solid var(--line);border-radius:9px;padding:10px;text-align:center;background:#fafbfd">
        <div style="font-size:11.5px;color:var(--mut)">${s.status}</div>
        <div style="font-size:19px;font-weight:800">${s.count}</div>
        <div style="font-size:11px;color:#94a3b8">${F.moneyK(s.amount)}</div>
      </div>`).join('')}
    </div>`);

  const odCard=C.card('逾期与预警',
    od.length?`<div class="lst">${od.slice(0,6).map(o=>{
      const c=API.customer(o.customerId);
      return `<div class="item"><span class="ic" style="background:#fef2f2;color:#b91c1c">⏰</span>
        <div class="bd"><div class="hd">${o.id} ${C.tag('逾期 '+o.overdueDays+' 天','red')}</div>
        <div class="tx">${esc(c?.name||'—')} · ${esc(o.incoterm)} · 应交 ${F.dateFull(o.shipDueAt)}</div></div>
        <div class="rt"><b>${F.money(o.amount)}</b></div></div>`;
    }).join('')}</div>`:C.empty('没有逾期订单'),
    {right:`<span class="chip">${od.length} 单</span>`});

  const payCard=C.card('收款记录',C.table([
    {t:'收款号',f:r=>`<span class="mut" style="font-family:monospace;font-size:11.5px">${r.id}</span>`},
    {t:'订单',f:r=>`<span class="link" data-act="orderDetail" data-id="${r.orderId}">${r.orderId}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return `<span style="font-weight:600">${esc(c?.name||'—')}</span>`}},
    {t:'金额',align:'right',f:r=>`<b>${F.money(r.amount)}</b>`},
    {t:'方式',f:r=>`<span class="mut" style="font-size:12px">${esc(r.method)}</span>`},
    {t:'到期',align:'right',f:r=>F.dateFull(r.dueAt)},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'',align:'right',f:r=>r.status!=='已回款'?`<button class="btn sm" data-act="remindPay" data-id="${r.id}">催款</button>`:''}
  ],ps.list.slice(0,14),{empty:'暂无收款记录'}),{right:`<a class="link" href="#order?tab=pay">全部 →</a>`});

  const filters=`<div class="toolbar">
    <label>状态</label>${C.pills(['待付款','待发货','已发货','已完成'],f.status,'fOrdStatus',{all:'全部'})}
  </div>`;

  const listCard=C.card('订单列表',C.table([
    {t:'订单号',f:r=>`<b>${r.id}</b>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return `<div>${esc(c?.name||'—')}</div>
      <div class="mut" style="font-size:11px">${API.countryName(r.country)}</div>`}},
    {t:'金额',align:'right',f:r=>`<b>${F.money(r.amount)}</b>`},
    {t:'数量',align:'right',f:r=>F.num(r.qty)},
    {t:'条款',f:r=>`<span class="mut" style="font-size:12px">${esc(r.incoterm)}</span>`},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'交期',align:'right',f:r=>{const late=r.overdueDays>0;
      return `<span class="${late?'dn':'mut'}">${F.dateFull(r.shipDueAt)}</span>${late?`<div class="dn" style="font-size:11px">逾期 ${r.overdueDays} 天</div>`:''}`}},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="orderDetail" data-id="${r.id}">详情</button>`}
  ],list,{empty:'没有符合条件的订单'}),{right:`<span class="chip">${list.length} 单</span>`});

  return head+kpi+statusCard+`<div class="toolbar" style="margin-top:14px"></div>`+
    filters+`<div class="grid g-2-1 mb">${listCard}${odCard}</div>`+payCard;
};

/* ---------------- 6. 样品与报价 ---------------- */
PAGES.sample=()=>{
  const sm=API.samples();
  const sf=API.sampleFunnel();
  const qs=API.quotes();
  const qst=API.quoteStats();

  const head=C.head('样品与报价','寄样进度 · 样品转化 · 报价记录');

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'样品单',value:sm.length,unit:'单',sub:`已寄出 ${sf.sent}`,tone:'brand'})}
    ${C.kpi({label:'样品签收率',value:F.pct(sf.signedRate,0),sub:`${sf.signed}/${sf.sent}`})}
    ${C.kpi({label:'样品转大货率',value:F.pct(sf.winRate,0),tone:sf.winRate>=30?'brand':null,sub:'目标 ≥30%'})}
    ${C.kpi({label:'报价转化率',value:F.pct(qst.convRate,0),sub:`${qs.length} 份报价 · 均毛利 ${qst.avgMargin}%`})}
  </div>`;

  const funnelCard=C.card('样品转化漏斗',
    `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">
      ${[['寄出',sf.sent,'#0f766e'],['签收',sf.signed,'#2563eb'],['已反馈',sf.feedback,'#7c3aed'],['转大货',sf.won,'#15803d']].map(([l,v,c])=>`
        <div style="text-align:center;border:1px solid var(--line);border-radius:9px;padding:10px;background:#fafbfd">
          <div style="font-size:11.5px;color:var(--mut)">${l}</div>
          <div style="font-size:20px;font-weight:800;color:${c}">${v}</div></div>`).join('')}
    </div>
    <div class="mut">反馈率 ${F.pct(sf.fbRate,0)} · 转大货率 ${F.pct(sf.winRate,0)}（目标 30%）</div>`);

  const smCard=C.card('寄样进度',C.table([
    {t:'样品号',f:r=>`<span class="mut" style="font-family:monospace;font-size:11.5px">${r.id}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return `<div style="font-weight:600">${esc(c?.name||'—')}</div>
      <div class="mut" style="font-size:11px">${API.countryName(r.country)}</div>`}},
    {t:'规格',f:r=>`<span class="mut" style="font-size:12px">${r.qty} 件 / ${r.colors} 色</span>`},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'物流',f:r=>r.trackingNo?`<div style="font-size:12px">${esc(r.carrier)}</div>
      <div class="mut" style="font-size:10.5px;font-family:monospace">${r.trackingNo}</div>`:'<span class="mut">待寄出</span>'},
    {t:'反馈',f:r=>r.feedback?`<span style="font-size:12px">${esc(r.feedback)}</span>`:'<span class="mut">—</span>'},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="sampleDetail" data-id="${r.id}">处理</button>`}
  ],sm,{empty:'暂无样品单'}),{right:`<span class="chip">${sm.length} 单</span>`});

  const qCard=C.card('报价记录',C.table([
    {t:'报价号',f:r=>`<span class="mut" style="font-family:monospace;font-size:11.5px">${r.id}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return `<span style="font-weight:600">${esc(c?.name||'—')}</span>`}},
    {t:'产品',f:r=>`<div style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">${esc(r.productName)}</div>`},
    {t:'数量',align:'right',f:r=>F.num(r.qty)},
    {t:'单价',align:'right',f:r=>`<b>$${r.unitPrice.toFixed(2)}</b>`},
    {t:'毛利',align:'right',f:r=>`<span class="${r.margin>=20?'up':'dn'}">${r.margin}%</span>`},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'时间',align:'right',f:r=>`<span class="mut">${F.date(r.createdAt)}</span>`}
  ],qs.slice(0,12),{empty:'暂无报价'}),{right:`<a class="link" href="#sample?tab=quote">全部 →</a>`});

  return head+kpi+`<div class="grid g2 mb">${funnelCard}
    ${C.card('样品成本与效率',`
      ${C.statLine('样品总成本',F.money(API._sum(sm,s=>s.cost)))}
      ${C.statLine('平均单样品成本',F.money(API._avg(sm,s=>s.cost)))}
      ${C.statLine('无反馈样品',sm.filter(s=>s.status==='无反馈').length+' 单','tone-dn')}
      ${C.statLine('待寄出',sm.filter(s=>s.status==='待寄出').length+' 单')}
      ${C.note('建议：样品寄出后 5 天内必须催反馈，超过 10 天未反馈转入「无反馈」并降低优先级。','amber','⚡')}`)}</div>`+
    `<div class="grid g-2-1 mb">${smCard}<div>${C.card('报价状态分布',C.donut([
      {l:'待确认',v:qst.pending,c:'#d97706'},{l:'已确认',v:qst.confirmed,c:'#16a34a'},
      {l:'已失效',v:qst.expired,c:'#94a3b8'}],{centerTop:qs.length,centerSub:'份报价'}))}</div></div>`+qCard;
};

/* ---------------- 7. 售后与回访 ---------------- */
PAGES.aftersale=()=>{
  const list=API.aftersales();
  const st=API.afterSaleStats();
  const fus=API.followups({overdue:true});

  const head=C.head('售后与回访','纠纷处理 · 售后归因 · 回访计划');

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'售后单量',value:st.total,unit:'单',sub:`占总订单 ${F.pct(st.rate)}`})}
    ${C.kpi({label:'未结案',value:st.open,unit:'单',tone:st.open?'amber':null,sub:`涉金额 ${F.money(st.openAmount)}`})}
    ${C.kpi({label:'升级投诉',value:st.escalated,unit:'单',tone:st.escalated?'red':null,sub:'需主管介入'})}
    ${C.kpi({label:'差评/纠纷率',value:F.pct(st.rate),tone:st.rate>3?'red':null,sub:'目标 ≤3%'})}
  </div>`;

  const typeCard=C.card('售后类型分布',
    st.byType.map(t=>C.rankRow(t.t,t.n,Math.max(...st.byType.map(x=>x.n),1),{
      color:t.t==='色差'?'#dc2626':t.t==='尺寸偏差'?'#d97706':'#0f766e',right:t.n+' 单'})).join(''));

  const listCard=C.card('售后工单',C.table([
    {t:'工单',f:r=>`<span class="mut" style="font-family:monospace;font-size:11.5px">${r.id}</span>`},
    {t:'订单',f:r=>`<span class="link" data-act="orderDetail" data-id="${r.orderId}">${r.orderId}</span>`},
    {t:'客户',f:r=>{const c=API.customer(r.customerId);return `<div style="font-weight:600">${esc(c?.name||'—')}</div>
      <div class="mut" style="font-size:11px">${API.countryName(r.country)}</div>`}},
    {t:'类型',f:r=>C.tag(r.type,r.type==='色差'||r.type==='色牢度'?'red':'amber')},
    {t:'问题',f:r=>`<div style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">${esc(r.desc)}</div>`},
    {t:'金额',align:'right',f:r=>F.money(r.amount)},
    {t:'状态',f:r=>C.tag(r.status,STATUS_TONE[r.status]||'gray')},
    {t:'',align:'right',f:r=>r.status!=='已解决'?`<button class="btn sm" data-act="asHandle" data-id="${r.id}">处理</button>`:''}
  ],list,{empty:'没有售后工单'}),{right:`<span class="chip">${list.length} 单</span>`});

  const fuCard=C.card('逾期回访',fus.length?`<div class="lst">${fus.slice(0,8).map(f=>{
    const c=API.customer(f.customerId);
    return `<div class="item"><span class="ic" style="background:#fef2f2;color:#b91c1c">!</span>
      <div class="bd"><div class="hd">${esc(c?.name||'—')} ${C.tag(f.priority,f.priority==='P0'?'red':'amber')}</div>
      <div class="tx">${esc(f.type)} · ${esc(f.note)}</div></div>
      <div class="rt"><button class="btn sm" data-act="doneFollow" data-id="${f.id}">完成</button></div></div>`;
  }).join('')}</div>`:C.empty('没有逾期回访'),
  {right:`<span class="chip">${fus.length} 个</span>`});

  return head+kpi+`<div class="grid g2 mb">${typeCard}
    ${C.card('售后处理建议',`
      ${C.note('<b>色差</b>是头巾第一售后原因：出货前必须寄实物色卡确认，或提供 D65 光源下的实拍。','red','⚠')}
      ${C.note('<b>色牢度</b>：黑色/酒红深色系首次水洗掉色投诉多，出货前做水洗测试并附说明卡。','amber','⚠')}
      ${C.note('<b>尺寸偏差</b>：方巾 115×115 与 180×70 需在详情页标注允许 ±2cm。','blue','ⓘ')}
      ${C.note('<b>处理时效</b>：24 小时内首次响应，48 小时给方案，避免升级为平台纠纷。','green','✓')}`)}</div>`+
    `<div class="grid g-2-1">${listCard}${fuCard}</div>`;
};

/* ---------------- 8. 目标与业绩 ---------------- */
PAGES.target=()=>{
  const perf=API.performance('month');
  const me=API.me();
  const mine=perf.find(p=>p.id===me.id)||perf[0];
  const ps=API.paymentSummary();

  const head=C.head('目标与业绩','月度目标完成情况 · 与绩效口径一致');

  const targetRows=[
    {k:'回款金额',v:mine.revenue,t:mine.target.amount,unit:'$',rate:mine.amountRate},
    {k:'订单数',v:mine.orders,t:mine.target.orders,unit:'笔',rate:mine.orderRate},
    {k:'新客数',v:mine.newCust,t:mine.target.newCust,unit:'个',rate:mine.newCustRate},
    {k:'极速回复率',v:mine.replyRate,t:mine.target.replyRate,unit:'%',rate:mine.replyRate/(mine.target.replyRate||60)*100,isRate:true},
    {k:'样品单',v:mine.samples,t:mine.target.samples,unit:'单',rate:mine.sampleRate}
  ];

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'综合完成度',value:F.pct(API._avg(targetRows,r=>Math.min(r.rate,120))),tone:'brand',
      sub:'各项达成率均值（封顶 120%）',foot:'绩效工资 = MIN(最终分,120)×10'})}
    ${C.kpi({label:'回款完成',value:F.pct(mine.amountRate),sub:`$${Math.round(mine.revenue).toLocaleString()} / $${mine.target.amount.toLocaleString()}`})}
    ${C.kpi({label:'赢单率',value:F.pct(mine.winRate),sub:'赢单 ÷（赢单+丢单）'})}
    ${C.kpi({label:'售后扣分',value:mine.afterSale,unit:'单',tone:mine.afterSale?'red':null,sub:'每单 -5 分'})}
  </div>`;

  const detailCard=C.card('目标明细',
    targetRows.map(r=>`
      <div style="margin-bottom:13px">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px">
          <span>${r.k}</span>
          <span><b>${r.isRate?r.v.toFixed(1)+'%':r.unit==='$'?F.money(r.v):r.v}${r.isRate?'':' '+r.unit}</b>
            <span class="mut">/ ${r.isRate?r.t+'%':r.unit==='$'?F.money(r.t):r.t}${r.isRate?'':' '+r.unit}</span></span>
        </div>
        ${C.bar(Math.min(120,r.rate),r.rate>=100?'green':r.rate>=70?'':'amber')}
        <div class="mut" style="text-align:right;font-size:11px;margin-top:2px">${F.pct(r.rate,0)}</div>
      </div>`).join(''));

  const trendCard=C.card('近 6 个月回款趋势',
    C.barsSVG(monthlyRevenue(6).map(m=>({l:m.l,v:m.v})),{h:120}));

  const perfCard=C.card('个人绩效明细（按考核口径）',
    C.table([
      {t:'指标',f:r=>r[0]},
      {t:'目标',align:'right',f:r=>r[1]},
      {t:'实际',align:'right',f:r=>r[2]},
      {t:'达成率',align:'right',f:r=>`<span class="${r[3]>=100?'up':r[3]>=70?'flat':'dn'}">${F.pct(Math.min(r[3],120),0)}</span>`},
      {t:'权重',align:'right',f:r=>r[4]+'%'}
    ],[
      ['个人总回款',F.money(mine.target.amount),F.money(mine.revenue),mine.amountRate,25],
      ['订单数',mine.target.orders,mine.orders,mine.orderRate,20],
      ['新客首次回款',mine.target.newCust,mine.newCust,mine.newCustRate,20],
      ['极速回复率',mine.target.replyRate+'%',mine.replyRate.toFixed(1)+'%',mine.replyRate/(mine.target.replyRate||60)*100,15],
      ['样品单数量',mine.target.samples,mine.samples,mine.sampleRate,10],
      ['售后质量（0 目标）',0,mine.afterSale,mine.afterSale===0?100:Math.max(0,100-mine.afterSale*20),10]
    ],{empty:'—'}));

  return head+kpi+`<div class="grid g-2-1 mb">${detailCard}<div>${trendCard}</div></div>`+perfCard;
};
function monthlyRevenue(n){
  const out=[];
  for(let i=n-1;i>=0;i--){
    const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-i);
    const start=new Date(d.getFullYear(),d.getMonth(),1);
    const end=new Date(d.getFullYear(),d.getMonth()+1,1);
    out.push({l:(d.getMonth()+1)+'月',
      v:API._sum(API.scoped(DB.PAYMENTS).filter(p=>p.paidAt&&new Date(p.paidAt)>=start&&new Date(p.paidAt)<end),p=>p.amount)});
  }
  return out;
}
