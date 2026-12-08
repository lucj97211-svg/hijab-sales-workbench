/* ============================================================
   boot.js — 启动 / 登录 / 动作注册 / 抽屉详情 / 全局搜索
   ============================================================ */

/* ---------------- 动作注册 ---------------- */
Object.assign(ACTIONS,{
  /* 筛选 */
  fInquiry:(d)=>{ STATE.filter.inquiry={...(STATE.filter.inquiry||{}),source:d.v||undefined}; router(); },
  fIntent:(d)=>{ STATE.filter.inquiry={...(STATE.filter.inquiry||{}),intent:d.v||undefined}; router(); },
  fLevel:(d)=>{ STATE.filter.customer={...(STATE.filter.customer||{}),level:d.v||undefined}; router(); },
  fStage:(d)=>{ STATE.filter.customer={...(STATE.filter.customer||{}),stage:d.v||undefined}; router(); },
  fOppStage:(d)=>{ STATE.filter.opp={...(STATE.filter.opp||{}),stage:d.v||undefined}; router(); },
  fOrdStatus:(d)=>{ STATE.filter.order={...(STATE.filter.order||{}),status:d.v||undefined}; router(); },
  fMsgType:(d)=>{ STATE.filter.msg={...(STATE.filter.msg||{}),type:d.v||undefined}; router(); },
  fMsgRead:(d)=>{ STATE.filter.msg={...(STATE.filter.msg||{}),read:d.v?d.v==='已读':undefined}; router(); },
  fRank:(d)=>{ const map={'回款完成率':'amountRate','订单完成率':'orderRate','极速回复率':'replyRate','赢单率':'winRate','新客完成率':'newCustRate'};
    STATE.filter.rankMetric=map[d.v]||'amountRate'; router(); },
  fReportRange:(d)=>{ const map={'近 7 天':'7d','近 30 天':'30d','本月':'month','本季':'quarter'};
    STATE.filter.reportRange=map[d.v]||'month'; router(); },

  /* 通用 */
  goSync:()=>openSyncDrawer(),
  markAllRead:()=>{API.markAllRead();toast('全部已标为已读','ok');router();},
  readMsg:(d)=>{API.markRead(d.id);router();},
  toggleTask:(d)=>{const r=API.toggleTask(d.id);r.ok?toast('已更新','ok'):toast(r.msg,'err');router();},
  doneFollow:(d)=>{const r=API.completeFollowup(d.id,'已跟进');r.ok?toast('跟进已完成','ok'):toast(r.msg,'err');router();},
  exportTeam:()=>{exportCSV('团队业绩',['成员','回款','订单','新客','回复率','完成率'],
    API.performance('month').map(p=>[p.name,Math.round(p.revenue),p.orders,p.newCust,p.replyRate.toFixed(1),p.amountRate.toFixed(1)]));},
  exportReport:()=>{const d=API.dashboard(STATE.filter.reportRange||'month');
    exportCSV('经营报表',['指标','数值'],[
      ['回款金额',Math.round(d.revenue)],['订单数',d.orderCount],['询盘数',d.inquiryCount],
      ['新增客户',d.newCustomers],['商机在途',Math.round(d.oppPipeline)],['赢单率',d.winRate.toFixed(1)],
      ['逾期未回款',Math.round(d.alerts.overduePayAmount)]]);},
  printReport:()=>window.print(),

  /* 详情抽屉 */
  customerDetail:(d)=>showCustomer(d.id),
  orderDetail:(d)=>showOrder(d.id),
  oppDetail:(d)=>showOpp(d.id),
  inquiryDetail:(d)=>showInquiry(d.id),
  sampleDetail:(d)=>showSample(d.id),
  asHandle:(d)=>showAfterSale(d.id),
  countryDetail:(d)=>showCountry(d.id),
  memberDetail:(d)=>showMember(d.id),
  remindPay:(d)=>showRemindPay(d.id),

  /* 新建 */
  newFollow:()=>showNewFollow(),
  newCustomer:()=>toast('原型演示：接入小满后可在此新建客户'),
  addTask:()=>showNewTask(),
  retrySync:(d)=>{toast('已加入重试队列（模拟）','ok');},

  /* AI 话术 */
  aiScript:(d)=>{ const sc=DB.SCRIPTS.find(s=>s.t.includes(d.scene))||DB.SCRIPTS[0];
    const c=API.customer(d.cid);
    let body=sc.body;
    if(c){ body=body.replace('{name}',c.contact||c.name).replace('{colors}','48').replace('{moq}',c.moq)
      .replace('{date}',F.dateFull(new Date())).replace('{valid}',F.dateFull(new Date(Date.now()+30*864e5)))
      .replace('{trial}',Math.min(50,c.moq)); }
    openDrawer('AI 话术 · '+sc.t,
      `<div class="note brand mb8"><span>✦</span><div>已按客户档案自动填充：${
        c?esc(c.name)+' / '+API.countryName(c.country)+' / '+esc(c.lang):'通用模板'}</div></div>
       <div class="script-block"><b>${esc(sc.t)}</b>
         <button class="btn sm cp" data-copy="${esc(body).replace(/"/g,'&quot;')}">复制</button>
         <pre>${esc(body)}</pre></div>
       <div class="mut">建议：发送后 48 小时内无回复，改用 WhatsApp 或电话二次触达。</div>`);
  }
});

