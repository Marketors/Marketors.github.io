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
    const clean = String(name ?? '').replace(/^(گروه صنعتی|گروه مالی|گروه تجاری|گروه|هلدینگ|شرکت|آژانس تبلیغاتی|آژانس|کانون تبلیغاتی|کانون|صنایع غذایی|خیریه)\s+/g, '').trim();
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

  function renderAvatarHtml(item) {
    if (item.image) {
      return `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />`;
    }
    return `<div class="avatar-fallback" style="background:linear-gradient(135deg, ${hashColor(item.name)}, #1e293b)">${escapeHtml(getInitials(item.name))}</div>`;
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

  function setCompanyFilter(name) {
    state.company = (state.company === name && name !== 'all') ? 'all' : name;
    els.companySelect.value = state.company;
    renderInsights();
    render();
  }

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

    // Populate company dropdown
    const sorted = [...uniqueCompanies].sort((a, b) => a.localeCompare(b, 'fa'));
    els.companySelect.innerHTML = `<option value="all">همه شرکت‌ها (${toFaDigits(sorted.length)})</option>` +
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
      <button type="button" class="co-chip ${state.company === name ? 'active' : ''}" data-company="${escapeHtml(name)}">
        ${renderCompanyLogo(name, 'sm')}
        <span>${escapeHtml(name)}</span>
        <span class="co-chip-count">${toFaDigits(cnt)}</span>
      </button>`).join('');

    els.topHiring.innerHTML = makeChips(topTo);
    els.topLeaving.innerHTML = makeChips(topFrom);

    document.querySelectorAll('.co-chip').forEach((btn) => {
      btn.addEventListener('click', () => setCompanyFilter(btn.dataset.company));
    });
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
      ? `<div class="co-box clickable" data-filter-co="${escapeHtml(item.from_company)}" title="نمایش جابه‌جایی‌های ${escapeHtml(item.from_company)}">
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

    const toHtml = `<div class="co-box to clickable" data-filter-co="${escapeHtml(item.to_company)}" title="نمایش جابه‌جایی‌های ${escapeHtml(item.to_company)}">
      ${renderCompanyLogo(item.to_company, sz)}
      <div class="co-box-text">
        <div class="co-name">${escapeHtml(item.to_company || '—')}</div>
        <div class="co-role">${escapeHtml(item.to_role || '')}</div>
      </div>
    </div>`;

    return `<div class="route-bar">${fromHtml}<div class="route-arrow ${isPromo ? 'promotion' : ''}">${arrow}</div>${toHtml}</div>`;
  }

  function wireCompanyBoxClicks(root) {
    root.querySelectorAll('[data-filter-co]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const co = el.dataset.filterCo;
        if (co) setCompanyFilter(co);
      });
    });
  }

  function openModal(item) {
    const history = (state.byName.get(normalizeText(item.name)) || []).slice()
      .sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    const otherMoves = history.filter((h) => h.id !== item.id);

    const historyHtml = otherMoves.length
      ? `<div class="history-box">
          <h3>سایر جابه‌جایی‌های ثبت‌شده برای ${escapeHtml(item.name)}</h3>
          ${otherMoves.map((h) => `
            <div class="history-item">
              <div class="history-item-head">
                <span>${escapeHtml(h.period)} (${escapeHtml(h.date_jalali)})</span>
                <span class="move-type-badge ${h.move_type}">${TYPE_LABELS[h.move_type] || ''}</span>
              </div>
              ${renderRouteBar(h)}
            </div>`).join('')}
        </div>`
      : '';

    els.modalBody.innerHTML = `
      <div class="modal-head">
        <div class="modal-photo">${renderAvatarHtml(item)}</div>
        <div class="modal-title-wrap">
          <h2 id="modalName">${escapeHtml(item.name)}</h2>
          <div class="modal-pills">
            <span class="move-type-badge ${item.move_type}">${TYPE_LABELS[item.move_type] || ''}</span>
            <span class="pill">${escapeHtml(item.period)}</span>
            <span class="pill pill-muted">${escapeHtml(item.date_jalali)}</span>
            <span class="pill pill-muted" dir="ltr">${escapeHtml(item.date_gregorian)}</span>
          </div>
        </div>
      </div>
      <div class="modal-route">${renderRouteBar(item, true)}</div>
      <p class="modal-summary">${escapeHtml(item.summary)}</p>
      ${historyHtml}
      <div class="modal-source">
        <span>منبع: ${escapeHtml(item.source_title)}</span>
        <a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">مشاهده مقاله اصلی ←</a>
      </div>
    `;
    wireCompanyBoxClicks(els.modalBody);
    els.modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    els.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function setView(view) {
    state.view = view;
    els.viewFlowBtn.classList.toggle('active', view === 'flow');
    els.viewTimelineBtn.classList.toggle('active', view === 'timeline');
    els.viewGridBtn.classList.toggle('active', view === 'grid');
    els.viewTableBtn.classList.toggle('active', view === 'table');
    render();
  }

  function buildChain(steps) {
    const chain = [];
    for (const s of steps) {
      if (s.from_company && chain[chain.length - 1] !== s.from_company) chain.push(s.from_company);
      if (s.to_company && chain[chain.length - 1] !== s.to_company) chain.push(s.to_company);
    }
    return chain;
  }

  function renderTimeline() {
    const q = normalizeText(state.search);
    const groups = [];
    for (const [, items] of state.byName.entries()) {
      if (items.length < 2) continue;
      const steps = items.slice().sort((a, b) => a.date_gregorian.localeCompare(b.date_gregorian));
      if (state.withPhotoOnly && !steps.some((s) => s.image)) continue;
      if (state.company !== 'all' && !steps.some((s) => s.from_company === state.company || s.to_company === state.company)) continue;
      if (state.period !== 'all' && !steps.some((s) => s.period === state.period)) continue;
      if (state.moveType !== 'all' && !steps.some((s) => s.move_type === state.moveType)) continue;
      if (q) {
        const hay = normalizeText(steps.map((s) => `${s.name} ${s.from_company} ${s.from_role} ${s.to_company} ${s.to_role} ${s.summary} ${s.period}`).join(' '));
        if (!hay.includes(q)) continue;
      }
      groups.push({ name: steps[steps.length - 1].name, steps });
    }

    if (state.sort === 'name') {
      groups.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    } else if (state.sort === 'oldest') {
      groups.sort((a, b) => a.steps[0].date_gregorian.localeCompare(b.steps[0].date_gregorian));
    } else {
      groups.sort((a, b) => b.steps[b.steps.length - 1].date_gregorian.localeCompare(a.steps[a.steps.length - 1].date_gregorian));
    }

    els.resultsCount.textContent = `نمایش ${toFaDigits(groups.length)} فرد دارای چند جابه‌جایی ثبت‌شده`;
    if (groups.length === 0) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;
    els.timelineList.hidden = false;

    els.timelineList.innerHTML = groups.map(({ name, steps }) => {
      const latestWithImg = [...steps].reverse().find((s) => s.image) || steps[steps.length - 1];
      const chain = buildChain(steps);
      const chainHtml = chain.map((co, idx) =>
        `${idx > 0 ? '<span class="tl-chain-arrow">←</span>' : ''}<span class="card-co-pill clickable" data-filter-co="${escapeHtml(co)}">${renderCompanyLogo(co, 'sm')}<span>${escapeHtml(co)}</span></span>`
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
          <div class="tl-header">
            <div class="tl-avatar">${renderAvatarHtml(latestWithImg)}</div>
            <div class="tl-head-info">
              <div class="tl-name-row">
                <h2 class="tl-name">${escapeHtml(name)}</h2>
                <span class="tl-count">${toFaDigits(steps.length)} گزارش</span>
              </div>
              <div class="tl-chain">${chainHtml}</div>
            </div>
          </div>
          <div class="tl-steps">${stepsHtml}</div>
        </article>`;
    }).join('');

    wireCompanyBoxClicks(els.timelineList);
  }

  function render() {
    els.flowList.hidden = true;
    els.timelineList.hidden = true;
    els.cardsGrid.hidden = true;
    els.tableWrap.hidden = true;

    if (state.company !== 'all') {
      els.activeCompanyPill.hidden = false;
      els.activeCompanyLabel.textContent = `شرکت: ${state.company}`;
    } else {
      els.activeCompanyPill.hidden = true;
    }

    if (state.view === 'timeline') {
      renderTimeline();
      return;
    }

    const list = getFiltered();
    els.resultsCount.textContent = `نمایش ${toFaDigits(list.length)} مورد از ${toFaDigits(state.all.length)} جابه‌جایی`;

    if (list.length === 0) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;

    if (state.view === 'flow') {
      els.flowList.hidden = false;
      els.flowList.innerHTML = list.map((item) => {
        const count = (state.byName.get(normalizeText(item.name)) || []).length;
        return `
          <article class="flow-row" data-id="${item.id}" tabindex="0" role="button">
            <div class="flow-person">
              <div class="flow-avatar">${renderAvatarHtml(item)}</div>
              <div class="flow-person-info">
                <div class="flow-name">${escapeHtml(item.name)}</div>
                <div class="flow-sub">
                  <span class="move-type-badge ${item.move_type}">${TYPE_LABELS[item.move_type] || ''}</span>
                  ${count > 1 ? `<span>• ${toFaDigits(count)} رکورد</span>` : ''}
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

      wireCompanyBoxClicks(els.flowList);
      els.flowList.querySelectorAll('.flow-row').forEach((row) => {
        const item = state.all.find((x) => x.id === Number(row.dataset.id));
        row.addEventListener('click', () => openModal(item));
      });
    } else if (state.view === 'grid') {
      els.cardsGrid.hidden = false;
      els.cardsGrid.innerHTML = list.map((item) => {
        const count = (state.byName.get(normalizeText(item.name)) || []).length;
        return `
          <article class="card" data-id="${item.id}" tabindex="0" role="button">
            <div class="card-media">
              ${renderAvatarHtml(item)}
              <span class="card-badge">${escapeHtml(item.period)}</span>
              ${count > 1 ? `<span class="multi-badge">${toFaDigits(count)} جابه‌جایی</span>` : ''}
            </div>
            <div class="card-body">
              <h2 class="card-name">${escapeHtml(item.name)}</h2>
              <div class="card-route">
                ${item.from_company ? `<span class="card-co-pill">${renderCompanyLogo(item.from_company, 'sm')}<span>${escapeHtml(item.from_company)}</span></span><span class="card-arrow">←</span>` : ''}
                <span class="card-co-pill to">${renderCompanyLogo(item.to_company, 'sm')}<span>${escapeHtml(item.to_company || '—')}</span></span>
              </div>
              <p class="card-summary">${escapeHtml(item.summary)}</p>
              <div class="card-footer">
                <span>${escapeHtml(item.date_jalali)}</span>
                <span class="card-source">جزئیات ←</span>
              </div>
            </div>
          </article>`;
      }).join('');

      els.cardsGrid.querySelectorAll('.card').forEach((card) => {
        const item = state.all.find((x) => x.id === Number(card.dataset.id));
        card.addEventListener('click', () => openModal(item));
      });
    } else {
      els.tableWrap.hidden = false;
      els.tableBody.innerHTML = list.map((item) => `
        <tr data-id="${item.id}">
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
              ? `<div class="table-co">${renderCompanyLogo(item.from_company, 'sm')}<div><strong>${escapeHtml(item.from_company)}</strong><span class="table-co-role">${escapeHtml(item.from_role || '')}</span></div></div>`
              : '<span style="color:var(--text-subtle)">—</span>'}
          </td>
          <td>
            <div class="table-co">${renderCompanyLogo(item.to_company, 'sm')}<div><strong>${escapeHtml(item.to_company || '—')}</strong><span class="table-co-role">${escapeHtml(item.to_role || '')}</span></div></div>
          </td>
          <td class="table-date">${escapeHtml(item.period)}<span class="table-date-sub">${escapeHtml(item.date_jalali)}</span></td>
          <td><a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">منبع</a></td>
        </tr>`).join('');

      els.tableBody.querySelectorAll('tr').forEach((row) => {
        const item = state.all.find((x) => x.id === Number(row.dataset.id));
        row.addEventListener('click', (e) => { if (!e.target.closest('a')) openModal(item); });
      });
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
      state.company = e.target.value;
      renderInsights();
      render();
    });
    els.clearCompanyBtn.addEventListener('click', () => setCompanyFilter('all'));
    els.sortSelect.addEventListener('change', (e) => { state.sort = e.target.value; render(); });
    els.withPhotoOnly.addEventListener('change', (e) => { state.withPhotoOnly = e.target.checked; render(); });
    els.viewFlowBtn.addEventListener('click', () => setView('flow'));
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
      renderInsights();
      render();
    });
    els.exportCsvBtn.addEventListener('click', exportCsv);
    els.modalClose.addEventListener('click', closeModal);
    els.modal.addEventListener('click', (e) => { if (e.target.dataset.closeModal === 'true') closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.modal.hidden) closeModal(); });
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
      render();
    } catch (err) {
      els.resultsCount.textContent = 'خطا در بارگذاری داده‌ها.';
      console.error(err);
    }
  }

  init();
})();
