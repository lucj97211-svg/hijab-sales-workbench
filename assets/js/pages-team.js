/* ============================================================
   pages-team.js — 团队（组长 / 管理者）：团队总览 / 业绩排行
   ============================================================ */

/* ---------------- 12. 团队总览 ---------------- */
PAGES.team=()=>{
  const u=API.me();
  const perf=API.performance('month');
  const totalRev=API._sum(perf,p=>p.revenue);
  const totalTarget=API._sum(perf,p=>p.target.amount);
  const d=API.dashboard('month');

  const head=C.head('团队总览',
    `${u.role==='admin'?'全团队':u.group} · ${perf.length} 名成员 · 本月`,
    `<button class="btn sm" data-act="exportTeam">导出团队报表</button>`);

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'团队回款',value:F.moneyK(totalRev),tone:'brand',sub:`目标 ${F.moneyK(totalTarget)} · 完成 ${F.pct(API._pct(totalRev,totalTarget))}`,delta:d.revenueDelta})}
    ${C.kpi({label:'团队成员',value:perf.length,unit:'人',sub:`组长 ${perf.filter(p=>p.role==='lead').length} 人`})}
    ${C.kpi({label:'团队极速回复率',value:F.pct(API._avg(perf,p=>p.replyRate)),tone:API._avg(perf,p=>p.replyRate)<60?'amber':null,sub:'目标 ≥60%'})}
    ${C.kpi({label:'团队售后',value:API._sum(perf,p=>p.afterSale),unit:'单',sub:'每单扣 5 分'})}
  </div>`;

  const rankCard=C.card('成员业绩矩阵',C.table([
    {t:'#',f:(r,i)=>`<b>${i+1}</b>`},
    {t:'成员',f:r=>`<div style="display:flex;gap:8px;align-items:center">${C.avatar(r.name,26)}
      <div><div style="font-weight:650">${esc(r.name)}</div>
      <div class="mut" style="font-size:11px">${esc(r.title)}</div></div></div>`},
    {t:'回款',align:'right',f:r=>`<b>${F.money(r.revenue)}</b>`},
    {t:'完成率',align:'right',f:r=>`<span class="${r.amountRate>=100?'up':r.amountRate>=70?'flat':'dn'}">${F.pct(r.amountRate,0)}</span>`},
    {t:'订单',align:'right',f:r=>r.orders},
    {t:'新客',align:'right',f:r=>r.newCust},
    {t:'回复率',align:'right',f:r=>`<span class="${r.replyRate>=60?'up':'dn'}">${F.pct(r.replyRate,0)}</span>`},
    {t:'样品',align:'right',f:r=>r.samples},
    {t:'赢单率',align:'right',f:r=>F.pct(r.winRate,0)},
    {t:'售后',align:'right',f:r=>r.afterSale?`<span class="dn">${r.afterSale}</span>`:'—'},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="memberDetail" data-id="${r.id}">详情</button>`}
  ],perf,{empty:'暂无成员数据'}),{right:'<span class="chip">按回款完成率排序</span>'});

  const healthCard=C.card('团队风险看板',`
    ${C.statLine('逾期未发货订单',d.alerts.overdueShip+' 单',d.alerts.overdueShip?'dn':'')}
    ${C.statLine('逾期未回款',F.money(d.alerts.overduePayAmount)+`（${d.alerts.overduePay} 笔）`,d.alerts.overduePay?'dn':'')}
    ${C.statLine('超时商机',d.alerts.stuckOpp+' 个',d.alerts.stuckOpp?'dn':'')}
    ${C.statLine('逾期未跟进',d.alerts.dueFollow+' 个',d.alerts.dueFollow?'dn':'')}
    ${C.statLine('未结案售后',d.alerts.openAfterSale+' 单',d.alerts.openAfterSale?'dn':'')}
    <div style="margin-top:10px">${C.note('主管建议：先处理逾期待发货与逾期回款，这两项直接影响店铺履约分与资金周转。','amber','⚡')}</div>`);

  const tierCard=C.card('成员梯队分布',
    `<div class="grid g2" style="gap:10px">
      ${[['S 级 标杆（≥90 分）',perf.filter(p=>p.amountRate>=100),'#15803d'],
         ['A 级 达标（70~89）',perf.filter(p=>p.amountRate>=70&&p.amountRate<100),'#2563eb'],
         ['B 级 待跟进（50~69）',perf.filter(p=>p.amountRate>=50&&p.amountRate<70),'#d97706'],
         ['C 级 需辅导（<50）',perf.filter(p=>p.amountRate<50),'#dc2626']].map(([l,arr,c])=>`
        <div style="border:1px solid var(--line);border-radius:10px;padding:11px 13px;background:#fafbfd">
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:12.5px">
            <span>${l}</span><span style="color:${c}">${arr.length} 人</span></div>
          <div style="margin-top:7px">${C.bar(API._pct(arr.length,perf.length||1),c==='#15803d'?'green':c==='#2563eb'?'blue':c==='#d97706'?'amber':'red')}</div>
          <div class="mut" style="margin-top:6px;font-size:11.5px">${arr.map(p=>p.name).join('、')||'—'}</div>
        </div>`).join('')}
    </div>`);

  return head+kpi+rankCard+`<div class="grid g2" style="margin-top:14px">${healthCard}${tierCard}</div>`;
};

