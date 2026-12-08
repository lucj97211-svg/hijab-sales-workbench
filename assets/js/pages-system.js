/* ============================================================
   pages-system.js — 报表 / AI 助手 / 消息 / 任务 / 权限与同步
   ============================================================ */

/* ---------------- 14. 数据报表 ---------------- */
PAGES.report=()=>{
  const rg=STATE.filter.reportRange||'month';
  const d=API.dashboard(rg);
  const perf=API.performance(rg);
  const cs=API.countryStats(rg);
  const heat=API.productHeat();
  const isLead=API.can('lead');

  const head=C.head('数据报表','支持按周期汇总 · 可导出',
    `<button class="btn sm" data-act="exportReport">导出 CSV</button>
     <button class="btn primary sm" data-act="printReport">打印 / PDF</button>`);

  const seg=`<div class="toolbar"><label>周期</label>
    ${C.pills(['近 7 天','近 30 天','本月','本季'],reportLabel(rg),'fReportRange')}</div>`;

  const sumCard=C.card('经营摘要',`
    <table class="tb compact">
      <tr><td>回款金额</td><td class="num strong">${F.money(d.revenue)}</td><td class="num">${d.revenueDelta>=0?'<span class="up">▲':'<span class="dn">▼'} ${Math.abs(d.revenueDelta).toFixed(1)}%</span></td></tr>
      <tr><td>订单数</td><td class="num strong">${d.orderCount}</td><td class="num mut">客单 ${F.money(d.avgOrderValue)}</td></tr>
      <tr><td>询盘数</td><td class="num strong">${d.inquiryCount}</td><td class="num">SLA ${F.pct(d.replySla.rate,0)}</td></tr>
      <tr><td>新增客户</td><td class="num strong">${d.newCustomers}</td><td class="num mut">活跃 ${d.activeCustomers}</td></tr>
      <tr><td>商机在途</td><td class="num strong">${F.money(d.oppPipeline)}</td><td class="num">赢单率 ${F.pct(d.winRate,0)}</td></tr>
      <tr><td>逾期未回款</td><td class="num strong dn">${F.money(d.alerts.overduePayAmount)}</td><td class="num mut">${d.alerts.overduePay} 笔</td></tr>
    </table>`);

  const trendCard=C.card('回款趋势',C.barsSVG(monthlyRevenue(6).map(m=>({l:m.l,v:m.v})),{h:120}));

  const countryCard=C.card('国家贡献',C.table([
    {t:'国家',f:r=>`<b>${esc(r.n)}</b>`},
    {t:'客户',align:'right',f:r=>r.customers},
    {t:'回款',align:'right',f:r=>F.moneyK(r.revenue)},
    {t:'占比',f:r=>C.bar(API._pct(r.revenue,cs[0]?.revenue||1))}
  ],cs.slice(0,8)));

  const prodCard=C.card('产品贡献',C.table([
    {t:'产品',f:r=>`<span style="font-size:12.5px">${esc(r.name)}</span>`},
    {t:'单量',align:'right',f:r=>r.orderCount},
    {t:'成交额',align:'right',f:r=>F.moneyK(r.orderAmount)}
  ],heat.slice(0,8)));

  const teamCard=isLead?C.card('成员贡献',C.table([
    {t:'成员',f:r=>`<b>${esc(r.name)}</b>`},
    {t:'回款',align:'right',f:r=>F.money(r.revenue)},
    {t:'订单',align:'right',f:r=>r.orders},
    {t:'完成率',align:'right',f:r=>F.pct(r.amountRate,0)}
  ],perf)):'';

  return head+seg+`<div class="grid g2 mb">${sumCard}${trendCard}</div>
    <div class="grid g2 mb">${countryCard}${prodCard}</div>${teamCard}
    <div class="note blue" style="margin-top:4px"><span>ⓘ</span><div>
      导出的 CSV 仅包含当前账号可见范围的数据；管理者导出为全团队。</div></div>`;
};
function reportLabel(k){return {'7d':'近 7 天','30d':'近 30 天','month':'本月','quarter':'本季'}[k]||'本月'}