/* ---------------- 抽屉详情 ---------------- */
function showCustomer(id){
  const s=API.customerStats(id);
  if(!s){ openDrawer('无权访问','<div class="note red">该客户不属于你的数据范围。</div>'); return; }
  const c=s.customer;
  const r=s.reorder;
  openDrawer(c.name,`
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px">
      ${C.avatar(c.name,46)}
      <div><div style="font-weight:800;font-size:16px">${esc(c.name)}</div>
        <div class="mut">${esc(c.contact)} · ${esc(c.lang)} · ${API.countryName(c.country)}</div></div>
      <div style="margin-left:auto;text-align:right">
        ${C.tag(c.level+' 类',LEVEL_TONE[c.level])} ${C.tag(c.stage,STAGE_TONE[c.stage]||'gray')}
      </div>
    </div>
    ${C.note(`健康度 <b>${s.healthScore}</b> / 100 · ${r.text}${r.level!=='ok'?'（建议本周触达）':''}`,
      s.healthScore>=75?'green':s.healthScore>=50?'amber':'red','◉')}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:13px 0">
      <div class="kpi"><div class="k-t">累计成交</div><div class="k-v" style="font-size:19px">${F.moneyK(c.totalAmount)}</div></div>
      <div class="kpi"><div class="k-t">应收未收</div><div class="k-v" style="font-size:19px;color:${s.outstanding?'#dc2626':'inherit'}">${F.money(s.outstanding)}</div></div>
    </div>
    <h4 style="font-size:13px;margin:14px 0 8px">基本信息</h4>
    ${C.statLine('归属业务员',API.ownerName(c.owner))}
    ${C.statLine('来源',esc(c.source))}
    ${C.statLine('常用面料',esc(c.prefFabric))}
    ${C.statLine('常用颜色',esc(c.prefColor))}
    ${C.statLine('常规 MOQ',c.moq+' pcs')}
    ${C.statLine('付款方式',esc(c.payment))}
    ${C.statLine('复购周期',c.cycleDays+' 天')}
    ${C.statLine('最近联系',F.ago(c.lastContactAt))}
    <h4 style="font-size:13px;margin:16px 0 8px">客户画像与偏好</h4>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
      ${c.tags.map(t=>C.tag(t,'brand')).join('')}
    </div>
    <div class="mut" style="font-size:12.5px">${esc(c.note)}</div>
    <h4 style="font-size:13px;margin:16px 0 8px">最近订单 (${s.orders.length})</h4>
    ${s.orders.length? C.table([
      {t:'订单',f:x=>x.id},{t:'金额',align:'right',f:x=>F.money(x.amount)},
      {t:'状态',f:x=>C.tag(x.status,STATUS_TONE[x.status]||'gray')}
    ],s.orders.slice(0,5),{empty:'—'}) : '<div class="mut">暂无订单</div>'}
    <h4 style="font-size:13px;margin:16px 0 8px">待跟进 (${s.followups.filter(f=>!f.done).length})</h4>
    ${s.followups.filter(f=>!f.done).length? s.followups.filter(f=>!f.done).slice(0,4).map(f=>`
      <div class="item"><span class="ic">✓</span><div class="bd"><div class="hd">${esc(f.type)}</div>
      <div class="tx">${esc(f.note)} · ${F.left(f.dueAt)}</div></div>
      <div class="rt"><button class="btn sm" data-act="doneFollow" data-id="${f.id}">完成</button></div></div>`).join('')
      : '<div class="mut">暂无</div>'}
    <div style="display:flex;gap:8px;margin-top:16px">
      <button class="btn primary" style="flex:1" data-act="aiScript" data-cid="${c.id}" data-scene="跟进">✦ 生成跟进话术</button>
      <button class="btn" data-act="newFollow">+ 记录跟进</button>
    </div>`);
}

