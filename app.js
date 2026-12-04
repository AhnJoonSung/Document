/* 세 역할 = 프리즘을 지나 갈라지는 세 빛 */
const ROLES = [
  { key: 'developer', name: 'Developer', color: '#2D64FA' },
  { key: 'instructor', name: 'Instructor', color: '#FF6B5A' },
  { key: 'founder', name: 'Founder', color: '#FFB547' },
];
const IDX = { Developer: 0, Instructor: 1, Founder: 2 };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width:600px)').matches; // 휴대폰은 글자가 읽히게 확대한 화면(media.phone)을 쓴다
const state = { focus: -1, hover: -1, dim: false };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ym = (s) => (s ? s.replace('-', '.') : '현재');
const $ = (s) => document.querySelector(s);

/* ---------- 내용 (resume.json 하나만 읽는다) ---------- */
const data = await fetch('resume.json', { cache: 'no-cache' }).then((r) => r.json());
renderContent(data);
initObservers();
initVideos();
initViewer($('#role-instructor'), data.photos.filter((p) => data.lectures.some((l) => l.title === p.lecture)));
initViewer($('#activities'), data.photos.filter((p) => data.activities.some((a) => a.event === p.lecture)));

function initViewer(root, photos) {
  if (!root || !photos.length) return;
  const q = (c) => root.querySelector(c);
  const img = q('.v-img'), org = q('.v-org'), cap = q('.v-cap'), date = q('.v-date');
  const thumbs = [...root.querySelectorAll('.v-thumbs button')];
  const rows = [...root.querySelectorAll('li[data-ph]')];
  let cur = -1, timer = null, hold = false;
  const show = (i) => {
    if (i === cur) return; cur = i; const p = photos[i];
    img.classList.add('swap');
    setTimeout(() => { img.src = p.src; img.alt = `${p.org} 현장: ${p.caption}`; org.textContent = p.org; cap.textContent = p.caption; date.textContent = ym(p.date); img.onload = () => img.classList.remove('swap'); if (img.complete) img.classList.remove('swap'); }, reduce ? 0 : 180);
    thumbs.forEach((t, k) => t.classList.toggle('on', k === i));
    rows.forEach((li) => li.classList.toggle('on', photos[Number(li.dataset.ph)].lecture === p.lecture));
  };
  show(0);
  thumbs.forEach((t, k) => { t.addEventListener('click', () => { hold = true; show(k); }); });
  rows.forEach((li) => {
    const go = () => { hold = true; show(Number(li.dataset.ph)); };
    // 터치 화면은 사진이 목록 아래에 있어, 누르면 사진으로 내려간다
    li.addEventListener('click', () => { if (matchMedia('(hover:none)').matches) { go(); img.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } });
    li.addEventListener('pointerenter', go); li.addEventListener('focus', go);
    li.addEventListener('pointerleave', () => (hold = false)); li.addEventListener('blur', () => (hold = false));
  });
  if (!reduce) timer = setInterval(() => { if (!hold && !document.hidden) show((cur + 1) % photos.length); }, 4200);
}

function initVideos() {
  const vio = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!reduce) v.play().catch(() => {}); }
    else v.pause();
  }), { threshold: 0.35 });
  document.querySelectorAll('video[data-src]').forEach((v) => vio.observe(v));
}

