/* ============================================================
   data.js — 模拟业务数据（确定性生成，刷新不变）
   真实接入时由 api.js 的 adapter 替换 dataSource.ready 事件
   ============================================================ */
const NOW = new Date();

/* 确定性随机 */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd = mulberry32(20261208);
const R=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const RF=(a,b,d=2)=>+(a+rnd()*(b-a)).toFixed(d);
const pick=a=>a[Math.floor(rnd()*a.length)];
const chance=p=>rnd()<p;
const shuffle=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const D=n=>{const d=new Date(NOW);d.setDate(d.getDate()+n);d.setHours(9,0,0,0);return d.toISOString()};
const H=n=>{const d=new Date(NOW);d.setHours(d.getHours()+n,0,0,0);return d.toISOString()};
const daysBetween=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
const DAY=864e5;

/* ---------------- 用户与权限 ---------------- */
const USERS=[
 {id:'admin', name:'管理者', role:'admin', title:'总经理 / 全团队', group:'管理层', scope:'all',  initials:'管', store:'both'},
 {id:'curry', name:'Curry', role:'lead', title:'业务一组组长', group:'业务一组', scope:'team', initials:'C', store:'hijab'},
 {id:'beryl', name:'Beryl', role:'lead', title:'业务三组组长', group:'业务三组', scope:'team', initials:'B', store:'hijab'},
 {id:'peri',  name:'Peri',  role:'rep',  title:'业务员', group:'业务一组', scope:'self', initials:'P', store:'hijab'},
 {id:'julie', name:'Julie', role:'rep',  title:'业务员', group:'业务三组', scope:'self', initials:'J', store:'hijab'},
 {id:'susin', name:'Susin', role:'rep',  title:'业务员', group:'业务三组', scope:'self', initials:'S', store:'hijab'},
 {id:'fleix', name:'Fleix', role:'rep',  title:'样品专员', group:'业务一组', scope:'self', initials:'F', store:'hijab'}
];
const SALES = USERS.filter(u=>u.role!=='admin');

