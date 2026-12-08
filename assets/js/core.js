/* ============================================================
   core.js — 路由 / 布局 / 通用组件 / 轻量图表
   ============================================================ */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ---------- 格式化 ---------- */
const F={
  money:(n,cur='$')=>cur+(Math.round(n)||0).toLocaleString('en-US'),
  moneyK:n=> n>=1e6? '$'+(n/1e6).toFixed(2)+'M' : n>=1e4? '$'+(n/1e3).toFixed(1)+'K' : '$'+Math.round(n).toLocaleString(),
  pct:(n,d=1)=>(isFinite(n)?n:0).toFixed(d)+'%',
  num:n=>(Math.round(n)||0).toLocaleString('en-US'),
  date:iso=>{if(!iso)return '—';const d=new Date(iso);return `${d.getMonth()+1}/${d.getDate()}`},
  dateFull:iso=>{if(!iso)return '—';const d=new Date(iso);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`},
  dt:iso=>{if(!iso)return '—';const d=new Date(iso);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`},
  ago:iso=>{if(!iso)return '—';const s=(Date.now()-new Date(iso))/1000;
    if(s<60)return '刚刚';if(s<3600)return Math.floor(s/60)+' 分钟前';
    if(s<86400)return Math.floor(s/3600)+' 小时前';
    const d=Math.floor(s/86400);return d===1?'昨天':d+' 天前'},
  left:iso=>{if(!iso)return '—';const d=Math.round((new Date(iso)-Date.now())/864e5);
    return d>0?`剩 ${d} 天`: d===0?'今天到期': `已逾期 ${-d} 天`},
  dur:sec=>{if(sec==null)return '—';if(sec<60)return sec+' 秒';if(sec<3600)return Math.floor(sec/60)+' 分 '+(sec%60)+' 秒';return (sec/3600).toFixed(1)+' 小时'},
  initial:s=>(s||'?').trim().charAt(0).toUpperCase()
};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg,type){
  const t=$('#toast'); t.textContent=msg;
  t.style.background= type==='err'?'#b91c1c': type==='ok'?'#15803d':'#0f172a';
  t.classList.add('on'); clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('on'),2200);
}

/* ---------- 抽屉 ---------- */
function openDrawer(title,html){
  $('#drawerTitle').textContent=title;
  $('#drawerBody').innerHTML=html;
  $('#drawerWrap').classList.add('on');
}
function closeDrawer(){ $('#drawerWrap').classList.remove('on'); }

/* ---------- 导航定义（含权限） ---------- */
const NAV=[
  {g:'我的工作'},
  {id:'cockpit', ic:'◎', t:'今日驾驶舱', page:'cockpit'},
  {id:'inquiry', ic:'✉', t:'询盘中心', page:'inquiry', badge:'inquiryUnreplied'},
  {id:'customer',ic:'👤', t:'客户与跟进', page:'customer', badge:'dueFollow'},
  {id:'opp',     ic:'◈', t:'商机漏斗', page:'opp', badge:'stuckOpp'},
  {id:'order',   ic:'📦', t:'订单与收款', page:'order', badge:'overdueOrder'},
  {id:'sample',  ic:'✂', t:'样品与报价', page:'sample'},
  {id:'aftersale',ic:'🛡', t:'售后与回访', page:'aftersale', badge:'openAS'},
  {id:'target',  ic:'◉', t:'目标与业绩', page:'target'},
  {g:'市场洞察'},
  {id:'market',  ic:'🌍', t:'国家与市场', page:'market'},
  {id:'product', ic:'🧵', t:'产品热度', page:'product'},
  {id:'calendar',ic:'🌙', t:'节庆日历', page:'calendar'},
  {g:'团队（管理者）', roles:['lead','admin']},
  {id:'icbu',    ic:'★', t:'国际站实况', page:'icbu', roles:['lead','admin']},
  {id:'team',    ic:'👥', t:'团队总览', page:'team', roles:['lead','admin']},
  {id:'rank',    ic:'🏆', t:'业绩排行', page:'rank', roles:['lead','admin']},
  {g:'效率工具'},
  {id:'report',  ic:'▤', t:'数据报表', page:'report'},
  {id:'ai',      ic:'✦', t:'AI 行动助手', page:'ai'},
  {id:'msg',     ic:'🔔', t:'消息中心', page:'msg', badge:'unread'},
  {id:'task',    ic:'✓', t:'日程任务', page:'task'},
  {id:'setting', ic:'⚙', t:'权限与同步', page:'setting'}
];