function showOrder(id){
  const o=API.order(id);
  if(!o){ openDrawer('无权访问','<div class="note red">该订单不属于你的数据范围。</div>'); return; }
  const c=API.customer(o.customerId);
  const pays=DB.PAYMENTS.filter(p=>p.orderId===id);
  openDrawer('订单 '+o.id,`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div><div style="font-weight:800;font-size:16px">${F.money(o.amount)}</div>
        <div class="mut">${esc(c?.name||'—')} · ${API.countryName(o.country)}</div></div>
      ${C.tag(o.status,STATUS_TONE[o.status]||'gray')}
    </div>
    ${o.overdueDays?C.note(`已逾期 <b>${o.overdueDays} 天</b>未发货，客户已催交期。`,'red','⚠'):''}
    ${C.statLine('产品',esc(o.product))}
    ${C.statLine('数量',F.num(o.qty)+' pcs')}
    ${C.statLine('贸易条款',esc(o.incoterm))}
    ${C.statLine('下单时间',F.dateFull(o.createdAt))}
    ${C.statLine('应发货日',F.dateFull(o.shipDueAt))}
    ${C.statLine('预计到港',o.etaAt?F.dateFull(o.etaAt):'—')}
    ${C.statLine('船名航次',esc(o.vessel)||'—')}
    <h4 style="font-size:13px;margin:16px 0 8px">收款</h4>
    ${pays.length?pays.map(p=>C.statLine(p.id+' · '+p.method,C.tag(p.status,STATUS_TONE[p.status]||'gray'))).join(''):'<div class="mut">暂无收款记录</div>'}
    <h4 style="font-size:13px;margin:16px 0 8px">订单时间线</h4>
    <div class="tl">
      <div class="ti"><div class="tt">下单</div><div class="td">${F.dateFull(o.createdAt)}</div></div>
      <div class="ti ${o.payStatus!=='已收款'?'warn':''}"><div class="tt">${o.payStatus}</div><div class="td">${o.payStatus==='已收款'?'已完成':'待确认'}</div></div>
      <div class="ti ${o.overdueDays?'warn':''}"><div class="tt">发货</div><div class="td">${o.shippedAt?F.dateFull(o.shippedAt):'待发货 · 应交 '+F.dateFull(o.shipDueAt)}</div></div>
      <div class="ti"><div class="tt">到港</div><div class="td">${o.etaAt?F.dateFull(o.etaAt):'—'}</div></div>
    </div>`);
}