function renderContent(d) {
  $('#numbers').innerHTML = d.numbers
    .map((n) => `<div class="num reveal"><b>${esc(n.value)}</b><span>${esc(n.label)}</span></div>`)
    .join('');

  const dev = d.career.find((c) => c.chapter === 'Developer');
  const pm = d.career.find((c) => c.chapter === 'PM');
  const fou = d.career.find((c) => c.chapter === 'Founder');
  const built = d.projects.filter((p) => p.role !== '백엔드');
  const platforms = built.filter((p) => p.media).map((p) => (phone && p.media.phone ? { ...p, tall: true, media: { ...p.media, ...p.media.phone } } : p));
  const outsourced = built.filter((p) => !p.media);
  const rated = d.lectures.filter((l) => l.satisfaction);
  const avg = rated.reduce((s, l) => s + l.satisfaction, 0) / rated.length;
  const short = (s) => s.replace('주식회사 ', '');
  const lecPh = d.photos.filter((p) => d.lectures.some((l) => l.title === p.lecture));
  const actPh = d.photos.filter((p) => d.activities.some((a) => a.event === p.lecture));

  // 역할마다: 한 줄 + 숫자나 이름 몇 개. 긴 설명은 쓰지 않는다
  const sections = [
    {
      head: '반도체 공장 백엔드에서 직접 만든 서비스까지',
      meta: `${ym(dev.start)} ~ 현재`,
      body: `<p class="grp"><b>${short(dev.company)}</b> 백엔드 개발자 · ${ym(dev.start)} ~ ${ym(dev.end)}</p>
        <ul class="names">${d.devClients.map((c) => `<li><b>${esc(c.name)}</b><span>${esc(c.what)}</span></li>`).join('')}</ul>
        <ul class="chips">${d.devStack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        <p class="grp"><b>${short(pm.company)}</b> PM·풀스택 개발자 · ${ym(pm.start)} ~ ${ym(pm.end)}</p>
        <ul class="names">${outsourced.map((p) => `<li><b>${esc(p.short || p.title)}</b><span>${esc(p.role)}</span></li>`).join('')}</ul>
        <p class="grp"><b>${short(fou.company)}</b> 직접 기획·개발한 서비스 · ${ym(fou.start)} ~ 현재</p>
        <ul class="names">${platforms.map((p, i) => `<li><b><a href="#prod-${i}">${esc(p.short || p.title)}</a></b><span>${esc(p.role)}</span></li>`).join('')}</ul>`,
    },
    {
      head: `${d.lectures.length}번의 기업 강의, 수강생이 직접 만들고 끝납니다`,
      meta: `${ym('2026-04')} ~ 현재 · 주강사`,
      body: `<div class="facts">
          <div><b>${d.lectures.length}</b><span>기업·기관 강의</span></div>
          <div><b>${avg.toFixed(2)}</b><span>평균 만족도</span></div>
          <div><b>430+</b><span>누적 수강생</span></div>
        </div>
        <ul class="lec-list">${d.lectures.map((l) => { const pi = lecPh.findIndex((p) => p.lecture === l.title); return `<li${pi >= 0 ? ` class="has-ph" data-ph="${pi}" tabindex="0"` : ''} title="${esc(l.title)}"><span class="t">${esc(l.org)}${pi >= 0 ? '<i class="cam" aria-label="현장 사진 있음"></i>' : ''}</span><span class="k">${l.satisfaction ? esc(l.satisfaction) : ''}</span></li>`; }).join('')}</ul>`,
    },
    {
      head: '기업 AI 교육을 처음부터 끝까지 맡는 공동창업자',
      meta: `${short(fou.company)} · ${ym(fou.start)} ~ 현재`,
      body: `<ol class="steps">${fou.flow.map((f) => `<li>${esc(f)}</li>`).join('<li class="arr" aria-hidden="true"></li>')}</ol>
        <div class="facts"><div><b>${esc(fou.facts[0].value)}</b><span>교육을 맡긴 고객사</span></div></div>`,
    },
  ];

  const viewer = (list, label) => `<aside class="role-side reveal" aria-label="${label}">
      <figure class="v-main"><img class="v-img" alt=""><figcaption><b class="v-org"></b><span class="v-cap"></span><em class="v-date"></em></figcaption></figure>
      <div class="v-thumbs">${list.map((p, i) => `<button type="button" data-i="${i}" aria-label="${esc(p.org)} 사진 보기"><img loading="lazy" src="${esc(p.src)}" alt=""></button>`).join('')}</div>
    </aside>`;
  const roleHtml = ROLES.map(
    (r, i) => `<section class="role${i === 1 ? ' role-split' : ''}" id="role-${r.key}" data-role="${i}" style="--c:${r.color}">
      <div class="role-inner reveal">
        <div class="role-top"><h2 class="role-word">${r.name}</h2>
        <p class="role-head">${esc(sections[i].head)}</p>
        <p class="role-meta">${esc(sections[i].meta)}</p></div>
        <div class="role-main">${sections[i].body}</div>
      </div>${i === 1 ? viewer(lecPh, '강의 현장 사진') : ''}</section>`
  );
  const products = `<section class="products" id="products" style="--c:${ROLES[0].color}">
      <div class="block-head reveal"><h2>지금 돌아가는 것들</h2><p>필요하면 직접 만듭니다. 기획, 개발, 배포, 운영까지 한 사람이 끝까지.</p></div>
      ${platforms.map((p, i) => `<article class="prod reveal" id="prod-${i}">
        <div class="frame${p.tall ? ' tall' : ''}"><div class="bar"><i></i><i></i><i></i><span>${esc(p.media.host)}</span></div>
          ${p.media.video ? `<video muted loop playsinline preload="none" poster="${esc(p.media.poster)}" data-src="${esc(p.media.video)}" aria-label="${esc(p.title)} 화면 녹화"></video>` : `<img loading="lazy" src="${esc(p.media.image)}" alt="${esc(p.title)} 화면">`}
        </div>
        <div class="prod-text">
          <p class="r">${esc(p.role)} · ${ym(p.start)} ~</p>
          <h3>${esc(p.short || p.title)}</h3>
          <p class="s">${esc(p.oneLine || p.summary)}</p>
          <p class="big"><b>${esc(p.media.stat)}</b><span>${esc(p.media.statLabel)}</span></p>
          ${p.url ? `<a class="btn btn-ghost" href="${esc(p.url)}" target="_blank" rel="noopener">사이트 보기</a>` : ''}
        </div></article>`).join('')}
    </section>`;
  const acts = [...d.activities].sort((a, b) => b.date.localeCompare(a.date));
  const activities = `<section class="role role-split acts-block" id="activities" style="--c:#E8ECF5">
      <div class="role-inner reveal">
        <div class="role-top"><h2 class="role-word">Activities</h2>
        <p class="role-head">배우고, 멘토링하고, 심사합니다</p></div>
        <ul class="acts">${acts.map((a) => { const pi = actPh.findIndex((p) => p.lecture === a.event); return `<li${pi >= 0 ? ` class="has-ph" data-ph="${pi}" tabindex="0"` : ''}><b>${esc(a.role)}</b><span class="t">${esc(a.event)}${pi >= 0 ? '<i class="cam" aria-label="현장 사진 있음"></i>' : ''}</span><em>${ym(a.date)}</em></li>`; }).join('')}</ul>
      </div>${viewer(actPh, '활동 현장 사진')}</section>`;
  roleHtml.push(products, activities);
  $('#roles').innerHTML = roleHtml.join('');

  $('#milestones').innerHTML =
    d.milestones
      .map((m) => `<li class="reveal" style="--c:${ROLES[IDX[m.role]].color}"><span class="d">${esc(m.date)}</span><span class="l">${esc(m.label)}</span></li>`)
      .join('') + `<li class="next reveal"><span class="d">다음</span><span class="l">아직 비워 둔 갈래</span></li>`;

  const mail = $('#mail');
  mail.textContent = d.links.email;
  mail.href = `mailto:${d.links.email}`;
  $('#links').innerHTML = `<a class="btn btn-ghost" href="${esc(d.links.github)}" target="_blank" rel="noopener">GitHub</a>
    <a class="btn btn-ghost" href="${esc(d.links.blog)}" target="_blank" rel="noopener">블로그</a>`;
  $('#meta').innerHTML = `<p>${d.education.map((e) => `${esc(e.school)} ${esc(e.major)}`).join('')} <span>${d.certifications.map((c) => esc(c.name)).join(' · ')}</span></p>`;
  $('#updated').textContent = d.updated;
}

