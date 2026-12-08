/* ============================================================
   pages-market.js — 市场洞察：国家与市场 / 产品热度 / 节庆日历
   ============================================================ */

/* ---------------- 9. 国家与市场 ---------------- */
PAGES.market=()=>{
  const cs=API.countryStats('month');
  const totalRev=API._sum(cs,c=>c.revenue);
  const totalCus=API._sum(cs,c=>c.customers);
  const top=cs.slice(0,6);

  const head=C.head('国家与市场分析','按国家看需求偏好、价格带、回款与响应效率');

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'覆盖国家',value:cs.filter(c=>c.customers>0).length,unit:'个',sub:'本月有客户往来'})}
    ${C.kpi({label:'本月回款',value:F.moneyK(totalRev),tone:'brand',sub:`${totalCus} 个客户`})}
    ${C.kpi({label:'Top1 市场',value:cs[0]?.n||'—',sub:`${F.moneyK(cs[0]?.revenue||0)} · 占 ${F.pct(API._pct(cs[0]?.revenue||0,totalRev),0)}`})}
    ${C.kpi({label:'高风险市场',value:cs.filter(c=>c.risk==='高').length,unit:'个',tone:'amber',sub:'付款风险需注意'})}
  </div>`;

  const barCard=C.card('本月回款国家分布',
    top.map(c=>C.rankRow(c.n,c.revenue,top[0].revenue,
      {sub:`${c.orders} 单 · 客单 ${F.money(c.aov)}`,right:F.moneyK(c.revenue)})).join(''),
    {right:'<span class="chip">Top 6</span>'});

  const mapCard=C.card('市场结构',
    C.donut(top.slice(0,5).map((c,i)=>({l:c.n,v:Math.round(c.revenue),
      c:['#0f766e','#2563eb','#7c3aed','#d97706','#0891b2'][i]})),{centerTop:F.moneyK(totalRev),centerSub:'本月回款'}));

  const tableCard=C.card('国家明细',C.table([
    {t:'国家',f:r=>`<b>${esc(r.n)}</b><div class="mut" style="font-size:11px">${esc(r.lang)}</div>`},
    {t:'客户',align:'right',f:r=>r.customers},
    {t:'询盘',align:'right',f:r=>r.inquiries},
    {t:'订单',align:'right',f:r=>r.orders},
    {t:'回款',align:'right',f:r=>`<b>${F.moneyK(r.revenue)}</b>`},
    {t:'客单价',align:'right',f:r=>F.money(r.aov)},
    {t:'SLA',align:'right',f:r=>`<span class="${r.slaRate>=80?'up':r.slaRate>=60?'flat':'dn'}">${F.pct(r.slaRate,0)}</span>`},
    {t:'转化',align:'right',f:r=>F.pct(r.winRate,0)},
    {t:'风险',f:r=>C.tag(r.risk,r.risk==='高'?'red':r.risk==='中'?'amber':'green')},
    {t:'',align:'right',f:r=>`<button class="btn sm" data-act="countryDetail" data-id="${r.c}">画像</button>`}
  ],cs,{empty:'暂无国家数据'}),{right:`<span class="chip">${cs.length} 个国家</span>`});

  return head+kpi+`<div class="grid g-2-1 mb">${barCard}${mapCard}</div>`+tableCard;
};

/* ---------------- 10. 产品热度 ---------------- */
PAGES.product=()=>{
  const heat=API.productHeat();
  const max=heat[0]?.score||1;
  const head=C.head('产品热度','询盘 × 报价 × 样品 × 成交的综合热度');

  const kpi=`<div class="grid g4 mb">
    ${C.kpi({label:'在售产品线',value:heat.length,unit:'条',sub:'面料 × 款式组合'})}
    ${C.kpi({label:'最热产品',value:heat[0]?.cat||'—',tone:'brand',sub:`${heat[0]?.inquiryCount||0} 询盘 · ${heat[0]?.orderCount||0} 单`})}
    ${C.kpi({label:'增长最快',value:heat.slice().sort((a,b)=>parseFloat(b.trend)-parseFloat(a.trend))[0]?.cat||'—',
      sub:`环比 ${heat.slice().sort((a,b)=>parseFloat(b.trend)-parseFloat(a.trend))[0]?.trend||''}`})}
    ${C.kpi({label:'总成交额',value:F.moneyK(API._sum(heat,h=>h.orderAmount)),tone:'brand',sub:'全产品线'})}
  </div>`;

  const listCard=C.card('产品热度排行',C.table([
    {t:'产品',f:r=>`<div style="font-weight:650">${esc(r.name)}</div>
      <div class="mut" style="font-size:11px">${esc(r.fabric)} · ${esc(r.spec)} · ${r.colors} 色</div>`},
    {t:'热度',f:r=>`<div style="display:flex;align-items:center;gap:7px">
      <span style="width:70px">${C.bar(API._pct(r.score,max))}</span><b>${r.score}</b></div>`},
    {t:'询盘',align:'right',f:r=>r.inquiryCount},
    {t:'报价',align:'right',f:r=>r.quoteCount},
    {t:'样品',align:'right',f:r=>r.sampleCount},
    {t:'订单',align:'right',f:r=>r.orderCount},
    {t:'成交额',align:'right',f:r=>`<b>${F.moneyK(r.orderAmount)}</b>`},
    {t:'趋势',align:'right',f:r=>`<span class="${r.trend[0]==='+'?'up':'dn'}">${r.trend}</span>`},
    {t:'价格带',align:'right',f:r=>`<span class="mut" style="font-size:12px">$${r.price[0].toFixed(2)}–${r.price[1].toFixed(2)}</span>`}
  ],heat,{empty:'暂无产品数据'}),{right:'<span class="chip">按综合热度排序</span>'});

  const colorCard=C.card('颜色热度（本季）',
    `<div class="swatches">${DB.COLORS.slice(0,8).map((c,i)=>`
      <div class="sw"><i style="background:${c[0]}"></i><p><b>${esc(c[1].split(' ')[1]||c[1])}</b><br>
      <span class="mut">热度 ${95-i*7}</span></p></div>`).join('')}</div>
    <div class="mut" style="margin-top:10px">建议备货顺序：Black → Ivory → Nude → Mocha → Sage</div>`);

  const blueCard=C.card('蓝海机会',`
    ${[['运动头巾 Sport Hijab','需求 +48%，前排竞品仅 6 家，竞争低','高'],
       ['儿童即穿头巾','复购高，竞品图片质量差','高'],
       ['医护/工作头巾','欧美医院/航空定制，客单高','中'],
       ['头巾礼盒套装','节庆客单价可提升 2~3 倍','中']].map(([t,d,l])=>`
      <div class="item"><span class="ic" style="background:#f0fdf4;color:#15803d">◆</span>
        <div class="bd"><div class="hd">${t} ${C.tag('机会 '+l,l==='高'?'green':'blue')}</div>
        <div class="tx">${d}</div></div></div>`).join('')}`);

  return head+kpi+`<div class="grid g-2-1 mb">${listCard}<div>${colorCard}</div></div>`+
    `<div class="grid g2">${blueCard}
      ${C.card('产品建议',`
        ${C.note('褶皱 Crinkle 与莫代尔增速最快（+41% / +34%），建议优先扩色与备坯布。','green','↗')}
        ${C.note('缎面 Satin 环比下滑 6%，仅保留斋月/开斋节礼盒场景，不做大货备货。','amber','↘')}
        ${C.note('运动头巾竞争最少，可作为差异化主推，配合 OEKO-TEX 与速干卖点。','blue','◆')}`)}</div>`;
};

/* ---------------- 11. 节庆日历 ---------------- */
PAGES.calendar=()=>{
  const list=DB.FESTIVALS.map(f=>{
    const dd=Math.round((new Date(f.d)-Date.now())/864e5);
    return {...f,dd};
  }).sort((a,b)=>a.dd-b.dd);

  const head=C.head('节庆与季节日历','伊斯兰节日按伊斯兰历每年提前约 10~11 天，日期为预估，需每年核对');

  const note=C.note(`<b>备货倒推规则：</b>节前 120 天上新 → 90 天打样确认 → <b>60 天大货截单</b> → 45 天最晚海运（中东 25 天 / 东南亚 12 天）。`,'brand','🌙');

  const cards=list.map(f=>{
    const nodes=[['上新',-120],['打样确认',-90],['大货截单',-60],['最晚海运',-45]];
    const hot=f.dd>0&&f.dd<90;
    return `<section class="card mb" style="${f.dd<0?'opacity:.6':''};${hot?'border-color:#fecaca':''}">
      <div class="card-h">
        <h3>${esc(f.n)}</h3>
        <span class="sub">预计 ${f.d}</span>
        <div class="right">
          ${f.dd<0?C.tag('已过','gray'):C.tag(`剩 ${f.dd} 天`,f.dd<60?'red':f.dd<120?'amber':'green')}
        </div>
      </div>
      <div class="card-b">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
          ${nodes.map(([l,off])=>{
            const nd=new Date(new Date(f.d).getTime()+off*864e5);
            const r=Math.round((nd-Date.now())/864e5);
            const tone=r<0?'#f1f5f9':r<=14?'#fef2f2':r<=45?'#fffbeb':'#f0fdf4';
            const cl=r<0?'#94a3b8':r<=14?'#b91c1c':r<=45?'#b45309':'#15803d';
            return `<div style="background:${tone};border:1px solid var(--line);border-radius:9px;padding:9px 11px">
              <div style="font-size:11.5px;color:var(--mut)">${l}</div>
              <div style="font-weight:700;font-size:13px;color:${cl}">${F.dateFull(nd)}</div>
              <div style="font-size:11px;color:${cl}">${r<0?'已过':'剩 '+r+' 天'}</div></div>`;
          }).join('')}
        </div>
        <div class="mut" style="margin-top:10px">🔥 热销：${esc(f.hot)}</div>
        <div class="mut" style="margin-top:3px">💡 ${esc(f.note)}</div>
      </div>
    </section>`;
  }).join('');

  return head+note+cards;
};