function showOpp(id){
  const o=API.opportunity(id);
  if(!o){ openDrawer('无权访问','<div class="note red">该商机不属于你的数据范围。</div>'); return; }
  const c=API.customer(o.customerId);
  const od=API.isStageOverdue(o);
  openDrawer('商机 '+o.id,`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div><div style="font-weight:800;font-size:16px">${F.money(o.amount)}</div>
        <div class="mut">${esc(c?.name||'—')} · ${API.countryName(o.country)}</div></div>
      <div style="text-align:right">${C.tag(o.stage,STAGE_TONE[o.stage]||'gray')}
        <div class="mut" style="margin-top:3px">${o.probability}% 概率</div></div>
    </div>
    ${od?C.note(`在「${o.stage}」已停留 <b>${API.stageStayDays(o)} 天</b>，超过阈值 ${API.CONFIG.timeout.stageDays[o.stage]} 天。`,'red','⚠'):''}
    ${C.statLine('预计成交',F.dateFull(o.expectedClose))}
    ${C.statLine('进入阶段',F.dateFull(o.stageEnteredAt))}
    ${C.statLine('最近动作',F.ago(o.lastActionAt))}
    ${C.statLine('跟进备注',esc(o.ownerNote))}
    <h4 style="font-size:13px;margin:16px 0 8px">成交卡点</h4>
    <div class="script-block" style="background:#fffbeb"><b>卡点原因</b>
      <pre>${esc(o.stuckReason||'暂未记录，建议补充')}</pre></div>
    <div class="script-block" style="background:#f0fdfa"><b>下一步建议</b>
      <pre>${esc(suggestForStuck(o))}</pre></div>
    <div style="display:flex;gap:8px;margin-top:14px">
      <button class="btn primary" style="flex:1" data-act="aiScript" data-cid="${o.customerId}" data-scene="卡点突破">✦ 生成突破话术</button>
      ${c?`<button class="btn" data-act="customerDetail" data-id="${c.id}">客户详情</button>`:''}
    </div>`);
}

function showInquiry(id){
  const q=DB.INQUIRIES.find(x=>x.id===id);
  if(!q||!API.scoped([q]).length){ openDrawer('无权访问','<div class="note red">该询盘不属于你的数据范围。</div>'); return; }
  const c=API.customer(q.customerId);
  openDrawer('询盘 '+id,`
    <div style="margin-bottom:12px"><div style="font-weight:750;font-size:14.5px">${esc(q.subject)}</div>
      <div class="mut">${esc(c?.name||'—')} · ${API.countryName(q.country)} · ${esc(q.source)}</div></div>
    ${q.firstReplySec==null?C.note('此询盘尚未回复，已超过 SLA。','red','!'):
      q.firstReplySec>180?C.note(`首响 ${F.dur(q.firstReplySec)}，超过 180 秒标准。`,'amber','⚠'):
      C.note(`首响 ${F.dur(q.firstReplySec)}，达标。`,'green','✓')}
    ${C.statLine('需求数量',F.num(q.qty)+' pcs')}
    ${C.statLine('关联产品',esc(q.product))}
    ${C.statLine('意向等级',C.tag(q.intent,q.intent==='高'?'green':q.intent==='中'?'blue':'gray'))}
    ${C.statLine('当前状态',C.tag(q.status,STATUS_TONE[q.status]||'gray'))}
    ${C.statLine('收到时间',F.dt(q.createdAt))}
    <div style="display:flex;gap:8px;margin-top:16px">
      <button class="btn primary" style="flex:1" data-act="aiScript" data-cid="${q.customerId}" data-scene="首次询盘">✦ 生成回复话术</button>
    </div>`);
}

function showSample(id){
  const s=DB.SAMPLES.find(x=>x.id===id);
  if(!s||!API.scoped([s]).length){ openDrawer('无权访问','<div class="note red">该样品单不属于你的数据范围。</div>'); return; }
  const c=API.customer(s.customerId);
  openDrawer('样品单 '+id,`
    <div style="margin-bottom:12px"><div style="font-weight:750">${esc(c?.name||'—')}</div>
      <div class="mut">${API.countryName(s.country)}</div></div>
    ${C.statLine('状态',C.tag(s.status,STATUS_TONE[s.status]||'gray'))}
    ${C.statLine('样品数量',s.qty+' 件')}
    ${C.statLine('颜色数',s.colors+' 色')}
    ${C.statLine('物流商',esc(s.carrier))}
    ${C.statLine('运单号',esc(s.trackingNo)||'—')}
    ${C.statLine('样品成本',F.money(s.cost))}
    ${C.statLine('寄出时间',s.sentAt?F.dateFull(s.sentAt):'待寄出')}
    ${C.statLine('客户反馈',esc(s.feedback)||'暂无')}
    ${C.note('样品签收后 5 天内必须催反馈；超过 10 天未反馈转「无反馈」。','amber','⚡')}
    <div style="display:flex;gap:8px;margin-top:14px">
      <button class="btn primary" style="flex:1" data-act="aiScript" data-cid="${s.customerId}" data-scene="跟进">✦ 催反馈话术</button>
    </div>`);
}