function initObservers() {
  const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = el.closest('.path-line,.numbers-grid') ? `${(i % 9) * 0.06}s` : '0s'; rv.observe(el); });

  // 화면 가운데에 걸린 구역이 지금 켤 빛을 정한다
  const zones = [['.hero', -1], ['.numbers', -1], ...ROLES.map((r, i) => [`#role-${r.key}`, i]), ['#products', 0], ['#activities', -2], ['.path', -2], ['.contact', -2]];
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const v = Number(e.target.dataset.zone);
      state.focus = v >= 0 ? v : -1;
      state.dim = v === -2;
      document.body.classList.toggle('reading', v !== -1);
    });
  }, { rootMargin: '-48% 0px -48% 0px' });
  zones.forEach(([sel, v]) => { const el = $(sel); if (el) { el.dataset.zone = v; io.observe(el); } });

  document.querySelectorAll('.hero-title a').forEach((a) => {
    a.addEventListener('pointerenter', () => (state.hover = Number(a.dataset.role)));
    a.addEventListener('pointerleave', () => (state.hover = -1));
    a.addEventListener('focus', () => (state.hover = Number(a.dataset.role)));
    a.addEventListener('blur', () => (state.hover = -1));
  });
}

/* ---------- 첫 화면: 실사 프리즘 이미지 + 코드로 얹는 빛 ---------- */
// 이미지(1920x1080) 안의 빛 좌표(비율). assets/hero/prism.jpg 에서 측정
const ART = { w: 1920, h: 1080, entry: [0.604, 0.424], exit: [0.752, 0.478],
  // ROLES 순서: Developer 파랑, Instructor 빨강, Founder 호박 (그림 속 세 빛줄기)
  ends: [[1.0, 0.79], [1.0, 0.561], [1.0, 0.621]] };

