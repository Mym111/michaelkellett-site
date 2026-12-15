/*
  Experimental extras for the home page:
    1. a "SQL playground" link in the Free tools strip (the page itself is sql.html)
    2. a "Stack" tile
    3. a highlight tile for the AI roadmap article

  To remove all of them, delete the one <script src="extras.js"> line near the end of index.html
  (and delete sql.html if the playground should go too). To remove just one, set its flag below to false.
*/
(() => {
  const SHOW = { sqlLink: true, stack: true, roadmap: true };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const main = document.querySelector('main.bento');
  const anchor = document.getElementById('resume');
  if (!main || !anchor) return;

  const css = document.createElement('style');
  css.textContent = `
.stack ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.stack li{background:var(--bg);border:1px solid var(--line);border-radius:18px;padding:14px 16px}
.stack li b{display:block;font-size:17px;letter-spacing:-.01em}
.stack li span{display:block;font-size:14px;color:var(--mute);margin-top:4px;line-height:1.4}
@media(max-width:600px){.stack ul{grid-template-columns:minmax(0,1fr)}}
.t.road{background:var(--coral);color:var(--dark);border:0;display:flex;flex-direction:column;justify-content:space-between;gap:20px;text-decoration:none;transition:transform .2s}
.road:hover{transform:translateY(-3px)}
.road .k{color:#3d2608}.road .k::before{background:var(--dark)}
.road h2{font-size:clamp(28px,3.2vw,40px);line-height:1}
.road p{margin:14px 0 0;color:#3d2608;font-size:17px}
.road ol{margin:0;padding:0;list-style:none;display:grid;gap:6px;font-size:15px}
.road ol li{display:grid;grid-template-columns:112px minmax(0,1fr);gap:10px}
.road ol b{font-weight:700}
.road .go{display:inline-flex;align-self:flex-start;background:var(--dark);color:#fff;padding:10px 18px;border-radius:99px;font-weight:700}
@media(prefers-reduced-motion:reduce){.road{transition:none}}`;
  document.head.appendChild(css);

  /* 1. SQL playground link in the Free tools strip */
  if (SHOW.sqlLink) {
    const links = document.querySelector('.tools .links');
    if (links) links.insertAdjacentHTML('beforeend', '<a class="pill" href="sql.html">SQL playground</a>');
  }

  /* 2. Stack tile: only tools backed by Mike's work history and certifications */
  if (SHOW.stack) {
    const items = [
      ['Power BI', 'Reports and semantic models at OTIP. PL-300 prep, Advanced DAX and Maven Analytics Power BI Desktop.'],
      ['Microsoft Fabric', 'Fabric engineering at OTIP. Courses on Fabric analytics, data flows and storage.'],
      ['Snowflake', 'Learning SnowflakeDB (2026). Try Snowflake-style SQL in the playground.'],
      ['SQL', 'Day-to-day BI work at OTIP. Codecademy SQL and business metrics courses.'],
      ['Python', 'Codecademy Data and Programming Foundations for AI (2026).'],
      ['Copilot', 'Microsoft 365 Copilot, Copilot in Excel, Teams and Outlook, and prompt writing courses.']
    ];
    anchor.insertAdjacentHTML('beforebegin',
      `<section class="t s7 stack" data-extra="stack"><div class="k">Stack</div><ul>${items.map(([h, t]) => `<li><b>${esc(h)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>`);
  }

  /* 3. AI roadmap article highlight */
  if (SHOW.roadmap) {
    anchor.insertAdjacentHTML('beforebegin',
      `<a class="t ${SHOW.stack ? 's5' : 's12'} road" data-extra="roadmap" href="https://mym111.com/2026/11/11/bi-analysts-ai-roadmap-2026-2027/">
        <div><div class="k">Featured article · Nov 2026</div><h2>BI Analyst's AI Roadmap: 2026–2027</h2>
        <p>Month by month across Power BI, Copilot, Fabric, DevOps and Snowflake, and the dates that matter if you work in Power BI.</p></div>
        <ol><li><b>Mid-Jan 2027</b><span>Standalone Power BI Copilot retired</span></li><li><b>Feb 2027</b><span>Q&amp;A visuals stop working</span></li><li><b>May 2027</b><span>Built-in R and Python visuals stop working</span></li></ol>
        <span class="go">Read it on Mym111 ↗</span></a>`);
  }
})();
