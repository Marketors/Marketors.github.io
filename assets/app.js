(() => {
  const state = {
    all: [],
    companies: {},
    byName: new Map(),
    period: 'all',
    company: 'all',
    moveType: 'all',
    search: '',
    sort: 'newest',
    view: 'flow',
    withPhotoOnly: false,
  };

  const els = {
    listShell: document.getElementById('listShell'),
    companyProfile: document.getElementById('companyProfile'),
    personProfile: document.getElementById('personProfile'),
    statMoves: document.getElementById('statMoves'),
    statCompanies: document.getElementById('statCompanies'),
    statReports: document.getElementById('statReports'),
    topHiring: document.getElementById('topHiring'),
    topLeaving: document.getElementById('topLeaving'),
    searchInput: document.getElementById('searchInput'),
    clearSearch: document.getElementById('clearSearch'),
    companySelect: document.getElementById('companySelect'),
    sortSelect: document.getElementById('sortSelect'),
    viewFlowBtn: document.getElementById('viewFlowBtn'),
    viewCompaniesBtn: document.getElementById('viewCompaniesBtn'),
    viewTimelineBtn: document.getElementById('viewTimelineBtn'),
    viewGridBtn: document.getElementById('viewGridBtn'),
    viewTableBtn: document.getElementById('viewTableBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    periodChips: document.getElementById('periodChips'),
    withPhotoOnly: document.getElementById('withPhotoOnly'),
    resultsCount: document.getElementById('resultsCount'),
    activeCompanyPill: document.getElementById('activeCompanyPill'),
    activeCompanyLabel: document.getElementById('activeCompanyLabel'),
    clearCompanyBtn: document.getElementById('clearCompanyBtn'),
    flowList: document.getElementById('flowList'),
    companyDirectory: document.getElementById('companyDirectory'),
    timelineList: document.getElementById('timelineList'),
    cardsGrid: document.getElementById('cardsGrid'),
    tableWrap: document.getElementById('tableWrap'),
    tableBody: document.getElementById('tableBody'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    modal: document.getElementById('detailModal'),
    modalBody: document.getElementById('modalBody'),
    modalClose: document.getElementById('modalClose'),
    themeToggle: document.getElementById('themeToggle'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
  };

  const PALETTE = ['#3b4be0', '#0284c7', '#0f766e', '#7c3aed', '#db2777', '#d97706', '#dc2626', '#16a34a', '#4f46e5', '#0d9488'];
  const TYPE_LABELS = {
    move: 'جابه‌جایی',
    promotion: 'ارتقا',
    new: 'سمت جدید',
    abroad: 'مهاجرت',
  };

  function toFaDigits(v) {
    return String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(str) {
    return String(str ?? '')
      .toLowerCase()
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/\u200c/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hashColor(str) {
    let h = 0;
    const s = String(str ?? '');
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return PALETTE[Math.abs(h) % PALETTE.length];
  }

  function getInitials(name) {
    const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '؟';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return parts[0][0] + ' ' + parts[parts.length - 1][0];
  }

  function getCompanyShort(name) {
    const meta = state.companies[name];
    if (meta && meta.short) return meta.short;
    const clean = String(name ?? '')
      .replace(/^(گروه صنعتی|گروه مالی|گروه تجاری|گروه|هلدینگ|شرکت|آژانس تبلیغاتی|آژانس|کانون تبلیغاتی|کانون|صنایع غذایی|خیریه)\s+/g, '')
      .trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '—';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return parts[0][0] + parts[1][0];
  }

  function renderCompanyLogo(name, sizeClass = '') {
    if (!name) return `<span class="co-logo-fallback ${sizeClass}" style="background:#94a3b8">؟</span>`;
    const meta = state.companies[name];
    const color = (meta && meta.color) ? meta.color : hashColor(name);
    const short = getCompanyShort(name);
    if (meta && meta.logo) {
      return `<img class="co-logo ${sizeClass}" src="${escapeHtml(meta.logo)}" alt="${escapeHtml(name)}" loading="lazy" />`;
    }
    return `<span class="co-logo-fallback ${sizeClass}" style="background:${color}">${escapeHtml(short)}</span>`;
  }

  function renderProfileLogoLg(name) {
    const meta = state.companies[name];
    const color = (meta && meta.color) ? meta.color : hashColor(name);
    const short = getCompanyShort(name);
    if (meta && meta.logo) {
      return `<img class="profile-logo-lg" src="${escapeHtml(meta.logo)}" alt="${escapeHtml(name)}" />`;
    }
    return `<div class="profile-logo-fallback" style="background:${color}">${escapeHtml(short)}</div>`;
  }

  function renderAvatarHtml(item) {
    if (item && item.image) {
      return `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />`;
    }
    const name = item ? item.name : '';
    return `<div class="avatar-fallback" style="background:linear-gradient(135deg, ${hashColor(name)}, #1e293b)">${escapeHtml(getInitials(name))}</div>`;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('marketors-theme', theme);
    const isDark = theme === 'dark';
    els.themeIconSun.hidden = isDark;
    els.themeIconMoon.hidden = !isDark;
  }

  function initTheme() {
    const saved = localStorage.getItem('marketors-theme');
    if (saved === 'dark' || saved === 'light') applyTheme(saved);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) applyTheme('dark');
    else applyTheme('light');
  }

  /* ==================== HASH NAVIGATION ==================== */
  function goHome() {
    if (location.hash && location.hash !== '#/') {
      location.hash = '#/';
    } else {
      handleRoute();
    }
  }

  function goCompany(name) {
    if (!name) return;
    location.hash = `#/company/${encodeURIComponent(name)}`;
  }

  function goPerson(name) {
    if (!name) return;
    location.hash = `#/person/${encodeURIComponent(name)}`;
  }

  function handleRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    if (raw.startsWith('company/')) {
      const name = decodeURIComponent(raw.slice('company/'.length));
      showCompanyPage(name);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (raw.startsWith('person/')) {
      const name = decodeURIComponent(raw.slice('person/'.length));
      showPersonPage(name);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    els.listShell.hidden = false;
    els.companyProfile.hidden = true;
    els.personProfile.hidden = true;
    render();
  }

  function copyShareLink(btn) {
    const url = location.href;
    navigator.clipboard?.writeText(url).then(() => {
      const old = btn.textContent;
      btn.textContent = 'کپی شد ✓';
      setTimeout(() => { btn.textContent = old; }, 1500);
    }).catch(() => {});
  }

  function buildChain(steps) {
    const chain = [];
    for (const s of steps) {
      if (s.from_company && chain[chain.length - 1] !== s.from_company) chain.push(s.from_company);
      if (s.to_company && chain[chain.length - 1] !== s.to_company) chain.push(s.to_company);
    }
    return chain;
  }

  /* ==================== DEDICATED COMPANY PAGE ==================== */
  function getCompanyStats(name) {
    const incoming = [];
    const outgoing = [];
    const promos = [];
    for (const x of state.all) {
      if (x.move_type === 'promotion') {
        if (x.to_company === name || x.from_company === name) promos.push(x);
      } else {
        if (x.to_company === name) incoming.push(x);
        if (x.from_company === name) outgoing.push(x);
      }
    }
    incoming.sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    outgoing.sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    promos.sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    return { incoming, outgoing, promos };
  }

  function showCompanyPage(companyName) {
    els.listShell.hidden = true;
    els.personProfile.hidden = true;
    els.companyProfile.hidden = false;

    const { incoming, outgoing, promos } = getCompanyStats(companyName);
    const net = incoming.length - outgoing.length;
    const netLabel = net > 0 ? `+${toFaDigits(net)}` : net < 0 ? `−${toFaDigits(Math.abs(net))}` : '۰';
    const domain = state.companies[companyName]?.domain;

    const renderPersonInRow = (item) => `
      <div class="co-person-row" data-go-person="${escapeHtml(item.name)}">
        <div class="flow-avatar">${renderAvatarHtml(item)}</div>
        <div class="co-person-body">
          <div class="co-person-top">
            <span class="co-person-name">${escapeHtml(item.name)}</span>
            <span class="co-person-date">${escapeHtml(item.period)}</span>
          </div>
          <div class="co-person-role">${escapeHtml(item.to_role || 'سمت ذکر نشده')}</div>
          ${item.from_company
            ? `<span class="co-person-other" data-go-company="${escapeHtml(item.from_company)}">از: ${renderCompanyLogo(item.from_company, 'sm')} ${escapeHtml(item.from_company)}</span>`
            : `<span class="co-person-other" style="opacity:.65">مبدأ ذکر نشده</span>`}
        </div>
      </div>`;

    const renderPersonOutRow = (item) => `
      <div class="co-person-row" data-go-person="${escapeHtml(item.name)}">
        <div class="flow-avatar">${renderAvatarHtml(item)}</div>
        <div class="co-person-body">
          <div class="co-person-top">
            <span class="co-person-name">${escapeHtml(item.name)}</span>
            <span class="co-person-date">${escapeHtml(item.period)}</span>
          </div>
          <div class="co-person-role">${item.from_role ? `سمت قبلی: ${escapeHtml(item.from_role)}` : 'سمت قبلی ذکر نشده'}</div>
          ${item.to_company
            ? `<span class="co-person-other" data-go-company="${escapeHtml(item.to_company)}">به: ${renderCompanyLogo(item.to_company, 'sm')} ${escapeHtml(item.to_company)}</span>`
            : ''}
        </div>
      </div>`;

    const renderPromoRow = (item) => `
      <div class="co-person-row" data-go-person="${escapeHtml(item.name)}">
        <div class="flow-avatar">${renderAvatarHtml(item)}</div>
        <div class="co-person-body">
          <div class="co-person-top">
            <span class="co-person-name">${escapeHtml(item.name)}</span>
            <span class="co-person-date">${escapeHtml(item.period)}</span>
          </div>
          <div class="co-person-role">${escapeHtml(item.from_role || '—')} ↑ <strong>${escapeHtml(item.to_role || '—')}</strong></div>
        </div>
      </div>`;

    els.companyProfile.innerHTML = `
      <div class="profile-nav">
        <button type="button" class="back-btn" id="coBackBtn">← بازگشت به همه جابه‌جایی‌ها</button>
        <div class="profile-actions">
          ${domain ? `<a class="ghost-btn" href="https://${escapeHtml(domain)}" target="_blank" rel="noopener noreferrer">وب‌سایت</a>` : ''}
          <button type="button" class="ghost-btn" id="coCopyBtn">کپی لینک صفحه</button>
        </div>
      </div>

      <div class="profile-hero">
        <div class="profile-hero-top">
          ${renderProfileLogoLg(companyName)}
          <div class="profile-title-block">
            <h2>${escapeHtml(companyName)}</h2>
            <p class="profile-subtitle">افرادی که به این شرکت پیوسته‌اند، از آن خارج شده‌اند یا در داخل مجموعه ارتقا یافته‌اند.</p>
          </div>
        </div>
        <div class="profile-stats">
          <div class="p-stat in"><strong>${toFaDigits(incoming.length)}</strong><span>ورودی (آمدند)</span></div>
          <div class="p-stat out"><strong>${toFaDigits(outgoing.length)}</strong><span>خروجی (رفتند)</span></div>
          <div class="p-stat promo"><strong>${toFaDigits(promos.length)}</strong><span>ارتقای داخلی</span></div>
          <div class="p-stat"><strong>${netLabel}</strong><span>تراز خالص</span></div>
        </div>
      </div>

      <div class="company-columns">
        <div class="flow-panel">
          <div class="flow-panel-head in">
            <h3>افرادی که آمدند (ورودی‌ها)</h3>
            <span class="co-chip-count">${toFaDigits(incoming.length)}</span>
          </div>
          <div class="panel-list">
            ${incoming.length ? incoming.map(renderPersonInRow).join('') : '<div class="empty-panel">ورودی ثبت‌شده‌ای وجود ندارد.</div>'}
          </div>
        </div>

        <div class="flow-panel">
          <div class="flow-panel-head out">
            <h3>افرادی که رفتند (خروجی‌ها)</h3>
            <span class="co-chip-count">${toFaDigits(outgoing.length)}</span>
          </div>
          <div class="panel-list">
            ${outgoing.length ? outgoing.map(renderPersonOutRow).join('') : '<div class="empty-panel">خروجی ثبت‌شده‌ای وجود ندارد.</div>'}
          </div>
        </div>

        ${promos.length ? `
          <div class="flow-panel promo-panel">
            <div class="flow-panel-head promo">
              <h3>ارتقا و تغییر سمت داخلی</h3>
              <span class="co-chip-count">${toFaDigits(promos.length)}</span>
            </div>
            <div class="panel-list">
              ${promos.map(renderPromoRow).join('')}
            </div>
          </div>` : ''}
      </div>
    `;

    els.companyProfile.querySelector('#coBackBtn').addEventListener('click', goHome);
    els.companyProfile.querySelector('#coCopyBtn').addEventListener('click', (e) => copyShareLink(e.currentTarget));
    wireProfileLinks(els.companyProfile);
  }

  /* ==================== DEDICATED PERSON PAGE ==================== */
  function showPersonPage(personName) {
    els.listShell.hidden = true;
    els.companyProfile.hidden = true;
    els.personProfile.hidden = false;

    const key = normalizeText(personName);
    const items = (state.byName.get(key) || []).slice()
      .sort((a, b) => a.date_gregorian.localeCompare(b.date_gregorian));

    if (items.length === 0) {
      els.personProfile.innerHTML = `
        <div class="profile-nav">
          <button type="button" class="back-btn" id="pBackBtn">← بازگشت</button>
        </div>
        <div class="empty-state">
          <div class="empty-title">فردی با نام «${escapeHtml(personName)}» یافت نشد</div>
          <button type="button" class="primary-btn" id="pHomeBtn">بازگشت به صفحه اصلی</button>
        </div>`;
      els.personProfile.querySelector('#pBackBtn').addEventListener('click', goHome);
      els.personProfile.querySelector('#pHomeBtn').addEventListener('click', goHome);
      return;
    }

    const latestWithImg = [...items].reverse().find((x) => x.image) || items[items.length - 1];
    const displayName = latestWithImg.name;
    const latest = items[items.length - 1];
    const chain = buildChain(items);
    const directLinkedin = items.find((x) => x.linkedin)?.linkedin;
    const linkedinUrl = directLinkedin || `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(displayName)}`;
    const linkedinLabel = directLinkedin ? 'پروفایل لینکدین' : 'جستجو در لینکدین';

    const chainHtml = chain.map((co, idx) =>
      `${idx > 0 ? '<span class="tl-chain-arrow">←</span>' : ''}<span class="card-co-pill clickable" data-go-company="${escapeHtml(co)}">${renderCompanyLogo(co, 'sm')}<span>${escapeHtml(co)}</span></span>`
    ).join('');

    const timelineHtml = items.map((s) => `
      <div class="pt-card">
        <div class="tl-step-head">
          <span class="tl-step-date">${escapeHtml(s.period)} — انتشار: ${escapeHtml(s.date_jalali)} (${escapeHtml(s.date_gregorian)})</span>
          <span class="tl-step-actions">
            <span class="move-type-badge ${s.move_type}">${TYPE_LABELS[s.move_type] || ''}</span>
            <a class="tl-step-link" href="${escapeHtml(s.source_url)}" target="_blank" rel="noopener noreferrer">مقاله منبع ←</a>
          </span>
        </div>
        ${renderRouteBar(s, true)}
        <p class="pt-summary">${escapeHtml(s.summary)}</p>
      </div>`).join('');

    els.personProfile.innerHTML = `
      <div class="profile-nav">
        <button type="button" class="back-btn" id="pBackBtn">← بازگشت به همه جابه‌جایی‌ها</button>
        <div class="profile-actions">
          <a class="ghost-btn" href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${linkedinLabel}</a>
          <button type="button" class="ghost-btn" id="pCopyBtn">کپی لینک صفحه</button>
        </div>
      </div>

      <div class="profile-hero">
        <div class="profile-hero-top">
          <div class="profile-photo-lg">${renderAvatarHtml(latestWithImg)}</div>
          <div class="profile-title-block">
            <h2>${escapeHtml(displayName)}</h2>
            <p class="profile-subtitle">
              آخرین موقعیت ثبت‌شده: <strong>${escapeHtml(latest.to_role || '—')}</strong>
              ${latest.to_company ? ` در <strong>${escapeHtml(latest.to_company)}</strong>` : ''}
            </p>
          </div>
        </div>
        <div class="profile-stats">
          <div class="p-stat promo"><strong>${toFaDigits(items.length)}</strong><span>گزارش ثبت‌شده</span></div>
          <div class="p-stat in"><strong>${toFaDigits(chain.length)}</strong><span>شرکت در مسیر</span></div>
          <div class="p-stat"><strong>${escapeHtml(items[0].period)}</strong><span>اولین گزارش</span></div>
          <div class="p-stat"><strong>${escapeHtml(latest.period)}</strong><span>آخرین گزارش</span></div>
        </div>
        <div class="person-chain-box">
          <div class="person-chain-label">مسیر کامل جابه‌جایی (روی هر شرکت کلیک کنید تا ورودی و خروجی آن شرکت را ببینید):</div>
          <div class="tl-chain">${chainHtml}</div>
        </div>
      </div>

      <div class="person-timeline-full">${timelineHtml}</div>
    `;

    els.personProfile.querySelector('#pBackBtn').addEventListener('click', goHome);
    els.personProfile.querySelector('#pCopyBtn').addEventListener('click', (e) => copyShareLink(e.currentTarget));
    wireProfileLinks(els.personProfile);
  }

  function wireProfileLinks(root) {
    root.querySelectorAll('[data-go-company], [data-filter-co]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const co = el.dataset.goCompany || el.dataset.filterCo;
        if (co) goCompany(co);
      });
    });
    root.querySelectorAll('[data-go-person]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-go-company], [data-filter-co], a')) return;
        const p = el.dataset.goPerson;
        if (p) goPerson(p);
      });
    });
  }

  /* ==================== STATS & FILTERS ==================== */
  function renderStats() {
    const uniqueCompanies = new Set();
    for (const x of state.all) {
      if (x.from_company) uniqueCompanies.add(x.from_company);
      if (x.to_company) uniqueCompanies.add(x.to_company);
    }
    const uniqueReports = new Set(state.all.map((x) => x.source_slug)).size;
    els.statMoves.textContent = toFaDigits(state.all.length);
    els.statCompanies.textContent = toFaDigits(uniqueCompanies.size);
    els.statReports.textContent = toFaDigits(uniqueReports);

    const sorted = [...uniqueCompanies].sort((a, b) => a.localeCompare(b, 'fa'));
    els.companySelect.innerHTML = `<option value="all">مشاهده شرکت… (${toFaDigits(sorted.length)})</option>` +
      sorted.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }

  function renderInsights() {
    const toCounts = new Map();
    const fromCounts = new Map();
    for (const x of state.all) {
      if (x.to_company && x.move_type !== 'abroad') toCounts.set(x.to_company, (toCounts.get(x.to_company) || 0) + 1);
      if (x.from_company && x.move_type !== 'promotion') fromCounts.set(x.from_company, (fromCounts.get(x.from_company) || 0) + 1);
    }
    const topTo = [...toCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const topFrom = [...fromCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

    const makeChips = (items) => items.map(([name, cnt]) => `
      <button type="button" class="co-chip" data-go-company="${escapeHtml(name)}">
        ${renderCompanyLogo(name, 'sm')}
        <span>${escapeHtml(name)}</span>
        <span class="co-chip-count">${toFaDigits(cnt)}</span>
      </button>`).join('');

    els.topHiring.innerHTML = makeChips(topTo);
    els.topLeaving.innerHTML = makeChips(topFrom);
    wireProfileLinks(els.topHiring);
    wireProfileLinks(els.topLeaving);
  }

  function buildPeriodChips() {
    const counts = new Map();
    const order = [];
    const sorted = [...state.all].sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    for (const item of sorted) {
      if (!counts.has(item.period)) { counts.set(item.period, 0); order.push(item.period); }
      counts.set(item.period, counts.get(item.period) + 1);
    }
    const chips = [
      { key: 'all', label: 'همه دوره‌ها', count: state.all.length },
      ...order.map((p) => ({ key: p, label: p, count: counts.get(p) })),
    ];
    els.periodChips.innerHTML = chips.map((c) => `
      <button type="button" class="chip ${state.period === c.key ? 'active' : ''}" data-period="${escapeHtml(c.key)}">
        <span>${escapeHtml(c.label)}</span>
        <span class="chip-count">${toFaDigits(c.count)}</span>
      </button>`).join('');

    els.periodChips.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.period = btn.dataset.period;
        buildPeriodChips();
        render();
      });
    });
  }

  function getFiltered() {
    const q = normalizeText(state.search);
    let list = state.all.filter((item) => {
      if (state.period !== 'all' && item.period !== state.period) return false;
      if (state.moveType !== 'all' && item.move_type !== state.moveType) return false;
      if (state.company !== 'all' && item.from_company !== state.company && item.to_company !== state.company) return false;
      if (state.withPhotoOnly && !item.image) return false;
      if (!q) return true;
      const hay = normalizeText(`${item.name} ${item.from_company} ${item.from_role} ${item.to_company} ${item.to_role} ${item.summary} ${item.period} ${item.date_jalali}`);
      return hay.includes(q);
    });

    if (state.sort === 'newest') list.sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian) || a.id - b.id);
    else if (state.sort === 'oldest') list.sort((a, b) => a.date_gregorian.localeCompare(b.date_gregorian) || a.id - b.id);
    else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    else if (state.sort === 'to_company') list.sort((a, b) => (a.to_company || '').localeCompare(b.to_company || '', 'fa'));
    return list;
  }

  function renderRouteBar(item, large = false) {
    const sz = large ? 'lg' : '';
    const isPromo = item.move_type === 'promotion';
    const hasFrom = Boolean(item.from_company);
    const arrow = isPromo ? '↑' : '←';

    const fromHtml = hasFrom
      ? `<div class="co-box clickable" data-go-company="${escapeHtml(item.from_company)}" title="صفحه شرکت ${escapeHtml(item.from_company)}">
          ${renderCompanyLogo(item.from_company, sz)}
          <div class="co-box-text">
            <div class="co-name">${escapeHtml(item.from_company)}</div>
            <div class="co-role">${escapeHtml(item.from_role || 'سمت قبلی ذکر نشده')}</div>
          </div>
        </div>`
      : `<div class="co-box empty">
          ${renderCompanyLogo('', sz)}
          <div class="co-box-text">
            <div class="co-name">مبدأ ذکر نشده</div>
            <div class="co-role">—</div>
          </div>
        </div>`;

    const toHtml = `<div class="co-box to clickable" data-go-company="${escapeHtml(item.to_company)}" title="صفحه شرکت ${escapeHtml(item.to_company)}">
      ${renderCompanyLogo(item.to_company, sz)}
      <div class="co-box-text">
        <div class="co-name">${escapeHtml(item.to_company || '—')}</div>
        <div class="co-role">${escapeHtml(item.to_role || '')}</div>
      </div>
    </div>`;

    return `<div class="route-bar">${fromHtml}<div class="route-arrow ${isPromo ? 'promotion' : ''}">${arrow}</div>${toHtml}</div>`;
  }

  function setView(view) {
    state.view = view;
    els.viewFlowBtn.classList.toggle('active', view === 'flow');
    els.viewCompaniesBtn.classList.toggle('active', view === 'companies');
    els.viewTimelineBtn.classList.toggle('active', view === 'timeline');
    els.viewGridBtn.classList.toggle('active', view === 'grid');
    els.viewTableBtn.classList.toggle('active', view === 'table');
    render();
  }

  function renderCompanyDirectory() {
    const q = normalizeText(state.search);
    const map = new Map();
    for (const x of state.all) {
      if (state.period !== 'all' && x.period !== state.period) continue;
      const add = (co, field) => {
        if (!co) return;
        if (!map.has(co)) map.set(co, { name: co, inCount: 0, outCount: 0, promoCount: 0, people: [] });
        const rec = map.get(co);
        rec[field]++;
        if (rec.people.length < 8 && !rec.people.some((p) => p.name === x.name)) rec.people.push(x);
      };
      if (x.move_type === 'promotion') {
        add(x.to_company || x.from_company, 'promoCount');
      } else {
        add(x.to_company, 'inCount');
        add(x.from_company, 'outCount');
      }
    }

    let list = [...map.values()].filter((c) => !q || normalizeText(c.name).includes(q));
    if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    else list.sort((a, b) => (b.inCount + b.outCount + b.promoCount) - (a.inCount + a.outCount + a.promoCount));

    els.resultsCount.textContent = `نمایش ${toFaDigits(list.length)} شرکت (روی هر شرکت کلیک کنید تا ورودی و خروجی آن را ببینید)`;
    if (list.length === 0) { els.emptyState.hidden = false; return; }
    els.emptyState.hidden = true;
    els.companyDirectory.hidden = false;

    els.companyDirectory.innerHTML = list.map((c) => {
      const total = c.inCount + c.outCount + c.promoCount;
      const avatars = c.people.slice(0, 6).map((p) => `<div class="mini-avatar" title="${escapeHtml(p.name)}">${renderAvatarHtml(p)}</div>`).join('');
      return `
        <article class="co-dir-card" data-go-company="${escapeHtml(c.name)}">
          <div class="co-dir-head">
            ${renderCompanyLogo(c.name, 'lg')}
            <div>
              <div class="co-dir-name">${escapeHtml(c.name)}</div>
              <div class="co-dir-total">${toFaDigits(total)} رویداد ثبت‌شده</div>
            </div>
          </div>
          <div class="co-dir-stats">
            <div class="co-stat in"><strong>${toFaDigits(c.inCount)}</strong>ورودی</div>
            <div class="co-stat out"><strong>${toFaDigits(c.outCount)}</strong>خروجی</div>
            <div class="co-stat promo"><strong>${toFaDigits(c.promoCount)}</strong>ارتقا</div>
          </div>
          <div class="co-dir-avatars">${avatars}</div>
        </article>`;
    }).join('');

    wireProfileLinks(els.companyDirectory);
  }

  function renderTimeline() {
    const q = normalizeText(state.search);
    const groups = [];
    for (const [, items] of state.byName.entries()) {
      if (items.length < 2) continue;
      const steps = items.slice().sort((a, b) => a.date_gregorian.localeCompare(b.date_gregorian));
      if (state.withPhotoOnly && !steps.some((s) => s.image)) continue;
      if (state.period !== 'all' && !steps.some((s) => s.period === state.period)) continue;
      if (state.moveType !== 'all' && !steps.some((s) => s.move_type === state.moveType)) continue;
      if (q) {
        const hay = normalizeText(steps.map((s) => `${s.name} ${s.from_company} ${s.from_role} ${s.to_company} ${s.to_role} ${s.summary} ${s.period}`).join(' '));
        if (!hay.includes(q)) continue;
      }
      groups.push({ name: steps[steps.length - 1].name, steps });
    }

    if (state.sort === 'name') groups.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    else if (state.sort === 'oldest') groups.sort((a, b) => a.steps[0].date_gregorian.localeCompare(b.steps[0].date_gregorian));
    else groups.sort((a, b) => b.steps[b.steps.length - 1].date_gregorian.localeCompare(a.steps[a.steps.length - 1].date_gregorian));

    els.resultsCount.textContent = `نمایش ${toFaDigits(groups.length)} فرد دارای چند جابه‌جایی ثبت‌شده`;
    if (groups.length === 0) { els.emptyState.hidden = false; return; }
    els.emptyState.hidden = true;
    els.timelineList.hidden = false;

    els.timelineList.innerHTML = groups.map(({ name, steps }) => {
      const latestWithImg = [...steps].reverse().find((s) => s.image) || steps[steps.length - 1];
      const chain = buildChain(steps);
      const chainHtml = chain.map((co, idx) =>
        `${idx > 0 ? '<span class="tl-chain-arrow">←</span>' : ''}<span class="card-co-pill clickable" data-go-company="${escapeHtml(co)}">${renderCompanyLogo(co, 'sm')}<span>${escapeHtml(co)}</span></span>`
      ).join('');

      const stepsHtml = steps.map((s) => `
        <div class="tl-step">
          <div class="tl-step-head">
            <span class="tl-step-date">${escapeHtml(s.period)} (${escapeHtml(s.date_jalali)})</span>
            <span class="tl-step-actions">
              <span class="move-type-badge ${s.move_type}">${TYPE_LABELS[s.move_type] || ''}</span>
              <a class="tl-step-link" href="${escapeHtml(s.source_url)}" target="_blank" rel="noopener noreferrer">منبع</a>
            </span>
          </div>
          ${renderRouteBar(s)}
        </div>`).join('');

      return `
        <article class="timeline-card">
          <div class="tl-header" data-go-person="${escapeHtml(name)}" style="cursor:pointer">
            <div class="tl-avatar">${renderAvatarHtml(latestWithImg)}</div>
            <div class="tl-head-info">
              <div class="tl-name-row">
                <h2 class="tl-name">${escapeHtml(name)}</h2>
                <span class="tl-count">${toFaDigits(steps.length)} گزارش ←</span>
              </div>
              <div class="tl-chain">${chainHtml}</div>
            </div>
          </div>
          <div class="tl-steps">${stepsHtml}</div>
        </article>`;
    }).join('');

    wireProfileLinks(els.timelineList);
  }

  function render() {
    els.flowList.hidden = true;
    els.companyDirectory.hidden = true;
    els.timelineList.hidden = true;
    els.cardsGrid.hidden = true;
    els.tableWrap.hidden = true;
    els.activeCompanyPill.hidden = true;

    if (state.view === 'companies') { renderCompanyDirectory(); return; }
    if (state.view === 'timeline') { renderTimeline(); return; }

    const list = getFiltered();
    els.resultsCount.textContent = `نمایش ${toFaDigits(list.length)} مورد از ${toFaDigits(state.all.length)} جابه‌جایی`;

    if (list.length === 0) { els.emptyState.hidden = false; return; }
    els.emptyState.hidden = true;

    if (state.view === 'flow') {
      els.flowList.hidden = false;
      els.flowList.innerHTML = list.map((item) => {
        const count = (state.byName.get(normalizeText(item.name)) || []).length;
        return `
          <article class="flow-row" data-go-person="${escapeHtml(item.name)}" tabindex="0" role="button">
            <div class="flow-person">
              <div class="flow-avatar">${renderAvatarHtml(item)}</div>
              <div class="flow-person-info">
                <div class="flow-name">${escapeHtml(item.name)}</div>
                <div class="flow-sub">
                  <span class="move-type-badge ${item.move_type}">${TYPE_LABELS[item.move_type] || ''}</span>
                  ${count > 1 ? `<span>• ${toFaDigits(count)} گزارش</span>` : ''}
                </div>
              </div>
            </div>
            ${renderRouteBar(item)}
            <div class="flow-date">
              <strong>${escapeHtml(item.period)}</strong>
              <span>${escapeHtml(item.date_jalali)}</span>
            </div>
          </article>`;
      }).join('');
      wireProfileLinks(els.flowList);
    } else if (state.view === 'grid') {
      els.cardsGrid.hidden = false;
      els.cardsGrid.innerHTML = list.map((item) => {
        const count = (state.byName.get(normalizeText(item.name)) || []).length;
        return `
          <article class="card" data-go-person="${escapeHtml(item.name)}" tabindex="0" role="button">
            <div class="card-media">
              ${renderAvatarHtml(item)}
              <span class="card-badge">${escapeHtml(item.period)}</span>
              ${count > 1 ? `<span class="multi-badge">${toFaDigits(count)} جابه‌جایی</span>` : ''}
            </div>
            <div class="card-body">
              <h2 class="card-name">${escapeHtml(item.name)}</h2>
              <div class="card-route">
                ${item.from_company ? `<span class="card-co-pill" data-go-company="${escapeHtml(item.from_company)}">${renderCompanyLogo(item.from_company, 'sm')}<span>${escapeHtml(item.from_company)}</span></span><span class="card-arrow">←</span>` : ''}
                <span class="card-co-pill to" data-go-company="${escapeHtml(item.to_company)}">${renderCompanyLogo(item.to_company, 'sm')}<span>${escapeHtml(item.to_company || '—')}</span></span>
              </div>
              <p class="card-summary">${escapeHtml(item.summary)}</p>
              <div class="card-footer">
                <span>${escapeHtml(item.date_jalali)}</span>
                <span class="card-source">صفحه فرد ←</span>
              </div>
            </div>
          </article>`;
      }).join('');
      wireProfileLinks(els.cardsGrid);
    } else {
      els.tableWrap.hidden = false;
      els.tableBody.innerHTML = list.map((item) => `
        <tr data-go-person="${escapeHtml(item.name)}">
          <td>
            <div class="table-person">
              <div class="table-avatar">${renderAvatarHtml(item)}</div>
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <span class="move-type-badge ${item.move_type}" style="margin-inline-start:4px">${TYPE_LABELS[item.move_type] || ''}</span>
              </div>
            </div>
          </td>
          <td>
            ${item.from_company
              ? `<div class="table-co" data-go-company="${escapeHtml(item.from_company)}" style="cursor:pointer">${renderCompanyLogo(item.from_company, 'sm')}<div><strong>${escapeHtml(item.from_company)}</strong><span class="table-co-role">${escapeHtml(item.from_role || '')}</span></div></div>`
              : '<span style="color:var(--text-subtle)">—</span>'}
          </td>
          <td>
            <div class="table-co" data-go-company="${escapeHtml(item.to_company)}" style="cursor:pointer">${renderCompanyLogo(item.to_company, 'sm')}<div><strong>${escapeHtml(item.to_company || '—')}</strong><span class="table-co-role">${escapeHtml(item.to_role || '')}</span></div></div>
          </td>
          <td class="table-date">${escapeHtml(item.period)}<span class="table-date-sub">${escapeHtml(item.date_jalali)}</span></td>
          <td><a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">منبع</a></td>
        </tr>`).join('');
      wireProfileLinks(els.tableBody);
    }
  }

  function exportCsv() {
    const list = getFiltered();
    const header = ['id', 'name', 'move_type', 'from_company', 'from_role', 'to_company', 'to_role', 'period', 'date_jalali', 'date_gregorian', 'summary', 'source_url'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [header.join(','), ...list.map((it) => header.map((k) => esc(it[k])).join(','))];
    const blob = new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marketing-moves.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function wireEvents() {
    window.addEventListener('hashchange', handleRoute);

    els.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      els.clearSearch.hidden = !state.search;
      render();
    });
    els.clearSearch.addEventListener('click', () => {
      state.search = '';
      els.searchInput.value = '';
      els.clearSearch.hidden = true;
      els.searchInput.focus();
      render();
    });
    els.companySelect.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val && val !== 'all') {
        goCompany(val);
        e.target.value = 'all';
      }
    });
    els.clearCompanyBtn.addEventListener('click', () => { state.company = 'all'; render(); });
    els.sortSelect.addEventListener('change', (e) => { state.sort = e.target.value; render(); });
    els.withPhotoOnly.addEventListener('change', (e) => { state.withPhotoOnly = e.target.checked; render(); });
    els.viewFlowBtn.addEventListener('click', () => setView('flow'));
    els.viewCompaniesBtn.addEventListener('click', () => setView('companies'));
    els.viewTimelineBtn.addEventListener('click', () => setView('timeline'));
    els.viewGridBtn.addEventListener('click', () => setView('grid'));
    els.viewTableBtn.addEventListener('click', () => setView('table'));
    document.querySelectorAll('.type-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.moveType = btn.dataset.type;
        document.querySelectorAll('.type-pill').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });
    els.resetFiltersBtn.addEventListener('click', () => {
      state.period = 'all';
      state.company = 'all';
      state.moveType = 'all';
      state.search = '';
      state.withPhotoOnly = false;
      els.searchInput.value = '';
      els.clearSearch.hidden = true;
      els.companySelect.value = 'all';
      els.withPhotoOnly.checked = false;
      document.querySelectorAll('.type-pill').forEach((b) => b.classList.toggle('active', b.dataset.type === 'all'));
      buildPeriodChips();
      render();
    });
    els.exportCsvBtn.addEventListener('click', exportCsv);
    els.themeToggle.addEventListener('click', () => {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  async function init() {
    initTheme();
    wireEvents();
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('data/people.json', { cache: 'no-store' }),
        fetch('data/companies.json', { cache: 'no-store' }),
      ]);
      state.all = await pRes.json();
      state.companies = cRes.ok ? await cRes.json() : {};
      state.byName = new Map();
      for (const item of state.all) {
        const key = normalizeText(item.name);
        if (!state.byName.has(key)) state.byName.set(key, []);
        state.byName.get(key).push(item);
      }
      renderStats();
      renderInsights();
      const multiCount = [...state.byName.values()].filter((arr) => arr.length >= 2).length;
      els.viewTimelineBtn.textContent = `مسیر شغلی (${toFaDigits(multiCount)})`;
      buildPeriodChips();
      handleRoute();
    } catch (err) {
      els.resultsCount.textContent = 'خطا در بارگذاری داده‌ها.';
      console.error(err);
    }
  }

  init();
})();