/* ---------------- 国家市场画像 ---------------- */
const COUNTRIES=[
 {c:'SA',n:'沙特阿拉伯',w:15,lang:'阿拉伯语 / 英语',pref:['缎面','雪纺','长方巾'],price:[1.2,2.6],moq:[300,1000],buyer:'批发商 / 品牌商',ship:'海运 25 天',pay:'信保 T/T',risk:'中',note:'重视面料质感与礼盒包装，大单多，节庆前 4 个月备货'},
 {c:'ID',n:'印度尼西亚',w:14,lang:'印尼语 / 英语',pref:['雪纺','即穿','印花方巾'],price:[0.5,1.2],moq:[500,3000],buyer:'批发商 / Shopee 卖家',ship:'海运 12 天',pay:'信保 / 部分预付',risk:'低',note:'价格敏感、量大，喜欢新款快反，方巾 115×115 为主'},
 {c:'MY',n:'马来西亚',w:11,lang:'马来语 / 英语',pref:['方巾 tudung','内帽','莫代尔'],price:[0.6,1.5],moq:[200,1000],buyer:'电商卖家 / 品牌商',ship:'海运 10 天',pay:'信保',risk:'低',note:'品牌意识强，需要定制吊牌与包装'},
 {c:'AE',n:'阿联酋',w:8,lang:'阿拉伯语 / 英语',pref:['缎面','刺绣','长巾'],price:[1.3,3.0],moq:[200,800],buyer:'品牌商 / 精品店',ship:'海运 22 天 / 空运 7 天',pay:'信保 T/T',risk:'中',note:'迪拜转口贸易多，接受较高单价，看重设计'},
 {c:'GB',n:'英国',w:7,lang:'英语',pref:['jersey','运动头巾','莫代尔'],price:[1.5,3.5],moq:[50,300],buyer:'独立站 / 小品牌',ship:'空运 7 天',pay:'信保 / PayPal',risk:'低',note:'小单多、利润高，看重环保认证与尺码齐全'},
 {c:'NG',n:'尼日利亚',w:6,lang:'英语',pref:['大尺寸','亮色','蕾丝'],price:[0.5,1.0],moq:[1000,5000],buyer:'批发商',ship:'海运 40 天',pay:'信保 / 全款',risk:'高',note:'付款风险高，坚持信保或全款；色牢度要求高'},
 {c:'TR',n:'土耳其',w:5,lang:'土耳其语 / 英语',pref:['印花方巾','丝巾'],price:[1.2,3.0],moq:[300,1000],buyer:'品牌商 / 批发商',ship:'海运 30 天',pay:'T/T',risk:'中',note:'本土产能强，需拼设计与面料，价格谈判激烈'},
 {c:'EG',n:'埃及',w:4,lang:'阿拉伯语 / 英语',pref:['雪纺','黑色基础款'],price:[0.6,1.3],moq:[500,2000],buyer:'批发商',ship:'海运 20 天',pay:'信保',risk:'中',note:'基础款为主，价格敏感'},
 {c:'US',n:'美国',w:5,lang:'英语',pref:['jersey','运动头巾','儿童'],price:[1.6,3.8],moq:[50,200],buyer:'DTC 品牌 / 亚马逊卖家',ship:'空运 6 天',pay:'信保 / 卡',risk:'低',note:'小批量、要求 CPSC/成分标签，复购稳定'},
 {c:'PK',n:'巴基斯坦',w:3,lang:'英语 / 乌尔都语',pref:['雪纺','棉质'],price:[0.5,1.0],moq:[1000,5000],buyer:'批发商',ship:'海运 18 天',pay:'T/T',risk:'中',note:'价格战激烈，多为基础色'},
 {c:'FR',n:'法国',w:3,lang:'法语 / 英语',pref:['莫代尔','缎面','素色'],price:[1.8,4.0],moq:[50,300],buyer:'精品店 / 品牌',ship:'空运 7 天',pay:'信保',risk:'低',note:'重视设计与合规，小单高毛利'},
 {c:'DE',n:'德国',w:3,lang:'德语 / 英语',pref:['jersey','素色','运动'],price:[1.6,3.4],moq:[100,400],buyer:'电商 / 批发',ship:'空运 8 天',pay:'信保',risk:'低',note:'要 OEKO-TEX 认证，交期要求严格'},
 {c:'KE',n:'肯尼亚',w:2,lang:'英语',pref:['亮色','蕾丝'],price:[0.6,1.2],moq:[500,2000],buyer:'批发商',ship:'海运 30 天',pay:'T/T 预付',risk:'中',note:'增长市场，付款需谨慎'},
 {c:'CA',n:'加拿大',w:2,lang:'英语',pref:['jersey','儿童'],price:[1.6,3.4],moq:[50,200],buyer:'独立站',ship:'空运 8 天',pay:'信保',risk:'低',note:'冬季厚款需求明显'}
];
const C_MAP=Object.fromEntries(COUNTRIES.map(c=>[c.c,c]));

const PREFIX=['Al Noor','Al Salam','Nur','Aisyah','Medina','Sultan','Barakah','Zahra','Amira','Hijab House','Modest Wear','Toko Muslimah','Dubai Scarf','Lagos Fashion','Pearl','Crescent','Firdaus','Raudhah','Sakinah','Bilal','Harmony','Velvet Moon','Amani','Iman','Safa','Marwa','Zamzam','Khadija','Fatima','Yasmin','Layla','Noor','Mubarak','Rashid','Tariq','Hanan','Dina','Salma'];
const SUFFIX=['Trading Co., Ltd.','Textile Co., Ltd.','Garments','Fashion LLC','Import & Export','Collection','Wholesale','Boutique','Group','Apparel'];
const CONTACT_FIRST=['Ahmed','Mohammed','Fatima','Aisha','Nur','Siti','Aminah','Omar','Khalid','Yusuf','Layla','Mariam','Hassan','Zainab','Ibrahim','Sara','Dewi','Rina','Ayu','Bilal','Tariq','Hana'];