function showAfterSale(id){
  const a=DB.AFTERSALES.find(x=>x.id===id);
  if(!a||!API.scoped([a]).length){ openDrawer('无权访问','<div class="note red">该工单不属于你的数据范围。</div>'); return; }
  const c=API.customer(a.customerId);
  openDrawer('售后工单 '+id,`
    <div style="margin-bottom:12px"><div style="font-weight:750">${esc(c?.name||'—')}</div>
      <div class="mut">${API.countryName(a.country)} · ${esc(a.type)}</div></div>
    ${C.note(esc(a.desc),'amber','⚠')}
    ${C.statLine('关联订单',a.orderId)}
    ${C.statLine('涉及金额',F.money(a.amount))}
    ${C.statLine('状态',C.tag(a.status,STATUS_TONE[a.status]||'gray'))}
    ${C.statLine('发起时间',F.dateFull(a.createdAt))}
    ${C.statLine('解决时间',a.resolvedAt?F.dateFull(a.resolvedAt):'—')}
    ${C.statLine('解决方案',esc(a.solution)||'—')}
    <div class="script-block" style="background:#f8fafc;margin-top:12px"><b>建议处理路径</b>
      <pre>1. 24 小时内首次响应，先道歉并请客户提供照片/视频
2. 判断责任：色差 → 对比标准色卡；做工 → 核算返工成本
3. 48 小时内给方案：补发 / 抵扣 / 部分退款
4. 结案后 7 天回访，确认满意度并争取复购</pre></div>
    <div style="display:flex;gap:8px;margin-top:14px">
      <button class="btn primary" style="flex:1" data-act="aiScript" data-cid="${a.customerId}" data-scene="色差">✦ 生成处理话术</button>
    </div>`);
}

function showCountry(code){
  const c=COUNTRIES.find(x=>x.c===code);
  if(!c) return;
  const st=API.countryStats('month').find(x=>x.c===code);
  openDrawer(c.n,`
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px">
      <div style="width:44px;height:44px;border-radius:11px;background:#f1f5f9;display:grid;place-items:center;font-weight:800">${c.c}</div>
      <div><div style="font-weight:800">${esc(c.n)}</div><div class="mut">${esc(c.lang)}</div></div>
      <div style="margin-left:auto">${C.tag(c.risk+'风险',c.risk==='高'?'red':c.risk==='中'?'amber':'green')}</div>
    </div>
    ${C.statLine('本月客户数',st.customers)}
    ${C.statLine('本月询盘',st.inquiries)}
    ${C.statLine('本月订单',st.orders)}
    ${C.statLine('本月回款',F.money(st.revenue))}
    ${C.statLine('客单价',F.money(st.aov))}
    ${C.statLine('SLA 达标',F.pct(st.slaRate,0))}
    <h4 style="font-size:13px;margin:16px 0 8px">市场画像</h4>
    ${C.statLine('主流款式',c.pref.join(' / '))}
    ${C.statLine('价格带','$'+c.price[0]+'–$'+c.price[1])}
    ${C.statLine('常见 MOQ',c.moq[0]+'–'+c.moq[1]+' pcs')}
    ${C.statLine('买家类型',c.buyer)}
    ${C.statLine('物流时效',c.ship)}
    ${C.statLine('付款方式',c.pay)}
    <div class="note brand" style="margin-top:12px"><span>💡</span><div>${esc(c.note)}</div></div>`);
}