/* ---------------- 15. AI 行动助手 ---------------- */
PAGES.ai=()=>{
  const u=API.me();
  const stuck=API.stuckOpportunities().slice(0,3);
  const fu=API.followups({overdue:true}).slice(0,3);
  const od=API.overdueOrders().slice(0,3);
  const duePay=API.payments({overdue:true}).slice(0,3);
  const reorder=API.customers({reorder:true}).slice(0,3);

  const head=C.head('AI 行动助手','基于客户阶段、卡点与历史行为生成下一步建议',
    `<span class="chip">规则引擎演示 · 可接大模型</span>`);

  const block=(title,desc,items)=>`
    <section class="card mb"><div class="card-h"><h3>${title}</h3><span class="sub">${desc}</span></div>
    <div class="card-b">${items.length?items.map(i=>`
      <div class="item">
        <span class="ic" style="background:${i.bg||'#f0fdfa'};color:${i.fg||'#0f766e'}">${i.ic||'✦'}</span>
        <div class="bd"><div class="hd">${i.title}</div>
          <div class="tx">${i.why}</div>
          <div style="margin-top:6px;background:#f8fafc;border:1px solid var(--line2);border-radius:8px;padding:8px 10px;font-size:12.5px">
            <b style="color:var(--brand-d)">下一步：</b>${i.next}</div>
          <div style="margin-top:7px;display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn sm" data-act="aiScript" data-cid="${i.cid||''}" data-scene="${i.scene||''}">生成话术</button>
            ${i.cid?`<button class="btn sm" data-act="customerDetail" data-id="${i.cid}">查看客户</button>`:''}
            ${i.extra||''}
          </div>
        </div>
      </div>`).join(''):C.empty('暂无建议')}</div></section>`;

  const stuckItems=stuck.map(o=>{
    const c=API.customer(o.customerId);
    return {ic:'◈',bg:'#f5f3ff',fg:'#6d28d9',cid:o.customerId,scene:'卡点突破',
      title:`${esc(c?.name||'—')} · ${o.stage} · 停留 ${o.stayDays} 天`,
      why:`卡点：${esc(o.stuckReason||'未记录')} · 金额 $${Math.round(o.amount).toLocaleString()} · 概率 ${o.probability}%`,
      next:suggestForStuck(o)};
  });

  const fuItems=fu.map(f=>{
    const c=API.customer(f.customerId);
    return {ic:'!',bg:'#fef2f2',fg:'#b91c1c',cid:f.customerId,scene:'逾期跟进',
      title:`${esc(c?.name||'—')} · ${esc(f.type)}`,
      why:`计划 ${F.dateFull(f.dueAt)}，已${F.left(f.dueAt)}，优先级 ${f.priority}`,
      next:`今日内完成${f.type}：${esc(f.note)}；完成后立即约下一次沟通时间。`};
  });

  const odItems=od.map(o=>{
    const c=API.customer(o.customerId);
    return {ic:'⏰',bg:'#fef2f2',fg:'#b91c1c',cid:o.customerId,scene:'交期沟通',
      title:`${o.id} 逾期 ${o.overdueDays} 天未发货`,
      why:`客户 ${esc(c?.name||'—')} · ${esc(o.incoterm)} · 金额 ${F.money(o.amount)}`,
      next:'主动告知新交期与补偿方案（如免运费/下单选抵扣），避免差评与纠纷。'};
  });

  const payItems=duePay.map(p=>{
    const c=API.customer(p.customerId);
    return {ic:'$',bg:'#fffbeb',fg:'#b45309',cid:p.customerId,scene:'催款',
      title:`${esc(c?.name||'—')} · 逾期 ${p.overdueDays} 天未回款`,
      why:`金额 ${F.money(p.amount)} · ${esc(p.method)} · 到期 ${F.dateFull(p.dueAt)}`,
      next:'发送信保订单草稿链接 + 明确「今日付款可保证节前发出」的时间锚点。'};
  });

  const reItems=reorder.map(c=>{
    const r=API.reorderState(c);
    return {ic:'↻',bg:'#f0fdfa',fg:'#0f766e',cid:c.id,scene:'复购唤醒',
      title:`${esc(c.name)} · ${r.text}`,
      why:`上次下单 ${F.ago(c.lastOrderAt)} · 复购周期 ${c.cycleDays} 天 · 累计 ${F.moneyK(c.totalAmount)}`,
      next:'发送 3~5 个新色实拍 + 复购专属阶梯价，附同国成交案例增强信任。'};
  });

  return head+
    block('成交卡点突破','按阶段停留与卡点原因生成',stuckItems)+
    block('逾期跟进补救','今日必须收口的动作',fuItems)+
    block('交期风险沟通','优先止损，防止纠纷',odItems)+
    block('回款催收','影响现金流与履约分',payItems)+
    block('复购唤醒','提升复购率与客单',reItems)+
    C.card('话术库（可直接复制）',
      DB.SCRIPTS.map((s,i)=>`<div class="script-block">
        <b>${esc(s.t)} <span class="tag t-gray">${s.lang.toUpperCase()}</span></b>
        <button class="btn sm cp" data-copy="${esc(s.body).replace(/"/g,'&quot;')}">复制</button>
        <pre>${esc(s.body)}</pre></div>`).join(''),
      {right:'<span class="chip">可在客户详情中自动填充变量</span>'});
};