const PAGES={};   // 由 pages-*.js 注册

let STATE={ route:'cockpit', params:{}, filter:{} };

function badgeCount(key){
  const d=API.dashboard('month');
  const f=API.followupStats();
  const map={
    inquiryUnreplied: API.inquiries({status:'未回复'}).length,
    dueFollow:f.overdue,
    stuckOpp:d.alerts.stuckOpp,
    overdueOrder:d.alerts.overdueShip,
    openAS:d.alerts.openAfterSale,
    unread:API.unreadCount()
  };
  return map[key]||0;
}

function renderNav(){
  const u=API.me();
  const nav=$('#nav');
  nav.innerHTML=NAV.map(item=>{
    if(item.g) return `<div class="grp">${item.g}</div>`;
    if(item.roles && !item.roles.includes(u.role)) return '';
    const b=item.badge? badgeCount(item.badge):0;
    return `<a href="#${item.id}" data-route="${item.id}" class="${STATE.route===item.id?'on':''}">
      <span class="ic">${item.ic}</span><span>${item.t}</span>
      ${b>0?`<span class="badge ${item.badge==='unread'?'n':''}">${b>99?'99+':b}</span>`:''}
    </a>`;
  }).join('');
}

/* ---------- 路由 ---------- */
function parseHash(){
  const h=(location.hash||'#cockpit').slice(1);
  const [route,qs]=h.split('?');
  const params={};
  (qs||'').split('&').filter(Boolean).forEach(kv=>{const [k,v]=kv.split('=');params[k]=decodeURIComponent(v||'')});
  return {route:route||'cockpit',params};
}
function go(route,params={}){
  const q=Object.entries(params).map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&');
  location.hash='#'+route+(q?'?'+q:'');
}
function router(){
  const {route,params}=parseHash();
  const item=NAV.find(n=>n.id===route&&!n.g);
  const u=API.me();
  if(!item || (item.roles&&!item.roles.includes(u.role))) { go('cockpit'); return; }
  STATE.route=route; STATE.params=params;
  renderNav();
  const page=PAGES[item.page];
  const view=$('#view');
  $('#pageTitle').textContent=item.t;
  if(!page){ view.innerHTML=`<div class="empty"><span class="em">◌</span>页面「${item.t}」建设中</div>`; return; }
  try{
    view.innerHTML='';
    const el=page({params,route});
    view.innerHTML=el;
    if(window.__afterRender) { window.__afterRender(); window.__afterRender=null; }
    bindDelegates();
  }catch(e){
    console.error(e);
    view.innerHTML=`<div class="note red"><b>页面渲染出错：</b>${esc(e.message)}</div>`;
  }
  document.body.classList.remove('menu');
  window.scrollTo({top:0});
}

/* ---------- 事件委托（复制/抽屉/操作按钮） ---------- */
const ACTIONS={};
function bindDelegates(){
  const v=$('#view');
  v.onclick=(e)=>{
    const cp=e.target.closest('[data-copy]');
    if(cp){ const txt=cp.getAttribute('data-copy');
      navigator.clipboard?.writeText(txt).then(()=>toast('已复制','ok')).catch(()=>toast('复制失败','err')); return; }
    const act=e.target.closest('[data-act]');
    if(act){ const fn=ACTIONS[act.getAttribute('data-act')];
      if(fn){ fn(act.dataset,act); } else { /* 未注册 */ } return; }
  };
}

/* ============================================================
   组件
   ============================================================ */