function showMember(id){
  const p=API.performance('month').find(x=>x.id===id);
  if(!p){ openDrawer('无权访问','<div class="note red">没有该成员的查看权限。</div>'); return; }
  const custs=API.customers({owner:id});
  const opps=DB.OPPORTUNITIES.filter(o=>o.owner===id);
  const stuck=opps.filter(o=>API.isStageOverdue(o));
  openDrawer(p.name+' · 成员详情',`
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px">
      ${C.avatar(p.name,44)}
      <div><div style="font-weight:800">${esc(p.name)}</div><div class="mut">${esc(p.title)}</div></div>
      <div style="margin-left:auto">${C.tag(p.role==='lead'?'组长':'业务员',p.role==='lead'?'blue':'gray')}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
      <div class="kpi"><div class="k-t">本月回款</div><div class="k-v" style="font-size:19px">${F.moneyK(p.revenue)}</div>
        <div class="k-s">完成 ${F.pct(p.amountRate,0)}</div></div>
      <div class="kpi"><div class="k-t">极速回复率</div><div class="k-v" style="font-size:19px">${F.pct(p.replyRate,0)}</div>
        <div class="k-s">目标 ≥60%</div></div>
    </div>
    ${C.statLine('订单数',p.orders+' / '+p.target.orders)}
    ${C.statLine('新客数',p.newCust+' / '+p.target.newCust)}
    ${C.statLine('样品单',p.samples+' / '+p.target.samples)}
    ${C.statLine('赢单率',F.pct(p.winRate,0))}
    ${C.statLine('售后单',p.afterSale)}
    ${C.statLine('负责客户',custs.length+' 个')}
    ${C.statLine('超时商机',stuck.length+' 个')}
    <h4 style="font-size:13px;margin:16px 0 8px">辅导建议</h4>
    <div class="script-block" style="background:#f8fafc"><pre>${
      p.amountRate<70?'回款完成度偏低：检查是否有大单卡在付款或交期，优先推进 3 个 A 类客户的复购。':
      p.replyRate<60?'极速回复率未达标：建议配置夜间自动接待 + 早 8:30 集中处理未读。':
      p.afterSale>0?'有售后单：需复盘出货前色卡确认流程。':
      '表现稳定，可承担更多新客开发或大客户维护。'}</pre></div>
    <h4 style="font-size:13px;margin:16px 0 8px">负责客户 (Top 5)</h4>
    ${C.table([{t:'客户',f:r=>esc(r.name)},{t:'等级',f:r=>C.tag(r.level,LEVEL_TONE[r.level])},
      {t:'累计',align:'right',f:r=>F.moneyK(r.totalAmount)},
      {t:'',align:'right',f:r=>`<button class="btn sm" data-act="customerDetail" data-id="${r.id}">查看</button>`}],
      custs.sort((a,b)=>b.totalAmount-a.totalAmount).slice(0,5),{empty:'—'})}`);
}

function showRemindPay(id){
  const p=DB.PAYMENTS.find(x=>x.id===id);
  if(!p||!API.scoped([p]).length){ openDrawer('无权访问','<div class="note red">无权限。</div>'); return; }
  const c=API.customer(p.customerId);
  openDrawer('催款 · '+p.id,`
    ${C.statLine('客户',esc(c?.name||'—'))}
    ${C.statLine('金额',F.money(p.amount))}
    ${C.statLine('到期',F.dateFull(p.dueAt))}
    ${C.statLine('逾期',p.overdueDays+' 天')}
    ${C.statLine('方式',esc(p.method))}
    <div class="script-block" style="margin-top:12px;background:#fffbeb"><b>催款话术（EN）</b>
      <button class="btn sm cp" data-copy="Hi ${esc(c?.contact||'there')}, your Trade Assurance order draft (${p.id}) is ready. Once payment is completed today, we can arrange production immediately and ship before the festival peak. Shall I resend the payment link?">复制</button>
      <pre>Hi ${esc(c?.contact||'there')}, your Trade Assurance order draft (${p.id}) is ready. Once payment is completed today, we can arrange production immediately and ship before the festival peak. Shall I resend the payment link?</pre></div>
    <div class="note amber"><span>⚡</span><div>若 48 小时无回应，改用 WhatsApp 语音 + 发送同国已发货案例截图。</div></div>`);
}