function initHero() {
  const stage = $('.stage'), img = $('#art'), canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  let dpr = 1, vw = 0, vh = 0, box = { x: 0, y: 0, s: 1 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const glow = [0, 0, 0, 0];
  const dust = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.2, v: 0.004 + Math.random() * 0.01, p: Math.random() * 6.28 }));
  // 빛 알갱이: 흰 빛을 타고 들어와 → 네 빛 중 하나로 나간다
  const photons = [];
  let nextSpawn = 0;

  function layout() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = vw * dpr; canvas.height = vh * dpr;
    const narrow = vw < 860;
    // 좁은 화면: 프리즘이 화면 폭의 70% 정도가 되게, 넓은 화면: 화면을 덮되 프리즘을 오른쪽으로 비켜 제목 자리를 만든다
    const s = narrow ? (vw * 0.72) / (0.28 * ART.w) : Math.max(vw / ART.w, vh / ART.h) * 1.02;
    const iw = ART.w * s, ih = ART.h * s;
    const x = narrow ? vw * 0.47 - 0.68 * iw : Math.min(0, vw - iw) + vw * 0.11;
    const y = narrow ? vh * 0.25 - 0.44 * ih : (vh - ih) / 2;
    box = { x, y, s };
    Object.assign(img.style, { width: `${iw}px`, height: `${ih}px`, left: `${x}px`, top: `${y}px` });
  }
  const P = (fx, fy) => [box.x + fx * ART.w * box.s + mouse.x * -14, box.y + fy * ART.h * box.s + mouse.y * -9];

  function streak(a, b, t, len, color, alpha, width) {
    const t0 = Math.max(0, t - len);
    const x0 = a[0] + (b[0] - a[0]) * t0, y0 = a[1] + (b[1] - a[1]) * t0;
    const x1 = a[0] + (b[0] - a[0]) * t, y1 = a[1] + (b[1] - a[1]) * t;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, color.replace('A', alpha));
    ctx.strokeStyle = g; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.fillStyle = color.replace('A', Math.min(1, alpha * 1.2));
    ctx.arc(x1, y1, width * 0.9, 0, 6.283); ctx.fill();
  }
  const rgba = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},A)`; };
  const COL = ROLES.map((r) => rgba(r.color));

  if (!reduce) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / vw * 2 - 1; mouse.ty = e.clientY / vh * 2 - 1; });
  layout();
  addEventListener('resize', layout);

  const t0 = performance.now();
  let last = t0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const t = (now - t0) / 1000;
    const fade = 1 - Math.min(Math.max((scrollY - vh * 0.25) / (vh * 0.6), 0), 1);
    stage.style.opacity = fade.toFixed(3);
    if (fade > 0.002) {
      mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3));
      mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));
      img.style.transform = `translate(${mouse.x * -14}px, ${mouse.y * -9}px)`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';

      const L = P(0, ART.entry[1]), E = P(...ART.entry), X = P(...ART.exit);
      const ends = ART.ends.map((e) => P(...e));

      // 도입(3초 안): 빛 머리가 흰 빛을 타고 들어와 프리즘에서 네 갈래로 갈라진다
      if (!reduce && t < 2.6) {
        const a = Math.min(t / 0.95, 1);
        if (a < 1) streak(L, E, a, 0.35, 'rgba(255,255,255,A)', 0.9, 3);
        const b = Math.min(Math.max((t - 0.95) / 1.2, 0), 1);
        if (b > 0 && b < 1) ends.forEach((en, i) => streak(X, en, b, 0.3, COL[i], 0.85, 2.6));
      }

      // 역할 단어에 올린 마우스 → 그 색 빛을 덧칠해 밝힌다
      ends.forEach((en, i) => {
        glow[i] += ((state.hover === i ? 1 : 0) - glow[i]) * (1 - Math.exp(-dt * 6));
        if (glow[i] > 0.01) {
          ctx.lineCap = 'round';
          for (const [w, a] of [[26, 0.16], [12, 0.35], [3.5, 0.95]]) {
            ctx.strokeStyle = COL[i].replace('A', a * glow[i]); ctx.lineWidth = w;
            ctx.beginPath(); ctx.moveTo(X[0], X[1]); ctx.lineTo(en[0], en[1]); ctx.stroke();
          }
          ctx.fillStyle = COL[i].replace('A', 0.5 * glow[i]);
          ctx.beginPath(); ctx.arc(X[0], X[1], 10, 0, 6.283); ctx.fill();
        }
      });

      // 빛 알갱이가 계속 흐른다(빛이 살아 있게)
      if (!reduce && t > 2.2 && t > nextSpawn) {
        photons.push({ k: 0, i: state.hover >= 0 ? state.hover : Math.floor(Math.random() * ROLES.length) });
        nextSpawn = t + 0.45 + Math.random() * 0.5;
      }
      for (let j = photons.length - 1; j >= 0; j--) {
        const ph = photons[j]; ph.k += dt * 0.55;
        if (ph.k < 1) streak(L, E, ph.k, 0.12, 'rgba(255,255,255,A)', 0.55, 2);
        else if (ph.k < 2.1) streak(X, ends[ph.i], (ph.k - 1) / 1.1, 0.14, COL[ph.i], 0.75, 2.2);
        else photons.splice(j, 1);
      }

      // 빛을 받는 먼지
      for (const d of dust) {
        if (!reduce) { d.y -= d.v * dt; if (d.y < 0) d.y = 1; }
        const tw = 0.35 + 0.35 * Math.sin(t * 1.3 + d.p);
        ctx.fillStyle = `rgba(210,225,255,${tw * 0.5})`;
        ctx.beginPath(); ctx.arc(d.x * vw + mouse.x * -6, d.y * vh + mouse.y * -4, d.r, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initHero();