const C={
  head(title,sub,right=''){
    return `<div class="phead"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div><div class="sp">${right}</div></div>`;
  },
  kpi(o){
    const cls=o.tone?('is-'+o.tone):'';
    const delta=o.delta!=null? `<span class="${o.delta>=0?'up':'dn'}">${o.delta>=0?'▲':'▼'} ${Math.abs(o.delta).toFixed(1)}%</span>`:'';
    return `<div class="kpi ${cls}">
      <div class="k-t">${o.label}${o.hint?`<span class="mut" title="${esc(o.hint)}">ⓘ</span>`:''}</div>
      <div class="k-v">${o.value}${o.unit?`<span class="unit">${o.unit}</span>`:''}</div>
      <div class="k-s">${o.sub||''} ${delta}</div>
      ${o.foot?`<div class="k-f">${o.foot}</div>`:''}
    </div>`;
  },
  card(title,body,{sub='',right='',flush=false,pad=false}={}){
    return `<section class="card">
      ${title?`<div class="card-h"><h3>${title}</h3>${sub?`<span class="sub">${sub}</span>`:''}<div class="right">${right}</div></div>`:''}
      <div class="card-b ${flush?'flush':''}${pad?'':''}">${body}</div>
    </section>`;
  },
  tag(text,tone='gray'){ return `<span class="tag t-${tone}">${text}</span>`; },
  bar(pctVal,tone=''){
    const w=Math.max(0,Math.min(100,pctVal||0));
    return `<div class="bar"><i class="${tone}" style="width:${w}%"></i></div>`;
  },
  empty(text='暂无数据'){ return `<div class="empty"><span class="em">◌</span>${text}</div>`; },
  note(text,tone='blue',icon='ⓘ'){ return `<div class="note ${tone}"><span>${icon}</span><div>${text}</div></div>`; },
  seg(options,current,actName){
    return `<div class="seg">${options.map(o=>`<span class="${o===current?'on':''}" data-act="${actName}" data-v="${esc(o)}">${esc(o)}</span>`).join('')}</div>`;
  },
  pills(options,current,actName,{all=null}={}){
    const list=all?[{v:'',l:all},...options.map(o=>({v:o,l:o}))]:options.map(o=>({v:o,l:o}));
    return `<div class="pills">${list.map(o=>`<span class="pill ${o.v===current?'on':''}" data-act="${actName}" data-v="${esc(o.v)}">${esc(o.l)}</span>`).join('')}</div>`;
  },
  toolbar(label,inner){ return `<div class="toolbar"><label>${label}</label>${inner}</div>`; },

  /* 表格：cols=[{t,w,align,f(row)}] */
  table(cols,rows,{empty='暂无数据',rowAct=null,rowClass=null}={}){
    if(!rows||!rows.length) return C.empty(empty);
    return `<div class="tbw"><table class="tb"><thead><tr>
      ${cols.map(c=>`<th style="${c.w?`width:${c.w}`:''}${c.align?`;text-align:${c.align}`:''}">${c.t}</th>`).join('')}
    </tr></thead><tbody>
      ${rows.map((r,i)=>`<tr ${rowAct?`data-act="${rowAct}" data-id="${esc(r.id||r._id||i)}" style="cursor:pointer"`:''} class="${rowClass?rowClass(r):''}">
        ${cols.map(c=>`<td style="${c.align?`text-align:${c.align}`:''}">${c.f?c.f(r,i):''}</td>`).join('')}
      </tr>`).join('')}
    </tbody></table></div>`;
  },

  /* 柱状图（SVG） */
  barsSVG(data,{h=110,color='#0f766e',labels=true,max=null}={}){
    if(!data.length) return C.empty();
    const mx=max||Math.max(...data.map(d=>d.v),1);
    const bw=100/data.length;
    return `<svg class="spark" viewBox="0 0 100 ${h/2}" preserveAspectRatio="none" style="height:${h}px">
      ${data.map((d,i)=>{
        const bh=(d.v/mx)*(h/2-14);
        return `<rect x="${i*bw+bw*0.18}" y="${(h/2-14-bh)}" width="${bw*0.64}" height="${bh}" rx="1.2"
          fill="${d.c||color}" opacity="${d.dim?0.35:1}"></rect>`;
      }).join('')}
      ${labels?data.map((d,i)=>`<text x="${i*bw+bw/2}" y="${h/2-2}" font-size="4.2" fill="#94a3b8" text-anchor="middle">${esc(d.l||'')}</text>`).join(''):''}
    </svg>`;
  },
  /* 折线（SVG） */
  lineSVG(vals,{h=90,color='#0f766e',fill=true}={}){
    if(vals.length<2) return C.empty();
    const mx=Math.max(...vals,1), mn=Math.min(...vals,0);
    const W=100,H=h/2,pad=6;
    const pts=vals.map((v,i)=>{
      const x=i*(W/(vals.length-1));
      const y=H-pad-((v-mn)/((mx-mn)||1))*(H-pad*2);
      return [x,y];
    });
    const path=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
    const area=path+` L ${W} ${H} L 0 ${H} Z`;
    return `<svg class="spark" viewBox="0 0 100 ${H}" preserveAspectRatio="none" style="height:${h}px">
      ${fill?`<path d="${area}" fill="${color}" opacity=".08"></path>`:''}
      <path d="${path}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"></path>
      ${pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r=".9" fill="${color}"></circle>`).join('')}
    </svg>`;
  },
  /* 环形 */
  donut(parts,{size=118,thick=13,centerTop='',centerSub=''}={}){
    const total=parts.reduce((s,p)=>s+p.v,0)||1;
    const r=(size/2)-thick/2-1, cx=size/2, cy=size/2, C2=2*Math.PI*r;
    let off=0;
    const arcs=parts.map(p=>{
      const len=(p.v/total)*C2;
      const el=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.c}" stroke-width="${thick}"
        stroke-dasharray="${len} ${C2-len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"
        stroke-linecap="butt"></circle>`;
      off+=len; return el;
    }).join('');
    return `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="position:relative;width:${size}px;height:${size}px;flex:none">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#eef2f7" stroke-width="${thick}"></circle>
          ${arcs}
        </svg>
        <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;line-height:1.15">
          <div><div style="font-size:17px;font-weight:800">${centerTop}</div>
          <div style="font-size:10.5px;color:#94a3b8">${centerSub}</div></div>
        </div>
      </div>
      <div class="legend" style="flex-direction:column;gap:6px">
        ${parts.map(p=>`<span><i style="background:${p.c}"></i>${esc(p.l)} <b style="margin-left:4px">${p.v}</b>
          <span class="mut">${((p.v/total)*100).toFixed(0)}%</span></span>`).join('')}
      </div>
    </div>`;
  },
  /* 横条排行 */
  rankRow(label,value,max,{sub='',color='#0f766e',right=''}={}){
    return `<div style="display:grid;grid-template-columns:minmax(80px,1.1fr) 2fr auto;gap:10px;align-items:center;margin-bottom:9px">
      <div style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(label)}
        ${sub?`<div class="mut" style="font-size:11px">${esc(sub)}</div>`:''}</div>
      <div class="bar"><i style="width:${Math.min(100,(value/(max||1))*100)}%;background:${color}"></i></div>
      <div style="font-size:12.5px;font-weight:700;min-width:52px;text-align:right">${right||value}</div>
    </div>`;
  },
  /* 客户头像 */
  avatar(name,size=30){
    const colors=['#0f766e','#2563eb','#7c3aed','#d97706','#dc2626','#0891b2','#4f46e5','#be185d'];
    let h=0; for(const ch of (name||'?')) h=(h*31+ch.charCodeAt(0))%colors.length;
    return `<span style="width:${size}px;height:${size}px;border-radius:8px;background:${colors[h]}1a;color:${colors[h]};
      display:inline-grid;place-items:center;font-weight:800;font-size:${size*0.4}px;flex:none">${esc(F.initial(name))}</span>`;
  },
  statLine(label,value,{tone=''}={}){
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--line2);font-size:12.5px">
      <span class="mut">${label}</span><b class="${tone}" style="text-align:right">${value}</b></div>`;
  },
  progressRing(pct,label){ return C.donut([{v:Math.min(100,pct||0),c:'#0f766e'},{v:100-Math.min(100,pct||0),c:'#eef2f7'}],
    {size:96,thick:11,centerTop:Math.round(pct||0)+'%',centerSub:label}); }
};

/* ---------- 阶段徽标色 ---------- */
const STAGE_TONE={'初步接洽':'gray','需求确认':'blue','已报价':'violet','样品阶段':'amber','商务谈判':'brand',
  '赢单':'green','丢单':'red','已成交':'green','复购客户':'brand','沉睡':'gray'};
const LEVEL_TONE={A:'green',B:'blue',C:'amber',D:'gray'};
const STATUS_TONE={'待付款':'amber','待发货':'blue','已发货':'violet','已完成':'green','已取消':'gray',
  '已回款':'green','待回款':'amber','逾期未回款':'red','处理中':'amber','已解决':'green','升级投诉':'red',
  '待确认':'amber','已确认':'green','已转订单':'brand','已失效':'gray',
  '待寄出':'amber','在途':'blue','已签收':'violet','已反馈':'brand','已转大货':'green','无反馈':'gray',
  '未回复':'red','已回复待跟进':'blue','已关闭':'gray'};