/* ---------------- 新建跟进 / 任务 ---------------- */
function showNewFollow(){
  const custs=API.customers();
  openDrawer('记录跟进',`
    <div style="display:grid;gap:11px">
      <div><label class="mut">客户</label>
        <select id="nfCust" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px">
          ${custs.map(c=>`<option value="${c.id}">${esc(c.name)} · ${API.countryName(c.country)}</option>`).join('')}
        </select></div>
      <div><label class="mut">跟进方式</label>
        <select id="nfType" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px">
          ${['WhatsApp 跟进','邮件跟进','电话回访','催款','寄样跟进','报价确认','节庆推新'].map(t=>`<option>${t}</option>`).join('')}
        </select></div>
      <div><label class="mut">计划时间</label>
        <input id="nfDue" type="datetime-local" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px"
          value="${new Date(Date.now()+864e5).toISOString().slice(0,16)}"></div>
      <div><label class="mut">备注</label>
        <textarea id="nfNote" rows="3" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px"
          placeholder="例如：确认报价是否收到，推斋月新款"></textarea></div>
      <button class="btn primary block" id="nfSave">保存跟进记录</button>
    </div>`);
  $('#nfSave').onclick=()=>{
    const cid=$('#nfCust').value;
    const c=API.customer(cid);
    const r=API.addFollowup({customerId:cid,country:c?.country||'',dueAt:new Date($('#nfDue').value).toISOString(),
      type:$('#nfType').value,priority:'P1',note:$('#nfNote').value||'待补充'});
    if(r.ok){ toast('跟进已创建','ok'); closeDrawer(); router(); } else toast(r.msg,'err');
  };
}
function showNewTask(){
  openDrawer('新建任务',`
    <div style="display:grid;gap:11px">
      <div><label class="mut">任务标题</label>
        <input id="ntTitle" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px"
          placeholder="例如：给 5 个 A 类客户发斋月推新"></div>
      <div><label class="mut">类型</label>
        <select id="ntType" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px">
          ${['客户','内部','报表','节庆'].map(t=>`<option>${t}</option>`).join('')}</select></div>
      <div><label class="mut">截止时间</label>
        <input id="ntDue" type="datetime-local" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:9px;margin-top:4px"
          value="${new Date(Date.now()+864e5).toISOString().slice(0,16)}"></div>
      <button class="btn primary block" id="ntSave">创建任务</button>
    </div>`);
  $('#ntSave').onclick=()=>{
    const t=$('#ntTitle').value.trim();
    if(!t){ toast('请填写标题','err'); return; }
    const r=API.addTask(t,new Date($('#ntDue').value).toISOString(),$('#ntType').value);
    if(r.ok){ toast('任务已创建','ok'); closeDrawer(); router(); } else toast(r.msg,'err');
  };
}

/* ---------------- 同步抽屉 ---------------- */
function openDrawerRaw(title,html){
  openDrawer(title,html);
}
function openSyncDrawer(){
  openDrawer('数据同步',`
    <div class="note blue"><span>⟳</span><div>同时拉取 <b>小满 OKKI</b> 与 <b>阿里巴巴国际站</b>，按主键去重合并；冲突以国际站为准并记录日志。</div></div>
    <div id="syncLog" style="margin-top:12px;background:#0f172a;color:#cbd5e1;border-radius:10px;padding:12px;
      font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.8;min-height:120px;white-space:pre-wrap"></div>
    <button class="btn primary block" id="syncStart" style="margin-top:12px">开始同步</button>`);
  $('#syncStart').onclick=async()=>{
    const log=$('#syncLog'); log.textContent='';
    const btn=$('#syncStart'); btn.disabled=true; btn.textContent='同步中…';
    const r=await API.syncAll(m=>{ log.textContent+=m+'\n'; log.scrollTop=log.scrollHeight; });
    log.textContent+=`\n✓ 完成 · 冲突 ${r.conflicts} 条已记录\n`;
    btn.disabled=false; btn.textContent='再次同步';
    toast('同步完成（模拟）','ok');
    const chip=$('#syncChip'); chip.textContent='刚刚同步'; chip.classList.remove('warn');
  };
}

