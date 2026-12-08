/* ============================================================
   pages-icbu.js — 国际站店铺实况（真实数据，来自 window.ICBU_DATA）
   ============================================================ */
PAGES.icbu=()=>{
  const J=window.ICBU_DATA;
  if(!J) return C.head('国际站实况','')+C.note('尚未加载国际站数据文件 icbu-data.js。','amber','⚠');
  const m=J.metrics_30d, d=J.metrics_single_day, s=J.service||{}, a=J.ads_30d||{}, o=J.order_todo_snapshot||{}, cat=J.category||{};
  const P=v=>v==null?'取不到':(v*100).toFixed(1)+'%';
  const N=v=>v==null?'取不到':F.num(v);
  const coc=v=>v==null?null:v*100;

  const head=C.head('国际站实况 · 真实数据',
    `${esc(J.meta.shop_name)} · 数据参谋截至 ${esc(J.meta.data_advisory_date)}（T-2）· 近 30 天 ${esc(J.meta.period.start_date)} ~ ${esc(J.meta.period.end_date)}`,
    `<span class="chip sync">真实数据 · 生成于 ${esc(J.meta.generated_at)}</span>`);

  const missing=(J.meta.missing_blocks||[]).length?C.note(
    `<b>本次未取到：</b>订单明细（导出超时，无文件）、商品近 30 天明细（接口返回结构冲突）、近 30 天买家数（接口未返回）。下表商品为 <b>${esc(J.single_day)} 单日</b>数据。`,'amber','⚠'):'';

  const kpi30=`<div class="grid g4 mb">
    ${C.kpi({label:'近 30 天 GMV',value:F.moneyK(m.gmv_usd),tone:'brand',sub:`支付订单 ${N(m.paid_order_cnt)} · 创建 ${N(m.created_order_cnt)}`,delta:coc(m.gmv_coc),foot:'环比上一个 30 天'})}
    ${C.kpi({label:'访客数',value:N(m.visitor_uv),sub:`店铺浏览 ${N(m.shop_pv)} · 搜索点击率 ${P(m.search_ctr)}`,foot:`搜索曝光 ${N(m.search_imps)}`})}
    ${C.kpi({label:'商机数',value:N(m.opportunity_cnt),sub:`询盘 ${N(m.inquiry_cnt)} · TM 咨询 ${N(m.tm_uv)}`,foot:`访客→商机 ${P(m.uv_to_ab_rate)} · 访客→支付 ${P(m.uv_to_pay_rate)}`})}
    ${C.kpi({label:'店铺星级',value:(m.star_level??'—')+' 星',sub:`得分 ${m.star_score??'—'} · 超越同类 ${P(m.star_cate_lv2_beat_rate)}`,tone:'blue',foot:'定制 / 现货双赛道'})}
  </div>`;

  const kpiDay=`<div class="grid g4 mb">
    ${C.kpi({label:`单日 GMV（${esc(d.date)}）`,value:F.money(d.gmv_usd),sub:`支付 ${N(d.paid_order_cnt)} 单 · 买家 ${N(d.buyer_cnt)}`})}
    ${C.kpi({label:'单日访客',value:N(d.visitor_uv),sub:`询盘 ${N(d.inquiry_cnt)} · TM ${N(d.tm_uv)}`})}
    ${C.kpi({label:'5 分钟回复率（30 天）',value:P(s.fast5min_reply_rate_30d),tone:s.fast5min_reply_rate_30d<0.6?'amber':null,sub:`首次回复率 ${P(s.first_reply_rate_30d)} · 平均 ${s.avg_reply_time_30d_h??'—'} 小时`,foot:'考核目标 ≥60%'})}
    ${C.kpi({label:'订单待办快照',value:N(o.wait_seller_ship),unit:'待发货',tone:'red',sub:`待买家付款 ${N(o.wait_buyer_payment)} · 待确认收货 ${N(o.wait_confirm_receipt)}`,foot:`IM 未读 ${N(o.im_unread)}`})}
  </div>`;

  const chMax=Math.max(...J.channels_30d.map(c=>c.uv),1);
  const chCard=C.card('流量渠道来源与转化（近 30 天）',C.table([
    {t:'渠道',f:r=>`<b>${esc(r.name)}</b>`},
    {t:'访客',align:'right',f:r=>N(r.uv)},
    {t:'占比',f:r=>`<div style="display:flex;gap:6px;align-items:center"><span style="width:70px">${C.bar(r.uv/chMax*100)}</span>${(r.uv_share_pct??0).toFixed(1)}%</div>`},
    {t:'TM',align:'right',f:r=>N(r.tm_uv)},
    {t:'询盘',align:'right',f:r=>N(r.inquiry_uv)},
    {t:'商机',align:'right',f:r=>`<b>${N(r.opportunity_cnt)}</b>`},
    {t:'商机转化',align:'right',f:r=>`<span class="${r.opp_conv_rate>=0.15?'up':''}">${P(r.opp_conv_rate)}</span>`},
    {t:'环比',align:'right',f:r=>r.coc==null?'—':`<span class="${r.coc>=0?'up':'dn'}">${(r.coc*100).toFixed(1)}%</span>`}
  ],J.channels_30d),{right:'<span class="chip">渠道访客按渠道去重，合计大于店铺访客</span>'});

  const rgMax=Math.max(...J.regions_top10.map(r=>r.uv),1);
  const rgCard=C.card('访客国家 Top 10（近 30 天）',
    J.regions_top10.map(r=>C.rankRow(r.country,r.uv,rgMax,{sub:`商机买家 ${N(r.opp_uv)}（${P(r.opp_share)}）`,right:`${N(r.uv)} · ${P(r.uv_share)}`})).join(''));

  const adCard=C.card('P4P 广告（近 30 天）',`
    ${C.statLine('花费',F.money(a.spend))}
    ${C.statLine('曝光 / 点击',N(a.imps)+' / '+N(a.clicks))}
    ${C.statLine('广告商机',N(a.opportunity_cnt)+'（询盘 '+N(a.inquiry_cnt)+' · TM '+N(a.tm_uv)+'）')}
    ${C.statLine('单个商机成本',a.opportunity_cost==null?'取不到':'$'+a.opportunity_cost)}
    ${C.statLine('广告订单',N(a.order_cnt))}
    ${C.statLine('计划',`共 ${N(a.campaign_total)} · 在投 ${N(a.campaign_online)} · 下线 ${N(a.campaign_offline)}`)}`);

  const catCard=C.card('主营类目',`
    ${C.statLine('平台类目',esc(cat.cate_zh||'—'))}
    ${C.statLine('价格带','$'+esc(cat.price_band_usd||'—'))}
    ${C.statLine('MOQ',esc(cat.moq_range||'—'))}
    ${C.statLine('在售商品',N(cat.active_product_cnt))}
    ${C.statLine('优品 / 爆品',N(cat.good_product_cnt)+' / '+N(cat.top_product_cnt))}
    ${C.statLine('近 90 天新品',N(cat.new_product_90d))}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${(cat.title_keywords||[]).map(k=>C.tag(esc(k),'brand')).join('')}</div>`);

  const lvTone={'爆品':'red','优品':'green','潜力优品':'blue','普通品':'gray'};
  const prodCard=C.card(`商品表现 · ${esc(J.single_day)} 单日成交前 20`,C.table([
    {t:'#',f:r=>r.rank},
    {t:'商品',f:r=>`<div style="max-width:340px;font-weight:600;font-size:12.5px;line-height:1.4">${esc(r.title)}</div>
      <div class="mut" style="font-size:11px;font-family:monospace">${esc(String(r.product_id))}</div>`},
    {t:'等级',f:r=>C.tag(esc(r.level),lvTone[r.level]||'gray')},
    {t:'价格 / MOQ',f:r=>`$${esc(r.price_range)}<div class="mut" style="font-size:11px">MOQ ${esc(r.moq)}</div>`},
    {t:'访客',align:'right',f:r=>N(r.visitor_uv)},
    {t:'询盘',align:'right',f:r=>N(r.inquiry_cnt)},
    {t:'成交额',align:'right',f:r=>`<b>${F.money(r.gmv_usd)}</b>`},
    {t:'30天商机',align:'right',f:r=>N(r.ab_cnt_30d)},
    {t:'P4P',f:r=>r.is_p4p==='Y'?C.tag('在投','green'):C.tag('未投','gray')}
  ],J.products_single_day),{right:`<span class="chip">全店 ${N(J.products_single_day_meta?.total_product_count)} 个商品有数据</span>`});

  return head+missing+kpi30+kpiDay+`<div class="grid g-2-1 mb">${chCard}${rgCard}</div>`+
    `<div class="grid g2 mb">${adCard}${catCard}</div>`+prodCard+
    `<div style="margin-top:14px">${C.note('本页为店铺整体数据（国际站不区分业务员），因此仅组长与管理者可见。其他页面仍为模拟数据，等小满接入后替换。','blue','ⓘ')}</div>`;
};