/* ---------------- 16. 消息中心 ---------------- */
PAGES.msg=()=>{
  const f=STATE.filter.msg||{};
  const list=API.messages(f);
  const unread=API.unreadCount();

  const head=C.head('消息中心',`未读 ${unread} 条 · 按优先级排序`,
    `<button class="btn sm" data-act="markAllRead">全部标为已读</button>`);

  const filters=`<div class="toolbar"><label>类型</label>
    ${C.pills(['商机超时','付款逾期','交期预警','新询盘','售后升级','团队提醒','系统同步'],f.type,'fMsgType',{all:'全部'})}
    <label style="margin-left:8px">状态</label>
    ${C.pills(['未读','已读'],f.read,'fMsgRead',{all:'全部'})}
  </div>`;

  const listCard=C.card('消息列表',list.length?`<div>${list.map(m=>`
    <div class="item" style="${m.read?'':'background:#fcfdff'}">
      <span class="ic" style="background:${m.level==='red'?'#fef2f2':m.level==='amber'?'#fffbeb':'#eff6ff'};
        color:${m.level==='red'?'#b91c1c':m.level==='amber'?'#b45309':'#1d4ed8'}">${m.read?'○':'●'}</span>
      <div class="bd">
        <div class="hd">${esc(m.title)} ${m.read?'':C.tag('未读','blue')}</div>
        <div class="tx">${esc(m.body)}</div>
      </div>
      <div class="rt">
        <div class="mut" style="font-size:11.5px">${F.ago(m.createdAt)}</div>
        <div style="margin-top:5px;display:flex;gap:5px;justify-content:flex-end">
          ${m.customerId?`<button class="btn sm" data-act="customerDetail" data-id="${m.customerId}">查看</button>`:''}
          ${m.read?'':`<button class="btn sm" data-act="readMsg" data-id="${m.id}">已读</button>`}
        </div>
      </div>
    </div>`).join('')}</div>`:C.empty('没有消息'));

  const ruleCard=C.card('预警规则',`
    ${[['商机超时','阶段停留 > 阈值（接洽 7 / 需求 10 / 报价 14 / 样品 12 / 谈判 10 天）','red'],
       ['付款逾期','应收日期已过且未回款','red'],
       ['交期预警','距发货日 ≤3 天仍未发货，或已逾期','red'],
       ['新询盘','首响 >180 秒 或 未回复','amber'],
       ['售后升级','工单 48 小时未结案','amber'],
       ['复购到期','距上次下单 ≥ 复购周期','blue'],
       ['节庆备货','距大货截单 ≤30 天','blue']].map(([t,d,c])=>`
      <div class="item"><span class="ic" style="background:${c==='red'?'#fef2f2':c==='amber'?'#fffbeb':'#eff6ff'};
        color:${c==='red'?'#b91c1c':c==='amber'?'#b45309':'#1d4ed8'}">⚠</span>
        <div class="bd"><div class="hd">${t}</div><div class="tx">${d}</div></div></div>`).join('')}`);

  return head+filters+`<div class="grid g-2-1">${listCard}${ruleCard}</div>`;
};