/* ---------------- 导出 ---------------- */
function exportCSV(name,headers,rows){
  const csv=[headers.join(','),...rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(','))].join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`${name}_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  toast('已导出 '+name,'ok');
}

/* ---------------- 全局搜索 ---------------- */
let paletteIdx=0, paletteResults=[];
function openPalette(){
  $('#paletteWrap').classList.add('on');
  const inp=$('#paletteInput'); inp.value=''; inp.focus();
  renderPalette('');
}
function closePalette(){ $('#paletteWrap').classList.remove('on'); }
function renderPalette(q){
  paletteResults=API.search(q);
  paletteIdx=0;
  $('#paletteList').innerHTML=paletteResults.length
    ? paletteResults.map((r,i)=>`<div class="pi" data-i="${i}">
        <span class="tag t-gray">${r.type}</span><b>${esc(r.title)}</b>
        <span class="mut" style="font-size:12px">${esc(r.sub)}</span>
        <span class="pt">↵</span></div>`).join('')
    : `<div class="empty">没有匹配结果</div>`;
  $$('#paletteList .pi').forEach(el=>{
    el.onclick=()=>pickPalette(+el.dataset.i);
  });
}
function pickPalette(i){
  const r=paletteResults[i]; if(!r) return;
  closePalette();
  if(r.route==='customer') showCustomer(r.id);
  else if(r.route==='order') showOrder(r.id);
  else if(r.route==='opp') showOpp(r.id);
  else if(r.route==='product') go('product');
}

/* ---------------- 登录 / 启动 ---------------- */
function enterApp(user){
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#whoName').textContent=user.name;
  $('#whoRole').textContent=user.title;
  $('#avatar').textContent=user.initials;
  $('#sideScope').textContent = user.role==='admin'?'全团队视图':user.role==='lead'?user.group+' 视图':'个人工作台';
  const unread=API.unreadCount();
  $('#bellDot').classList.toggle('hidden',unread===0);
  renderNav(); router();
}

function boot(){
  /* 登录表单 */
  $('#loginForm').onsubmit=(e)=>{
    e.preventDefault();
    const r=API.login($('#loginUser').value,$('#loginPass').value);
    if(!r.ok){ $('#loginErr').textContent=r.msg; return; }
    $('#loginErr').textContent='';
    enterApp(r.user);
  };
  $$('.demo-list span').forEach(el=>{
    el.onclick=()=>{
      $('#loginUser').value=el.dataset.u;
      $('#loginPass').value='demo1234';
      $('#loginErr').textContent='';
    };
  });

  /* 退出 */
  $('#btnLogout').onclick=()=>{
    API.logout();
    /* 清理跨账号残留的浮层与筛选，避免数据串味 */
    closePalette(); closeDrawer();
    document.body.classList.remove('menu');
    STATE.filter={}; STATE.params={};
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    $('#loginPass').value='';
    $('#loginUser').value='';
  };

  /* 顶栏 */
  $('#btnSearch').onclick=openPalette;
  $('#btnBell').onclick=()=>go('msg');
  $('#btnMenu').onclick=()=>document.body.classList.toggle('menu');
  $('#scrim').onclick=()=>document.body.classList.remove('menu');
  $('#drawerClose').onclick=closeDrawer;
  $('#drawerWrap').onclick=(e)=>{ if(e.target.id==='drawerWrap') closeDrawer(); };

  /* 搜索面板 */
  $('#paletteInput').oninput=(e)=>renderPalette(e.target.value);
  $('#paletteWrap').onclick=(e)=>{ if(e.target.id==='paletteWrap') closePalette(); };

  /* 键盘 */
  document.addEventListener('keydown',(e)=>{
    if(e.key==='/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){
      e.preventDefault(); openPalette();
    }
    if(e.key==='Escape'){ closePalette(); closeDrawer(); }
    if($('#paletteWrap').classList.contains('on')){
      if(e.key==='ArrowDown'){ e.preventDefault(); paletteIdx=Math.min(paletteIdx+1,paletteResults.length-1); highlightPalette(); }
      if(e.key==='ArrowUp'){ e.preventDefault(); paletteIdx=Math.max(paletteIdx-1,0); highlightPalette(); }
      if(e.key==='Enter'){ e.preventDefault(); pickPalette(paletteIdx); }
    }
  });
  function highlightPalette(){
    $$('#paletteList .pi').forEach((el,i)=>el.style.background=i===paletteIdx?'#f0fdfa':'');
  }

  /* 路由 */
  window.addEventListener('hashchange',router);

  /* 会话恢复 */
  const u=API.restore();
  if(u) enterApp(u);

  /* 同步状态指示 */
  setInterval(()=>{
    const chip=$('#syncChip');
    if(!chip) return;
    const d=new Date();
    chip.textContent = `最近同步 ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  },60000);
}
document.addEventListener('DOMContentLoaded',boot);