/* ---------------- 产品线 ---------------- */
const PRODUCTS=[
 {id:'P-CHF48',name:'Premium Chiffon Hijab 48 Colors',fabric:'雪纺 Chiffon',spec:'180×70cm / 115×115cm',price:[0.72,1.18],moq:100,colors:48,heat:96,trend:'+12%',cat:'雪纺'},
 {id:'P-JRS20',name:'Jersey Cotton Hijab Stretchy',fabric:'弹力棉 Jersey',spec:'180×80cm',price:[1.05,1.55],moq:50,colors:32,heat:88,trend:'+18%',cat:'弹力棉'},
 {id:'P-MDL10',name:'Modal Hijab Breathable Cooling',fabric:'莫代尔 Modal',spec:'175×75cm',price:[1.58,2.26],moq:50,colors:24,heat:81,trend:'+34%',cat:'莫代尔'},
 {id:'P-CRK06',name:'Crinkle Crepe Hijab Wrinkle Free',fabric:'褶皱 Crinkle',spec:'180×75cm',price:[0.88,1.36],moq:100,colors:18,heat:74,trend:'+41%',cat:'褶皱'},
 {id:'P-INS03',name:'Instant Hijab with Inner Cap',fabric:'雪纺 + 内帽',spec:'One Size',price:[1.72,2.55],moq:50,colors:20,heat:77,trend:'+22%',cat:'即穿'},
 {id:'P-SAT02',name:'Satin Silk Hijab Eid Gift Box',fabric:'缎面 Satin',spec:'180×70cm',price:[1.15,1.88],moq:50,colors:16,heat:69,trend:'-6%',cat:'缎面'},
 {id:'P-SPT01',name:'Sport Hijab Pull On Quick Dry',fabric:'运动速干',spec:'S/M/L',price:[1.28,1.98],moq:50,colors:12,heat:63,trend:'+48%',cat:'运动'},
 {id:'P-UND05',name:'Hijab Underscarf Tube Cap',fabric:'棉氨',spec:'Free Size',price:[0.42,0.78],moq:100,colors:14,heat:71,trend:'+9%',cat:'内帽'},
 {id:'P-PRY07',name:'Prayer Dress One Piece Abaya',fabric:'棉混纺',spec:'S-XXL',price:[4.4,7.6],moq:100,colors:8,heat:58,trend:'+15%',cat:'祈祷服'},
 {id:'P-KID04',name:'Kids Instant Hijab 2-10Y',fabric:'弹力棉',spec:'儿童尺码',price:[1.05,1.62],moq:100,colors:16,heat:61,trend:'+29%',cat:'儿童'}
];
const COLORS=[['#111111','Black 黑'],['#f4efe4','Ivory 象牙白'],['#c9ad8e','Nude 裸色'],['#8a6d59','Mocha 摩卡'],['#9aae88','Sage 鼠尾草'],['#1e3a5f','Navy 藏青'],['#d6a8a8','Dusty Pink 脏粉'],['#b7a4c8','Lilac 丁香紫'],['#7d1f28','Maroon 酒红'],['#e8ddc9','Sand 沙色'],['#2f4f43','Forest 墨绿'],['#3b3b46','Charcoal 炭灰']];

/* ---------------- 生成客户 ---------------- */
const LEVELS=['A','B','C','D'];
const STAGES=['初步接洽','需求确认','已报价','样品阶段','商务谈判','已成交','复购客户','沉睡'];
let cSeq=0, inSeq=0, opSeq=0, orSeq=0, pmSeq=0, smSeq=0, qtSeq=0, asSeq=0, fuSeq=0, tkSeq=0, msSeq=0;

const CUSTOMERS=[];
SALES.forEach(u=>{
  const n = u.role==='lead'?11:u.id==='fleix'?7:9;
  for(let i=0;i<n;i++){
    const co=COUNTRIES[Math.floor(rnd()*COUNTRIES.length)];
    const lvl = i<2?'A':i<5?'B':i<8?'C':'D';
    const stage = i<3?'复购客户':i<5?'已成交':pick(['已报价','样品阶段','商务谈判','需求确认','初步接洽','沉睡']);
    const created=-R(40,720);
    const cyc=pick([25,30,35,45,60,75]);
    const lastOrder = stage==='复购客户'||stage==='已成交' ? -R(5,Math.max(20,cyc*1.6)|0) : null;
    const total = lvl==='A'?R(28000,96000):lvl==='B'?R(8000,28000):lvl==='C'?R(1200,8000):R(0,1200);
    CUSTOMERS.push({
      id:'C'+(++cSeq).toString().padStart(4,'0'),
      name: PREFIX[R(0,PREFIX.length-1)]+' '+SUFFIX[R(0,SUFFIX.length-1)],
      contact: CONTACT_FIRST[R(0,CONTACT_FIRST.length-1)]+(chance(.4)?' '+pick(['Al','Bin','Binti','Van'])+' '+pick(['Saud','Ahmed','Hassan','Yusuf','Rahman']):''),
      country: co.c, owner: u.id, level: lvl, stage,
      createdAt: D(created),
      lastOrderAt: lastOrder!=null?D(lastOrder):null,
      lastContactAt: D(-R(0,lvl==='A'?9:lvl==='B'?22:45)),
      orderCount: lastOrder!=null?R(1,9):0,
      totalAmount: total,
      cycleDays: cyc,
      source: pick(['TM 咨询','询盘','RFQ 报价','展会','老客推荐','站外/社媒','阿里旺旺']),
      prefFabric: co.pref[0], prefColor: pick(COLORS)[1], moq: co.moq[0],
      lang: co.lang, payment: co.pay,
      tags: shuffle([co.pref[0], lvl==='A'?'大客户':'', stage==='复购客户'?'高复购':'', chance(.3)?'需认证':'', chance(.25)?'价格敏感':'', chance(.2)?'索样多':'']).filter(Boolean).slice(0,3),
      note: co.note
    });
  }
});