/* ---------------- 13. 业绩排行 ---------------- */
PAGES.rank=()=>{
  const perf=API.performance('month');
  const metrics=[
    {k:'amountRate',label:'回款完成率'},
    {k:'orderRate',label:'订单完成率'},
    {k:'replyRate',label:'极速回复率'},
    {k:'winRate',label:'赢单率'},
    {k:'newCustRate',label:'新客完成率'}
  ];
  const cur=STATE.filter.rankMetric||'amountRate';
  const m=metrics.find(x=>x.k===cur);
  const sorted=perf.slice().sort((a,b)=>b[cur]-a[cur]);
  const max=Math.max(...sorted.map(p=>p[cur]),1);

  const head=C.head('业绩排行榜','按不同指标排名，便于发现短板与标杆',
    `<button class="btn sm" data-act="exportTeam">导出</button>`);

  const seg=`<div class="toolbar"><label>排名指标</label>
    ${C.pills(metrics.map(x=>x.label),m.label,'fRank')}</div>`;

  const podium=sorted.slice(0,3).map((p,i)=>{
    const medal=['🥇','🥈','🥉'][i];
    return `<div class="card pad" style="text-align:center;border-color:${i===0?'#fde68a':'var(--line)'};
      background:${i===0?'#fffbeb':'#fff'}">
      <div style="font-size:22px">${medal}</div>
      <div style="margin:6px 0 2px">${C.avatar(p.name,38)}</div>
      <div style="font-weight:800;font-size:14px">${esc(p.name)}</div>
      <div class="mut" style="font-size:11.5px">${esc(p.title)}</div>
      <div style="font-size:20px;font-weight:800;margin-top:8px;letter-spacing:-.5px">${p[cur]>=1000?F.moneyK(p[cur]):F.pct(p[cur],0)}</div>
      <div class="mut" style="font-size:11.5px">${m.label}</div>
    </div>`;
  }).join('');

  const list=C.card(`${m.label}排行`,
    sorted.map((p,i)=>C.rankRow(p.name,p[cur],max,{
      sub:`${p.title} · 回款 ${F.moneyK(p.revenue)}`,
      color:i===0?'#15803d':'#0f766e',
      right:F.pct(p[cur],0)
    })).join(''),{right:'<span class="chip">'+sorted.length+' 人</span>'});

  const matrix=C.card('多维对比',C.table([
    {t:'成员',f:r=>`<b>${esc(r.name)}</b>`},
    ...metrics.map(mt=>({t:mt.label,align:'right',f:r=>`<span class="${r[mt.k]>=100?'up':r[mt.k]>=70?'flat':'dn'}">${F.pct(r[mt.k],0)}</span>`})),
    {t:'综合',align:'right',f:r=>{const avg=API._avg(metrics,mt=>Math.min(r[mt.k],120));
      return `<b class="${avg>=100?'up':avg>=70?'flat':'dn'}">${F.pct(avg,0)}</b>`}}
  ],sorted),{right:'<span class="chip">综合 = 各指标达成率均值</span>'});

  return head+seg+`<div class="grid g3 mb">${podium}</div>`+`<div class="grid g2 mb">${list}
    ${C.card('排行说明',`
      ${C.note('回款完成率 = 本月回款 ÷ 月度目标（封顶 120%）。','blue','ⓘ')}
      ${C.note('极速回复率 = 5 分钟内首响会话 ÷ 全部会话，目标 ≥60%。','blue','ⓘ')}
      ${C.note('赢单率 = 赢单数 ÷（赢单 + 丢单），反映商机质量与推进能力。','blue','ⓘ')}
      ${C.note('售后按每单扣 5 分计，扣完为止；排除案件撤销、无忧退货、极速退款。','amber','⚠')}`)}</div>`+matrix;
};
