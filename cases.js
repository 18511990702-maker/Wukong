/* ============================================================
   客户案例知识库 · 唯一数据源
   索引页(index.html)与仪表盘(dashboard.html)都读这一份。
   新增一个客户 = 在 CASES 里加一条 + 在 cases/ 放对应的 <slug>.html
   ------------------------------------------------------------
   slug      对应 cases/ 目录下的文件名（不含 .html）
   industry  行业（决定行业归属，需在 INDUSTRIES 列表内）
   scenarios 覆盖场景，可多个（横向标签，可多选筛选）
   metrics   2~3 个关键指标，案例卡上最显眼的部分
   cover     可选：封面图路径，如 "assets/covers/bank.png"；留空则用占位图
   date      精确日期 YYYY-MM-DD，用于仪表盘统计「本周新增」
   ============================================================ */
const INDUSTRIES = ["金融","制造","互联网","零售电商","医疗","教育","政务","物流","法律","酒旅餐饮"];

const CASES = [
  {
    slug:"zuiqingfeng-hrsaas", client:"醉清风", title:"0 成本自研 AI 原生 HR 系统",
    industry:"零售电商", scenarios:["AI 落地","降本优化","知识管理"],
    summary:"以 AI 工具从 0 到 1 搭建 AI 原生 HR 系统，自研招聘 SaaS 把年费 5 万降到趋近于零，沉淀 40+ 可复用场景。",
    metrics:[{v:"5万→0",l:"招聘系统年费"},{v:"40+",l:"可复用 AI 场景"}],
    cover:"https://alidocs.oss-cn-zhangjiakou.aliyuncs.com/res/4j6OJ5jL09kJgq3p/img/0eb4fa25-9b92-4672-8414-0fd1355f6245.png",
    owner:"解决方案团队", date:"2026-06-02"
  },
  {
    slug:"bank-dr", client:"某股份制银行", title:"两地三中心容灾",
    industry:"金融", scenarios:["高可用容灾","安全合规"],
    summary:"核心交易系统跨地域容灾，故障切换从小时级压缩到分钟级，满足监管业务连续性要求。",
    metrics:[{v:"<5min",l:"RTO 恢复时间"},{v:"99.99%",l:"系统可用性"}],
    cover:"", owner:"王工", date:"2026-05-20"
  },
  {
    slug:"auto-dataplatform", client:"某汽车集团", title:"工业数据中台",
    industry:"制造", scenarios:["数据中台","云迁移"],
    summary:"打通产线与供应链 20+ 系统数据，统一指标口径，报表时效从天级提升到准实时。",
    metrics:[{v:"20+",l:"系统接入"},{v:"T+0",l:"报表时效"}],
    cover:"", owner:"李工", date:"2026-04-15"
  },
  {
    slug:"retail-burst", client:"某连锁商超", title:"大促弹性扩容",
    industry:"零售电商", scenarios:["降本优化","高可用容灾"],
    summary:"多级缓存配合弹性伸缩，平稳扛住十倍大促流量，同时压降日常资源成本。",
    metrics:[{v:"10×",l:"峰值承载"},{v:"↓35%",l:"日常成本"}],
    cover:"", owner:"张工", date:"2026-05-08"
  },
  {
    slug:"saas-cloud", client:"某 SaaS 厂商", title:"自建机房整体上云",
    industry:"互联网", scenarios:["云迁移","降本优化"],
    summary:"自建机房平滑迁移上云，迁移过程零停机，运维人力投入显著下降。",
    metrics:[{v:"0",l:"迁移停机"},{v:"↓50%",l:"运维人力"}],
    cover:"", owner:"李工", date:"2026-03-22"
  }
];

/* 让 store.js / 各页面能跨脚本读到数据（浏览器里 const 不会自动挂到 window）*/
window.INDUSTRIES = INDUSTRIES;
window.CASES = CASES;
