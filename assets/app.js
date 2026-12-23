(() => {
  const state = {
    all: [],
    byName: new Map(),
    period: 'all',
    search: '',
    sort: 'newest',
    view: 'grid',
    withPhotoOnly: false,
  };

  const els = {
    statMoves: document.getElementById('statMoves'),
    statPeople: document.getElementById('statPeople'),
    statReports: document.getElementById('statReports'),
    searchInput: document.getElementById('searchInput'),
    clearSearch: document.getElementById('clearSearch'),
    sortSelect: document.getElementById('sortSelect'),
    viewGridBtn: document.getElementById('viewGridBtn'),
    viewTableBtn: document.getElementById('viewTableBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    periodChips: document.getElementById('periodChips'),
    withPhotoOnly: document.getElementById('withPhotoOnly'),
    resultsCount: document.getElementById('resultsCount'),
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

  const PALETTE = [
    'linear-gradient(135deg, #3b4be0, #6875f5)',
    'linear-gradient(135deg, #0ea5e9, #2563eb)',
    'linear-gradient(135deg, #10b981, #047857)',
    'linear-gradient(135deg, #8b5cf6, #6d28d9)',
    'linear-gradient(135deg, #ec4899, #be185d)',
    'linear-gradient(135deg, #f59e0b, #d97706)',
    'linear-gradient(135deg, #14b8a6, #0f766e)',
  ];

  function toFaDigits(value) {
    return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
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

  function getInitials(name) {
    const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '؟';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return parts[0][0] + ' ' + parts[parts.length - 1][0];
  }

  function getGradient(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = ((hash << 5) - hash) + name.charCodeAt(i);
      hash |= 0;
    }
    return PALETTE[Math.abs(hash) % PALETTE.length];
  }

  function renderAvatarHtml(item) {
    if (item.image) {
      return `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />`;
    }
    return `<div class="avatar-fallback" style="background:${getGradient(item.name)}">${escapeHtml(getInitials(item.name))}</div>`;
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
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  function renderStats() {
    const uniquePeople = new Set(state.all.map((x) => normalizeText(x.name))).size;
    const uniqueReports = new Set(state.all.map((x) => x.source_slug)).size;
    els.statMoves.textContent = toFaDigits(state.all.length);
    els.statPeople.textContent = toFaDigits(uniquePeople);
    els.statReports.textContent = toFaDigits(uniqueReports);
  }

  function buildPeriodChips() {
    const counts = new Map();
    const order = [];
    // Sort periods newest -> oldest based on date_gregorian
    const sorted = [...state.all].sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));
    for (const item of sorted) {
      if (!counts.has(item.period)) {
        counts.set(item.period, 0);
        order.push(item.period);
      }
      counts.set(item.period, counts.get(item.period) + 1);
    }

    const chips = [
      { key: 'all', label: 'همه دوره‌ها', count: state.all.length },
      ...order.map((p) => ({ key: p, label: p, count: counts.get(p) })),
    ];

    els.periodChips.innerHTML = chips
      .map(
        (c) => `
        <button type="button" class="chip ${state.period === c.key ? 'active' : ''}" data-period="${escapeHtml(c.key)}">
          <span>${escapeHtml(c.label)}</span>
          <span class="chip-count">${toFaDigits(c.count)}</span>
        </button>`
      )
      .join('');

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
      if (state.withPhotoOnly && !item.image) return false;
      if (!q) return true;
      const hay = normalizeText(`${item.name} ${item.summary} ${item.period} ${item.date_jalali} ${item.date_gregorian}`);
      return hay.includes(q);
    });

    if (state.sort === 'newest') {
      list.sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian) || a.id - b.id);
    } else if (state.sort === 'oldest') {
      list.sort((a, b) => a.date_gregorian.localeCompare(b.date_gregorian) || a.id - b.id);
    } else if (state.sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    }

    return list;
  }

  function openModal(item) {
    const history = (state.byName.get(normalizeText(item.name)) || []).slice()
      .sort((a, b) => b.date_gregorian.localeCompare(a.date_gregorian));

    const otherMoves = history.filter((h) => h.id !== item.id);
    const historyHtml = otherMoves.length
      ? `
        <div class="history-box">
          <h3>سایر جابه‌جایی‌های ثبت‌شده برای ${escapeHtml(item.name)}</h3>
          ${otherMoves
            .map(
              (h) => `
              <div class="history-item">
                <strong>${escapeHtml(h.period)} (${escapeHtml(h.date_jalali)}):</strong>
                ${escapeHtml(h.summary)}
              </div>`
            )
            .join('')}
        </div>`
      : '';

    els.modalBody.innerHTML = `
      <div class="modal-head">
        <div class="modal-photo">${renderAvatarHtml(item)}</div>
        <div class="modal-title-wrap">
          <h2 id="modalName">${escapeHtml(item.name)}</h2>
          <div class="modal-pills">
            <span class="pill">${escapeHtml(item.period)}</span>
            <span class="pill pill-muted">تاریخ انتشار: ${escapeHtml(item.date_jalali)}</span>
            <span class="pill pill-muted" dir="ltr">${escapeHtml(item.date_gregorian)}</span>
          </div>
        </div>
      </div>
      <p class="modal-summary">${escapeHtml(item.summary)}</p>
      ${historyHtml}
      <div class="modal-source">
        <span>منبع: ${escapeHtml(item.source_title)}</span>
        <a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">مشاهده مقاله اصلی ←</a>
      </div>
    `;

    els.modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    els.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function render() {
    const list = getFiltered();
    els.resultsCount.textContent = `نمایش ${toFaDigits(list.length)} مورد از ${toFaDigits(state.all.length)} جابه‌جایی`;

    if (list.length === 0) {
      els.cardsGrid.hidden = true;
      els.tableWrap.hidden = true;
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;

    if (state.view === 'grid') {
      els.tableWrap.hidden = true;
      els.cardsGrid.hidden = false;
      els.cardsGrid.innerHTML = list
        .map((item) => {
          const count = (state.byName.get(normalizeText(item.name)) || []).length;
          return `
          <article class="card" data-id="${item.id}" tabindex="0" role="button" aria-label="${escapeHtml(item.name)}">
            <div class="card-media">
              ${renderAvatarHtml(item)}
              <span class="card-badge">${escapeHtml(item.period)}</span>
              ${count > 1 ? `<span class="multi-badge">${toFaDigits(count)} جابه‌جایی</span>` : ''}
            </div>
            <div class="card-body">
              <h2 class="card-name">${escapeHtml(item.name)}</h2>
              <p class="card-summary">${escapeHtml(item.summary)}</p>
              <div class="card-footer">
                <span>${escapeHtml(item.date_jalali)}</span>
                <span class="card-source">جزئیات ←</span>
              </div>
            </div>
          </article>`;
        })
        .join('');

      els.cardsGrid.querySelectorAll('.card').forEach((card) => {
        const id = Number(card.dataset.id);
        const item = state.all.find((x) => x.id === id);
        card.addEventListener('click', () => openModal(item));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModal(item);
          }
        });
      });
    } else {
      els.cardsGrid.hidden = true;
      els.tableWrap.hidden = false;
      els.tableBody.innerHTML = list
        .map(
          (item) => `
          <tr data-id="${item.id}">
            <td><div class="table-avatar">${renderAvatarHtml(item)}</div></td>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="table-date">
              ${escapeHtml(item.period)}
              <span class="table-date-sub">${escapeHtml(item.date_jalali)}</span>
            </td>
            <td>${escapeHtml(item.summary)}</td>
            <td><a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer" class="table-link">منبع</a></td>
          </tr>`
        )
        .join('');

      els.tableBody.querySelectorAll('tr').forEach((row) => {
        const id = Number(row.dataset.id);
        const item = state.all.find((x) => x.id === id);
        row.addEventListener('click', (e) => {
          if (e.target.closest('a')) return;
          openModal(item);
        });
      });
    }
  }

  function exportCsv() {
    const list = getFiltered();
    const header = ['id', 'name', 'period', 'date_jalali', 'date_gregorian', 'summary', 'image', 'source_url'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [header.join(',')];
    for (const item of list) {
      rows.push(header.map((k) => esc(item[k])).join(','));
    }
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

    els.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      render();
    });

    els.withPhotoOnly.addEventListener('change', (e) => {
      state.withPhotoOnly = e.target.checked;
      render();
    });

    els.viewGridBtn.addEventListener('click', () => {
      state.view = 'grid';
      els.viewGridBtn.classList.add('active');
      els.viewTableBtn.classList.remove('active');
      render();
    });

    els.viewTableBtn.addEventListener('click', () => {
      state.view = 'table';
      els.viewTableBtn.classList.add('active');
      els.viewGridBtn.classList.remove('active');
      render();
    });

    els.resetFiltersBtn.addEventListener('click', () => {
      state.period = 'all';
      state.search = '';
      state.withPhotoOnly = false;
      els.searchInput.value = '';
      els.clearSearch.hidden = true;
      els.withPhotoOnly.checked = false;
      buildPeriodChips();
      render();
    });

    els.exportCsvBtn.addEventListener('click', exportCsv);

    els.modalClose.addEventListener('click', closeModal);
    els.modal.addEventListener('click', (e) => {
      if (e.target.dataset.closeModal === 'true') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.modal.hidden) closeModal();
    });

    els.themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  async function init() {
    initTheme();
    wireEvents();
    try {
      const res = await fetch('data/people.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.all = await res.json();
      state.byName = new Map();
      for (const item of state.all) {
        const key = normalizeText(item.name);
        if (!state.byName.has(key)) state.byName.set(key, []);
        state.byName.get(key).push(item);
      }
      renderStats();
      buildPeriodChips();
      render();
    } catch (err) {
      els.resultsCount.textContent = 'خطا در بارگذاری داده‌ها.';
      console.error(err);
    }
  }

  init();
})();