/* ---------------- 17. 日程任务 ---------------- */
PAGES.task=()=>{
  const all=API.tasks();
  const todo=all.filter(t=>!t.done);
  const done=all.filter(t=>t.done);
  const fu=API.followups();

  const head=C.head('日程任务','个人待办 · 回访计划 · 每日收口',
    `<button class="btn primary sm" data-act="addTask">+ 新建任务</button>`);

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'待办任务',value:todo.length,unit:'项',tone:'brand',sub:`已完成 ${done.length}`})}
    ${C.kpi({label:'逾期任务',value:todo.filter(t=>API._isOverdue(t.dueAt)).length,unit:'项',
      tone:todo.filter(t=>API._isOverdue(t.dueAt)).length?'red':null})}
    ${C.kpi({label:'待跟进客户',value:fu.length,unit:'个',sub:`逾期 ${API.followupStats().overdue}`})}
    ${C.kpi({label:'今日到期',value:all.filter(t=>new Date(t.dueAt).toDateString()===new Date().toDateString()).length,unit:'项'})}
  </div>`;

  const todoCard=C.card('待办清单',todo.length?todo.map(t=>{
    const od=API._isOverdue(t.dueAt);
    return `<div class="item">
      <span class="ic" style="background:${od?'#fef2f2':'#f1f5f9'};color:${od?'#b91c1c':'#475569'}">${t.type[0]}</span>
      <div class="bd"><div class="hd" style="${od?'color:#b91c1c':''}">${esc(t.title)}</div>
        <div class="tx">${F.dateFull(t.dueAt)} · ${esc(t.type)} · ${C.tag(t.priority,t.priority==='高'?'red':t.priority==='中'?'amber':'gray')}</div></div>
      <div class="rt"><button class="btn sm" data-act="toggleTask" data-id="${t.id}">完成</button></div>
    </div>`}).join(''):C.empty('没有待办任务'));

  const fuCard=C.card('回访计划',fu.length?fu.slice(0,8).map(f=>{
    const c=API.customer(f.customerId);const od=API._isOverdue(f.dueAt);
    return `<div class="item">
      <span class="ic" style="background:${od?'#fef2f2':'#eff6ff'};color:${od?'#b91c1c':'#1d4ed8'}">${od?'!':'✓'}</span>
      <div class="bd"><div class="hd">${esc(c?.name||'—')} ${C.tag(f.type,'gray')}</div>
        <div class="tx">${esc(f.note)} · ${F.left(f.dueAt)}</div></div>
      <div class="rt"><button class="btn sm" data-act="doneFollow" data-id="${f.id}">完成</button></div>
    </div>`}).join(''):C.empty('没有回访计划'),
    {right:`<span class="chip">${fu.length} 个</span>`});

  const doneCard=C.card('已完成',done.length?done.slice(0,8).map(t=>`
    <div class="item" style="opacity:.65">
      <span class="ic" style="background:#f0fdf4;color:#15803d">✓</span>
      <div class="bd"><div class="hd" style="text-decoration:line-through">${esc(t.title)}</div>
      <div class="tx">${F.dateFull(t.dueAt)}</div></div>
    </div>`).join(''):C.empty('暂无已完成任务'));

  return head+kpi+`<div class="grid g-2-1 mb">${todoCard}${fuCard}</div>${doneCard}`;
};

/* ---------------- 18. 权限与同步 ---------------- */
PAGES.setting=()=>{
  const u=API.me();
  const isAdmin=API.can('admin');
  if(!isAdmin) {
    return C.head('我的账号','权限与数据范围')+
      `<div class="grid g2 mb">
        ${C.card('账号信息',`
          ${C.statLine('账号',u.id)}
          ${C.statLine('姓名',u.name)}
          ${C.statLine('角色',roleName(u.role))}
          ${C.statLine('数据范围',u.scope==='all'?'全团队':u.scope==='team'?u.group:u.name+' 本人')}
          ${C.statLine('绑定店铺','Yiwu Wennuan Clothing Co., Ltd.')}`)}
        ${C.card('可见范围说明',`
          ${C.note('你只能看到 <b>归属你本人</b> 的客户、询盘、商机、订单、收款、样品与售后数据。','blue','🔒')}
          ${C.note('团队总览与业绩排行仅组长与管理者可见。','amber','⚠')}
          ${C.note('若需要查看他人数据，请联系管理者调整权限。','gray','ⓘ')}`)}
      </div>`;
  }

  const syncRows=DB.SYNC_JOBS.map(j=>[
    j.src, j.obj, j.last, j.freq, j.status, j.rows, j.err
  ]);

  const head=C.head('权限与数据同步','账号权限 · 字段映射 · 同步任务 · 异常处理');

  const roleCard=C.card('角色与数据权限',C.table([
    {t:'角色',f:r=>`<b>${r[0]}</b>`},
    {t:'数据范围',f:r=>r[1]},
    {t:'客户/询盘',f:r=>r[2]},
    {t:'订单/收款',f:r=>r[3]},
    {t:'团队/排行',f:r=>r[4]},
    {t:'配置/同步',f:r=>r[5]}
  ],[
    ['业务员 rep','仅本人','✅ 本人','✅ 本人','❌','❌'],
    ['组长 lead','本组','✅ 本组成员','✅ 本组','✅ 本组','只读'],
    ['管理者 admin','全团队','✅ 全部','✅ 全部','✅ 全部','✅ 全部']
  ]),{right:'<span class="chip">行级权限：按 owner 字段过滤</span>'});

  const userCard=C.card('账号列表',C.table([
    {t:'账号',f:r=>`<code style="font-size:12px">${r.id}</code>`},
    {t:'姓名',f:r=>r.name},
    {t:'角色',f:r=>C.tag(roleName(r.role),r.role==='admin'?'brand':r.role==='lead'?'blue':'gray')},
    {t:'数据范围',f:r=>r.scope==='all'?'全团队':r.scope==='team'?r.group:'仅本人'},
    {t:'状态',f:r=>C.tag('正常','green')}
  ],DB.USERS),{right:`<span class="chip">${DB.USERS.length} 个账号</span>`});

  const syncCard=C.card('同步任务状态',C.table([
    {t:'数据源',f:r=>`<b>${r[0]}</b>`},
    {t:'对象',f:r=>`<span style="font-size:12px">${r[1]}</span>`},
    {t:'上次同步',f:r=>`<span class="mut" style="font-size:12px">${r[2]}</span>`},
    {t:'频率',f:r=>r[3]},
    {t:'状态',f:r=>C.tag(r[4],r[4]==='成功'?'green':r[4]==='部分成功'?'amber':'red')},
    {t:'行数',align:'right',f:r=>F.num(r[5])},
    {t:'异常',align:'right',f:r=>r[6]?`<span class="dn">${r[6]}</span>`:'—'}
  ],syncRows,{empty:'暂无同步任务'}),
    {right:`<button class="btn sm" data-act="goSync">立即同步</button>`});

  const mapCard=C.card('字段映射表',C.table([
    {t:'对象',f:r=>`<b style="font-size:12px">${r.obj}</b>`},
    {t:'小满字段',f:r=>`<code style="font-size:11px;color:#475569">${r.x}</code>`},
    {t:'国际站字段',f:r=>`<code style="font-size:11px;color:#475569">${r.icbu}</code>`},
    {t:'本系统字段',f:r=>`<code style="font-size:11px;color:#0f766e">${r.field}</code>`},
    {t:'说明',f:r=>`<span class="mut" style="font-size:11.5px">${r.note}</span>`}
  ],DB.FIELD_MAP),{right:`<span class="chip">${DB.FIELD_MAP.length} 条映射</span>`});

  const errCard=C.card('异常处理队列',C.table([
    {t:'编号',f:r=>`<code style="font-size:11px">${r.id}</code>`},
    {t:'来源',f:r=>r.source},
    {t:'对象',f:r=>r.entity},
    {t:'原因',f:r=>`<span style="font-size:12px">${r.reason}</span>`},
    {t:'级别',f:r=>C.tag(r.level==='red'?'高':'中',r.level)},
    {t:'时间',f:r=>`<span class="mut" style="font-size:11.5px">${r.at}</span>`},
    {t:'',align:'right',f:r=>r.retryable?`<button class="btn sm" data-act="retrySync" data-id="${r.id}">重试</button>`:C.tag('需人工','gray')}
  ],API.syncErrors,{empty:'没有异常'}));

  const apiCard=C.card('接口配置',`
    ${C.note('当前为 <b>mock 模式</b>，使用模拟数据。填写真实凭证并把 <code>API.CONFIG.mode</code> 改为 <code>live</code> 即可切换真实接口。','blue','⚙')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:12px">
      <div style="border:1px solid var(--line);border-radius:10px;padding:12px">
        <b style="font-size:12.5px">小满 OKKI</b>
        <div class="mut" style="font-size:11.5px;margin:6px 0">baseUrl / appKey / appSecret / token</div>
        <div style="font-family:monospace;font-size:11.5px;color:#64748b">${API.CONFIG.xiaoman.baseUrl||'（未配置）'}</div>
        <div style="margin-top:8px">${C.tag('未启用','amber')}</div>
      </div>
      <div style="border:1px solid var(--line);border-radius:10px;padding:12px">
        <b style="font-size:12.5px">阿里巴巴国际站</b>
        <div class="mut" style="font-size:11.5px;margin:6px 0">baseUrl / appKey / appSecret / token</div>
        <div style="font-family:monospace;font-size:11.5px;color:#64748b">${API.CONFIG.icbu.baseUrl}</div>
        <div style="margin-top:8px">${C.tag('未启用','amber')}</div>
      </div>
    </div>`,{right:'<span class="chip">已预留适配器</span>'});

  return head+roleCard+`<div class="grid g2" style="margin-top:14px">${userCard}${apiCard}</div>`+
    `<div style="margin-top:14px">${syncCard}</div>
     <div style="margin-top:14px">${mapCard}</div>
     <div style="margin-top:14px">${errCard}</div>`;
};
function roleName(r){return {admin:'管理者',lead:'组长',rep:'业务员'}[r]||r}