/* ---------------- 询盘 ---------------- */
const SOURCES=['TM 咨询','询盘 (Inquiry)','RFQ 报价','站内信','WhatsApp','邮件','社媒私信'];
const INQUIRIES=[];
CUSTOMERS.forEach(c=>{
  const n=R(1,5);
  for(let i=0;i<n;i++){
    const created=-R(0,60);
    const replied = chance(.88);
    const firstReply = replied? R(8,640) : null;
    const intent = firstReply==null?'低': firstReply<180? (chance(.5)?'高':'中') : (chance(.4)?'中':'低');
    INQUIRIES.push({
      id:'INQ'+(++inSeq).toString().padStart(5,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      source: pick(SOURCES),
      subject: pick(['询问 48 色雪纺现货与价格','要 jersey 头巾样品 5 色','RFQ: 3000 pcs 方巾印花','问斋月款交期','想要定制 logo 吊牌','索要色卡与报价单','问能否混色 100 件','儿童头巾是否有货','运动头巾 OEM 报价','缎面礼盒款起订量']),
      product: pick(PRODUCTS).id,
      qty: pick([50,100,200,300,500,1000,2000,3000,5000]),
      createdAt: D(created),
      repliedAt: replied? new Date(new Date(D(created)).getTime()+firstReply*1000).toISOString():null,
      firstReplySec: firstReply,
      intent,
      status: replied? pick(['已回复待跟进','已报价','已转商机','已成交','已关闭']) : '未回复',
      slaBreach: firstReply==null||firstReply>180
    });
  }
});
INQUIRIES.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

/* ---------------- 商机 ---------------- */
const OPP_STAGES=['初步接洽','需求确认','已报价','样品阶段','商务谈判','赢单','丢单'];
const STUCK=['买家已读不回，价格高于目标 12%','等客户内部确认预算','样品在途未反馈','竞品低价切入','等认证文件（OEKO-TEX）','付款方式谈不拢（要求见提单付款）','色卡选择反复','客户节庆后重启'];
const OPPORTUNITIES=[];
CUSTOMERS.filter(c=>['已报价','样品阶段','商务谈判','需求确认','初步接洽'].includes(c.stage)).forEach(c=>{
  const n=R(1,2);
  for(let i=0;i<n;i++){
    const stage=pick(['初步接洽','需求确认','已报价','样品阶段','商务谈判']);
    const created=-R(3,90);
    const entered=-R(0,Math.min(45,Math.abs(created)));
    const amount=Math.round(RF(600,26000,0));
    const overdue = Math.abs(entered)> (stage==='已报价'?14:stage==='商务谈判'?10:stage==='样品阶段'?12:7);
    OPPORTUNITIES.push({
      id:'OPP'+(++opSeq).toString().padStart(4,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      stage, amount,
      createdAt:D(created), stageEnteredAt:D(entered),
      expectedClose:D(R(3,45)),
      probability: stage==='商务谈判'?R(55,80):stage==='样品阶段'?R(35,60):stage==='已报价'?R(20,45):R(8,25),
      stuckReason: overdue?pick(STUCK):'',
      lastActionAt: D(-R(0,20)),
      ownerNote: pick(['等客户回复','已发 PI','约了周会','需主管支持','准备寄样'])
    });
  }
});

/* ---------------- 订单 ---------------- */
const ORDERS=[];
CUSTOMERS.filter(c=>['已成交','复购客户'].includes(c.stage)||c.orderCount>0).forEach(c=>{
  const n=Math.max(1,c.orderCount);
  for(let i=0;i<n;i++){
    const created=-R(1,240);
    const amount=Math.round(RF(600,24000,0));
    const st=pick(['待付款','待发货','已发货','已完成','已完成','已完成','已取消']);
    const shipDue=new Date(new Date(D(created)).getTime()+R(10,25)*DAY).toISOString();
    const shipped = st==='已发货'||st==='已完成';
    const eta = shipped? new Date(new Date(shipDue).getTime()+R(7,30)*DAY).toISOString():null;
    const overdue = st==='待发货' && new Date(shipDue)<NOW;
    ORDERS.push({
      id:'SO'+(++orSeq).toString().padStart(5,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      amount, currency:'USD',
      createdAt:D(created), status:st,
      incoterm: pick(['FOB Ningbo','CIF Jeddah','FOB Shanghai','DDP London','EXW Yiwu']),
      product: pick(PRODUCTS).id,
      qty: pick([100,200,300,500,1000,2000,3000]),
      shipDueAt:shipDue, shippedAt: shipped?shipDue:null, etaAt:eta,
      overdueDays: overdue? daysBetween(shipDue,NOW):0,
      payStatus: st==='待付款'?'未付款': st==='已取消'?'已取消':'已收款',
      vessel: shipped?pick(['COSCO ARIES V.023','MSC MAYA V.118','EVER GIVEN V.076','CMA CGM LYRA V.042']):'',
      remark: overdue?'客户已催交期，需优先排产':''
    });
  }
});
ORDERS.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

/* ---------------- 收款 ---------------- */
const PAYMENTS=[];
ORDERS.forEach(o=>{
  if(o.status==='已取消') return;
  const paid = o.payStatus==='已收款';
  const dueAt=new Date(new Date(o.createdAt).getTime()+R(7,45)*DAY).toISOString();
  const od = !paid && new Date(dueAt)<NOW;
  PAYMENTS.push({
    id:'PM'+(++pmSeq).toString().padStart(5,'0'),
    orderId:o.id, customerId:o.customerId, owner:o.owner, country:o.country,
    amount:o.amount, currency:'USD',
    method: pick(['信保 T/T','T/T 30% 定金','西联','PayPal','信用证 L/C']),
    dueAt, paidAt: paid? new Date(new Date(o.createdAt).getTime()+R(1,20)*DAY).toISOString():null,
    status: paid?'已回款': od?'逾期未回款':'待回款',
    overdueDays: od? daysBetween(dueAt,NOW):0
  });
});
PAYMENTS.sort((a,b)=>new Date(b.dueAt)-new Date(a.dueAt));

/* ---------------- 样品 ---------------- */
const SAMPLES=[];
CUSTOMERS.slice(0,Math.round(CUSTOMERS.length*0.6)).forEach(c=>{
  const n=R(1,2);
  for(let i=0;i<n;i++){
    const sent=-R(1,45);
    const st=pick(['待寄出','在途','已签收','已反馈','已转大货','无反馈']);
    SAMPLES.push({
      id:'SM'+(++smSeq).toString().padStart(4,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      status:st, sentAt: st==='待寄出'?null:D(sent),
      trackingNo: st==='待寄出'?'':pick(['DHL','FedEx','UPS'])+R(100000000,999999999),
      carrier: pick(['DHL','FedEx','UPS','顺丰国际']),
      cost: RF(18,68),
      qty: R(3,12),
      colors: R(4,16),
      feedback: ['已反馈'].includes(st)?pick(['手感好，问大货价','色差偏深，要浅一号','要更多颜色','说价格高 8%','确认可下单']):'',
      product: pick(PRODUCTS).id
    });
  }
});

/* ---------------- 报价 ---------------- */
const QUOTES=[];
CUSTOMERS.forEach(c=>{
  const n=R(1,3);
  for(let i=0;i<n;i++){
    const created=-R(1,90);
    const st=pick(['待确认','已确认','已转订单','已失效','待确认']);
    const p=pick(PRODUCTS);
    QUOTES.push({
      id:'QT'+(++qtSeq).toString().padStart(4,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      product:p.id, productName:p.name,
      qty: pick([100,200,300,500,1000,2000,3000,5000]),
      unitPrice: RF(p.price[0]*0.94,p.price[1]),
      incoterm: pick(['FOB Ningbo','CIF Jeddah','FOB Shanghai','EXW Yiwu']),
      createdAt:D(created), validUntil:D(Math.abs(created)+30),
      status:st,
      margin: R(12,34)
    });
  }
});

/* ---------------- 售后 ---------------- */
const AFTERSALES=[];
ORDERS.filter(o=>o.status!=='已取消').forEach(o=>{
  if(!chance(.14)) return;
  const created=-R(1,60);
  const st=pick(['处理中','处理中','已解决','升级投诉']);
  AFTERSALES.push({
    id:'AS'+(++asSeq).toString().padStart(4,'0'),
    orderId:o.id, customerId:o.customerId, owner:o.owner, country:o.country,
    type: pick(['色差','尺寸偏差','线头/做工','少发','运输破损','色牢度']),
    desc: pick(['客户反馈实物颜色比色卡深一号','袖口包边有线头','实际收到少 3 件','外箱压损导致 2 件污渍','黑色款首次水洗轻微掉色','尺寸比标注短 2cm']),
    status:st, amount: Math.round(RF(60,900)),
    createdAt:D(created),
    resolvedAt: st==='已解决'?D(Math.abs(created)+R(1,10)):null,
    solution: st==='已解决'?pick(['补发 5 件','下单选抵扣 $120','退部分款 $180','客户接受并复购']):''
  });
});

/* ---------------- 待跟进 / 日程任务 ---------------- */
const FOLLOWUPS=[];
CUSTOMERS.forEach(c=>{
  if(chance(.72)){
    const overdue = chance(.38);
    FOLLOWUPS.push({
      id:'FU'+(++fuSeq).toString().padStart(4,'0'),
      customerId:c.id, owner:c.owner, country:c.country,
      dueAt: D(overdue?-R(1,12):R(0,9)),
      type: pick(['WhatsApp 跟进','邮件跟进','电话回访','催款','寄样跟进','报价确认','节庆推新']),
      priority: overdue? (chance(.5)?'P0':'P1') : pick(['P1','P2','P2']),
      note: pick(['确认报价是否收到','催 30% 定金','问样品反馈','推斋月新款','确认交期是否可接受','跟进色卡选择','节后重启合作']),
      done:false
    });
  }
});

/* ---------------- 日程任务（个人） ---------------- */
const TASKS=[];
SALES.forEach(u=>{
  const n=R(4,8);
  for(let i=0;i<n;i++){
    TASKS.push({
      id:'TK'+(++tkSeq).toString().padStart(4,'0'),
      owner:u.id,
      title: pick(['整理本周报价单','给 5 个 A 类客户发斋月推新','核对 3 笔待发货订单','导出询盘来源报表','给样品客户发色卡','跟进 2 个超时商机','准备周会数据','更新客户等级']),
      dueAt: D(-R(1,3)+R(0,6)),
      type: pick(['客户','内部','报表','节庆']),
      done: chance(.35),
      priority: pick(['高','中','低'])
    });
  }
});

/* ---------------- 消息中心 ---------------- */
const MESSAGES=[];
const MSG_T=['商机超时','付款逾期','交期预警','新询盘','售后升级','团队提醒','系统同步'];
CUSTOMERS.slice(0,40).forEach(c=>{
  if(!chance(.55)) return;
  const t=pick(MSG_T);
  MESSAGES.push({
    id:'MS'+(++msSeq).toString().padStart(4,'0'),
    owner:c.owner, type:t,
    level: t==='商机超时'||t==='付款逾期'||t==='售后升级'?'red': t==='交期预警'||t==='团队提醒'?'amber':'blue',
    title: t+'：'+c.name,
    body: t==='商机超时'?'商机在当前阶段停留超过阈值，建议今日推进':t==='付款逾期'?'应收款已逾期，请尽快催收':'请及时处理',
    customerId:c.id,
    createdAt: H(-R(1,72)),
    read: chance(.5)
  });
});

/* ---------------- 库存 / 生产（供应侧） ---------------- */
const STOCK={
 fabrics:['雪纺 Chiffon','Jersey 弹力棉','莫代尔 Modal','褶皱 Crinkle','缎面 Satin'],
 colors: COLORS.slice(0,6),
 safe: 500,
 m:[[4200,3100,1800,900,640,2200],[2600,800,1200,300,0,900],[900,600,0,450,200,380],[1200,300,520,0,0,150],[700,880,160,90,300,420]]
};
const PRODUCTION=[
 {po:'PO-2612-08',customer:'Al Noor Trading',product:'缎面礼盒 3000 pcs',step:5,due:D(10),state:'正常'},
 {po:'PO-2612-12',customer:'Hijab House Ltd',product:'Sport Hijab 1200 pcs',step:3,due:D(4),state:'延期风险'},
 {po:'PO-2612-01',customer:'Toko Muslimah',product:'方巾印花 5000 pcs',step:2,due:D(22),state:'正常'},
 {po:'PO-2612-03',customer:'Dubai Scarf LLC',product:'样品 8 色',step:6,due:D(1),state:'即将出货'}
];
const CAPACITY={total:60000,used:43800};

/* ---------------- 节庆日历 ---------------- */
const FESTIVALS=[
 {n:'斋月 Ramadan',d:'2027-02-08',hot:'祈祷服、雪纺头巾、缎面头巾、礼盒套装',note:'全年最大备货季，中东/东南亚批发商提前 3~4 个月下单'},
 {n:'开斋节 Eid al-Fitr',d:'2027-03-10',hot:'缎面、印花、礼盒装、亲子款、儿童头巾',note:'节日礼品需求，重视包装与色系搭配'},
 {n:'宰牲节 Eid al-Adha',d:'2027-05-17',hot:'高端缎面、刺绣、珍珠装饰头巾',note:'沙特、阿联酋、土耳其需求集中'},
 {n:'伊斯兰新年',d:'2027-06-06',hot:'基础款补货',note:'节点较小，适合清库存促销'},
 {n:'开学季 Back to School',d:'2027-08-01',hot:'学生白/黑头巾、校服头巾、即穿款',note:'马来西亚、印尼、英国学校需求'},
 {n:'冬季 Winter',d:'2027-10-15',hot:'厚 jersey、羊毛混纺、针织头巾',note:'欧美、土耳其市场'}
];

/* ---------------- 目标 ---------------- */
const TARGETS={
 curry:{amount:120000,orders:32,newCust:8,replyRate:60,samples:8},
 beryl:{amount:96000,orders:26,newCust:6,replyRate:60,samples:8},
 peri:{amount:52000,orders:16,newCust:5,replyRate:60,samples:8},
 julie:{amount:38000,orders:12,newCust:4,replyRate:60,samples:8},
 susin:{amount:36000,orders:11,newCust:4,replyRate:60,samples:8},
 fleix:{amount:24000,orders:8,newCust:3,replyRate:60,samples:12}
};

/* ---------------- 话术库 ---------------- */
const SCRIPTS=[
 {t:'首次询盘回复（EN）',lang:'en',body:'Hi {name}, thanks for reaching out. We are a hijab manufacturer in Shaoxing with our own office & showroom in Yiwu. This style comes in {colors} colors, MOQ {moq} pcs, and mixed colors are acceptable. Could you share your target quantity and market? I will send the best price + color chart right away.'},
 {t:'报价跟进（EN）',lang:'en',body:'Hi {name}, just following up on the quotation I sent on {date}. The price is valid until {valid}. If the MOQ is the concern, we can start with {trial} pcs for a trial run and adjust the price on your next bulk order.'},
 {t:'小单测款承接（EN）',lang:'en',body:'Dear {name}, we understand you want to test the market first. We accept 10 pcs per color as a trial order, and the sample cost will be credited back on your first bulk order.'},
 {t:'斋月备货提醒（EN）',lang:'en',body:'Ramadan Kareem in advance! Ramadan starts around Feb 8, 2027. To ensure on-time arrival, we strongly suggest confirming bulk orders before Dec 20. Our new Eid satin collection is ready — shall I send the catalog?'},
 {t:'催付（信保草稿）',lang:'zh',body:'Hi {name}, your Trade Assurance order draft is ready. Once payment is completed today, we can arrange production immediately and ship within 15 days, ahead of the festival peak.'},
 {t:'沉睡客户唤醒（EN）',lang:'en',body:'Hi {name}, it has been a while! We launched 20 new colors in modal and crinkle hijabs that are performing very well in your market. Would you like free swatches?'},
 {t:'色差投诉处理（EN）',lang:'en',body:'Hi {name}, sorry for the color deviation. Please share 2 photos under daylight. We will re-dye the batch to match your approved swatch, or issue a credit note for the affected quantity — whichever works better for you.'},
 {t:'阿拉伯语问候（AR）',lang:'ar',body:'السلام عليكم، شكراً لاهتمامكم بمنتجاتنا. نحن مصنع حجاب في الصين ونقدم أكثر من ٤٨ لوناً. كم الكمية المطلوبة وما هو السوق المستهدف؟'},
 {t:'印尼语跟进（ID）',lang:'id',body:'Halo {name}, terima kasih atas ketertarikannya. Kami pabrik hijab dengan 48 warna, MOQ 100 pcs dan bisa campur warna. Boleh info target jumlah dan pasar Anda? Saya kirim harga terbaik dan color chart.'},
 {t:'付款条件谈判（EN）',lang:'en',body:'Hi {name}, for the first order we usually require 30% deposit via Trade Assurance to secure the raw material. From the second order onward we can discuss more flexible terms based on your payment history.'}
];

/* ---------------- 字段映射（小满 / 国际站） ---------------- */
const FIELD_MAP=[
 {obj:'客户 Customer',x:'xmm.customer.customerName',xmm:'客户名称',icbu:'—',field:'name',note:'主键合并依据：客户名 + 国家 + 邮箱'},
 {obj:'客户 Customer',x:'xmm.customer.country',xmm:'国家/地区',icbu:'buyerCountry',field:'country',note:'国际站为 ISO2 码，小满为中文，需映射字典'},
 {obj:'客户 Customer',x:'xmm.customer.level',xmm:'客户等级',icbu:'—',field:'level',note:'小满 A/B/C/D，本系统沿用'},
 {obj:'客户 Customer',x:'xmm.customer.ownerName',xmm:'跟进人',icbu:'—',field:'owner',note:'映射到本系统用户 ID，用于权限隔离'},
 {obj:'询盘 Inquiry',x:'xmm.inquiry.createTime',xmm:'询盘时间',icbu:'inquiry.createTime',field:'createdAt',note:'双方时区统一转 UTC+8'},
 {obj:'询盘 Inquiry',x:'xmm.inquiry.source',xmm:'询盘来源',icbu:'inquiry.channel',field:'source',note:'需归一到 7 类来源'},
 {obj:'询盘 Inquiry',x:'—',xmm:'—',icbu:'inquiry.firstReplyTime',field:'firstReplySec',note:'国际站独有：首响秒数，用于 SLA 达标率'},
 {obj:'商机 Opportunity',x:'xmm.opportunity.stage',xmm:'商机阶段',icbu:'—',field:'stage',note:'阶段字典需对齐 7 段'},
 {obj:'商机 Opportunity',x:'xmm.opportunity.amount',xmm:'商机金额',icbu:'—',field:'amount',note:'USD，汇率按月末中间价'},
 {obj:'订单 Order',x:'xmm.order.orderNo',xmm:'订单号',icbu:'order.tradeNo',field:'id',note:'国际站信保订单号优先'},
 {obj:'订单 Order',x:'xmm.order.status',xmm:'订单状态',icbu:'order.status',field:'status',note:'需映射：国际站 8 态 → 本系统 5 态'},
 {obj:'收款 Payment',x:'xmm.payment.receivedTime',xmm:'回款时间',icbu:'payment.payTime',field:'paidAt',note:'回款口径以国际站为准（不含线下收汇）'},
 {obj:'样品 Sample',x:'xmm.sample.sendTime',xmm:'寄样时间',icbu:'—',field:'sentAt',note:'小满独有，需手工或物流单号回填'},
 {obj:'售后 AfterSale',x:'xmm.aftersale.type',xmm:'售后类型',icbu:'dispute.reason',field:'type',note:'排除「案件撤销 / 无忧退货 / 极速退款」'}
];

/* ---------------- 同步任务状态 ---------------- */
const SYNC_JOBS=[
 {src:'小满 OKKI',obj:'客户 / 询盘 / 商机 / 订单',last:'2026-12-08 08:40',freq:'每 2 小时',status:'成功',rows:1284,err:0},
 {src:'小满 OKKI',obj:'收款 / 样品 / 售后',last:'2026-12-08 08:41',freq:'每 2 小时',status:'成功',rows:396,err:0},
 {src:'阿里巴巴国际站',obj:'询盘 / TM / 订单 / 纠纷',last:'2026-12-08 09:00',freq:'每小时',status:'部分成功',rows:742,err:3},
 {src:'阿里巴巴国际站',obj:'商品与流量（数据参谋）',last:'2026-12-07 23:10',freq:'每日 09:00',status:'成功',rows:318,err:0},
 {src:'阿里巴巴国际站',obj:'广告 P4P 消耗',last:'2026-12-08 07:30',freq:'每 4 小时',status:'延迟',rows:0,err:1}
];

const DB={USERS,SALES,COUNTRIES,C_MAP,PRODUCTS,COLORS,CUSTOMERS,INQUIRIES,OPPORTUNITIES,OPP_STAGES,ORDERS,PAYMENTS,SAMPLES,QUOTES,AFTERSALES,FOLLOWUPS,TASKS,MESSAGES,STOCK,PRODUCTION,CAPACITY,FESTIVALS,TARGETS,SCRIPTS,FIELD_MAP,SYNC_JOBS};
