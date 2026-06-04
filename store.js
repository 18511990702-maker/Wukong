/* ============================================================
   共享逻辑层 store.js
   - 以 data/cases.js 的 CASES 为「基准数据」（团队共享、进 Git）
   - 本地的新增/编辑/删除存在浏览器 localStorage，作为「本地改动」叠加在基准之上
   - 「导出 data/cases.js」把当前结果导出，提交后即成为新的团队基准
   依赖：本文件需在 data/cases.js 之后加载
   ============================================================ */
(function (global) {
  const KEY = 'kb_overrides_v1';
  let mem = { upserts: {}, deletes: {} };           // localStorage 不可用时的内存兜底

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { upserts: {}, deletes: {} }; }
    catch (e) { return mem; }
  }
  function write(o) {
    mem = o;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  /* —— 数据读取：基准 + 本地改动 —— */
  function effectiveCases() {
    const ov = read(), out = [], seen = {};
    (global.CASES || []).forEach(c => {
      if (ov.deletes[c.slug]) return;
      out.push(ov.upserts[c.slug] ? Object.assign({}, c, ov.upserts[c.slug]) : c);
      seen[c.slug] = 1;
    });
    Object.keys(ov.upserts).forEach(slug => {
      if (!seen[slug] && !ov.deletes[slug]) out.push(ov.upserts[slug]);
    });
    return out;
  }
  function getCase(slug) { return effectiveCases().find(c => c.slug === slug); }
  function upsertCase(c) { const ov = read(); ov.upserts[c.slug] = c; delete ov.deletes[c.slug]; write(ov); }
  function deleteCase(slug) { const ov = read(); delete ov.upserts[slug]; ov.deletes[slug] = 1; write(ov); }
  function localChangeCount() { const ov = read(); return Object.keys(ov.upserts).length + Object.keys(ov.deletes).length; }
  function clearLocal() { write({ upserts: {}, deletes: {} }); }

  /* —— 统计（供仪表盘用）—— */
  function startOfWeek(d) { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - day); return x; }
  function stats() {
    const list = effectiveCases();
    const byIndustry = {};
    list.forEach(c => (byIndustry[c.industry] = (byIndustry[c.industry] || 0) + 1));
    const ranking = Object.keys(byIndustry).map(k => ({ name: k, count: byIndustry[k] })).sort((a, b) => b.count - a.count);
    const scen = {};
    list.forEach(c => (c.scenarios || []).forEach(s => (scen[s] = (scen[s] || 0) + 1)));
    const scenarios = Object.keys(scen).map(k => ({ name: k, count: scen[k] })).sort((a, b) => b.count - a.count);
    const ws = startOfWeek(new Date());
    const thisWeek = list.filter(c => c.date && new Date(c.date) >= ws).sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = list.slice().filter(c => c.date).sort((a, b) => new Date(b.date) - new Date(a.date));
    return {
      total: list.length,
      industries: ranking.length,
      scenarioCount: scenarios.length,
      weekCount: thisWeek.length,
      ranking, scenarios, thisWeek, recent, weekStart: ws
    };
  }

  /* —— 导出团队基准数据文件 —— */
  function serialize(c) {
    const m = (c.metrics || []).filter(x => x && x.v).map(x => `{v:${JSON.stringify(x.v)},l:${JSON.stringify(x.l)}}`).join(',');
    const sc = (c.scenarios || []).map(s => JSON.stringify(s)).join(',');
    return `  {\n    slug:${JSON.stringify(c.slug)}, client:${JSON.stringify(c.client)}, title:${JSON.stringify(c.title)},\n` +
      `    industry:${JSON.stringify(c.industry)}, scenarios:[${sc}],\n` +
      `    summary:${JSON.stringify(c.summary || '')},\n` +
      `    metrics:[${m}],\n` +
      `    cover:${JSON.stringify(c.cover || '')}, owner:${JSON.stringify(c.owner || '')}, date:${JSON.stringify(c.date || '')}\n  }`;
  }
  function download(name, text, type) {
    const b = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    const u = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  function exportCasesJs() {
    const list = effectiveCases();
    const ind = (global.INDUSTRIES || []).map(i => JSON.stringify(i)).join(',');
    const body = list.map(serialize).join(',\n');
    const txt = `/* 客户案例知识库 · 唯一数据源（由界面导出，请替换 data/cases.js 并提交）*/\n` +
      `const INDUSTRIES = [${ind}];\n\nconst CASES = [\n${body}\n];\n`;
    download('cases.js', txt, 'text/javascript;charset=utf-8');
  }

  /* —— 生成填好的详情页 HTML —— */
  function block(text) {
    const t = (text || '').trim();
    if (!t) return '<p style="color:var(--ink-faint)">（待补充）</p>';
    const lines = t.split(/\n+/).map(l => l.trim()).filter(Boolean);
    let html = '', open = false;
    lines.forEach(l => {
      const isLi = /^[-·•]/.test(l);
      if (isLi) { if (!open) { html += '<ul>'; open = true; } html += '<li>' + esc(l.replace(/^[-·•]\s?/, '')) + '</li>'; }
      else { if (open) { html += '</ul>'; open = false; } html += '<p>' + esc(l) + '</p>'; }
    });
    if (open) html += '</ul>';
    return html;
  }
  const DETAIL_CSS = `
  :root{--paper:#F4F1EA;--card:#FBFAF6;--ink:#1C1B19;--ink-soft:#56524A;--ink-faint:#8C877B;--line:#E2DBCC;--line-strong:#D2C9B6;--accent:#B4451F;--accent-deep:#8A3417;--teal:#14655B}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'IBM Plex Sans',system-ui,sans-serif;color:var(--ink);line-height:1.7;-webkit-font-smoothing:antialiased;background:radial-gradient(120% 70% at 100% 0%,rgba(180,69,31,.05),transparent 50%),var(--paper)}
  .wrap{max-width:820px;margin:0 auto;padding:36px 32px 80px}
  .back{display:inline-flex;align-items:center;gap:8px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--ink-faint);text-decoration:none}.back:hover{color:var(--accent)}
  .crumb b{color:var(--ink-soft);font-weight:500}
  .badge{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.06em;padding:4px 12px;border-radius:30px;background:rgba(180,69,31,.1);color:var(--accent-deep);margin:26px 0 14px}
  h1{font-family:'Fraunces',serif;font-weight:600;font-size:34px;line-height:1.12;letter-spacing:-.02em}
  .lede{font-size:16px;color:var(--ink-soft);margin-top:14px}
  .tagrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:18px;padding-bottom:26px;border-bottom:1px solid var(--line)}
  .tag{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink-faint);border:1px solid var(--line);padding:3px 10px;border-radius:6px}
  .owner{margin-left:auto;font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--ink-faint)}
  .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;margin:30px 0}
  .metric{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 20px}
  .metric .v{font-family:'Fraunces',serif;font-weight:600;font-size:30px;color:var(--teal);line-height:1}
  .metric .l{font-size:12.5px;color:var(--ink-faint);margin-top:8px}
  section{margin-top:40px}
  h2{font-family:'Fraunces',serif;font-weight:600;font-size:22px;letter-spacing:-.01em;margin-bottom:14px;display:flex;align-items:center;gap:11px}
  h2 .num{font-family:'IBM Plex Mono',monospace;font-size:13px;color:var(--accent);border:1px solid var(--accent);border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;flex:none}
  p{margin:12px 0;font-size:15.5px}ul{margin:12px 0;padding-left:4px;list-style:none}
  li{position:relative;padding-left:22px;margin:9px 0;font-size:15.5px}li::before{content:"";position:absolute;left:2px;top:11px;width:6px;height:6px;border-radius:50%;background:var(--accent)}
  strong{font-weight:600}
  .arch{margin:18px 0;border:1px solid var(--line-strong);border-radius:14px;overflow:hidden;background:var(--card)}
  .arch img{width:100%;display:block}
  .arch .ph{height:200px;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--ink-faint);background:repeating-linear-gradient(45deg,rgba(180,69,31,.03),rgba(180,69,31,.03) 12px,transparent 12px,transparent 24px)}
  .arch .cap{padding:11px 16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--ink-faint)}
  .reuse{margin-top:40px;border:1px solid var(--accent);border-radius:16px;overflow:hidden;background:rgba(180,69,31,.04)}
  .reuse .hd{padding:16px 24px;background:rgba(180,69,31,.08)}.reuse h2{margin:0;font-size:20px}.reuse h2 .num{border-color:var(--accent);color:var(--accent)}.reuse .bd{padding:6px 24px 22px}
  .quote{margin-top:18px;display:flex;gap:18px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px 26px}
  .quote .av{flex:none;width:48px;height:48px;border-radius:50%;background:var(--teal);color:#fff;display:flex;align-items:center;justify-content:center;font-family:'Fraunces',serif;font-size:20px;font-weight:600}
  .quote blockquote{font-family:'Fraunces',serif;font-size:18px;line-height:1.5;color:var(--ink);font-style:italic}
  .quote .who{margin-top:10px;font-size:13px;color:var(--ink-faint)}
  footer{margin-top:50px;padding-top:22px;border-top:1px solid var(--line);font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--ink-faint)}
  @media(max-width:600px){.wrap{padding:26px 20px 60px}h1{font-size:27px}}`;

  function buildDetailHtml(c, sec) {
    sec = sec || {};
    const fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">';
    const tags = (c.scenarios || []).map(s => `<span class="tag">${esc(s)}</span>`).join('');
    const metrics = (c.metrics || []).filter(m => m && m.v).map(m => `<div class="metric"><div class="v">${esc(m.v)}</div><div class="l">${esc(m.l)}</div></div>`).join('');
    const phSvg = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M3 9h18M8 21h8M12 17v4"/></svg>';
    const heroImg = c.cover
      ? `<div class="arch"><img src="${esc(c.cover)}" alt="${esc(c.client)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="ph">${phSvg}<span style="font-size:12.5px">封面图（待本地化）</span></div></div>`
      : '';
    const exs = (sec.examples || []).filter(e => e && (e.img || e.caption));
    const examplesHtml = exs.length
      ? exs.map((e, i) => `<div class="arch">${e.img ? `<img src="${esc(e.img)}" alt="实践示例 ${i + 1}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ''}<div class="ph"${e.img ? '' : ' style="display:flex"'}>${phSvg}<span style="font-size:12.5px">实践示例图（待补充）</span></div>${e.caption ? `<div class="cap">${esc(e.caption)}</div>` : ''}</div>`).join('')
      : block('');
    const q = sec.quote || {};
    const quoteHtml = (q.text && String(q.text).trim())
      ? `<div class="quote"><div class="av">${esc(String(q.name || '·').charAt(0))}</div><div><blockquote>“${esc(q.text)}”</blockquote><div class="who">—— ${esc(q.name || '')}${q.title ? '，' + esc(q.title) : ''}</div></div></div>`
      : '';
    const date = (c.date || '').slice(0, 7);
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(c.client)} · ${esc(c.title)} — 客户案例知识库</title>${fonts}
<style>${DETAIL_CSS}</style></head><body><div class="wrap">
<a class="back" href="../index.html">← <span class="crumb">知识库 / ${esc(c.industry)} / <b>${esc(c.client)}</b></span></a>
<div class="badge">${esc(c.industry)}</div>
<h1>${esc(c.client)} · ${esc(c.title)}</h1>
<p class="lede">${esc(c.summary || '')}</p>
<div class="tagrow">${tags}<span class="owner">维护人 ${esc(c.owner || '—')} · 更新于 ${esc(date)}</span></div>
<div class="metrics">${metrics}</div>
${heroImg}
<section><h2><span class="num">1</span>企业背景</h2>${block(sec.bg)}</section>
<section><h2><span class="num">2</span>业务挑战</h2>${block(sec.challenge)}</section>
<section><h2><span class="num">3</span>悟空解法</h2>${block(sec.solution)}</section>
<section><h2><span class="num">4</span>实践示例</h2>${examplesHtml}</section>
${quoteHtml ? `<section><h2><span class="num">5</span>人物证言</h2>${quoteHtml}</section>` : ''}
<div class="reuse"><div class="hd"><h2><span class="num">★</span>可复用经验</h2></div><div class="bd">${block(sec.reuse)}</div></div>
<footer>客户案例知识库 · ${esc(c.industry)} · ${esc(c.slug)}</footer>
</div></body></html>`;
  }

  global.KB = {
    esc, effectiveCases, getCase, upsertCase, deleteCase,
    localChangeCount, clearLocal, stats, exportCasesJs, buildDetailHtml, download
  };
})(window);
