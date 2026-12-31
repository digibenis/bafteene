/* بافتینه – فروشگاه: فیلتر زنده، جست‌وجو، مرتب‌سازی و همگام‌سازی با آدرس */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, toEn, money, norm } = BF;
  const grid = $('#shopGrid');
  if (!grid) return;

  const cards = $$('.pcard', grid).map((el) => ({
    el,
    id: el.dataset.id,
    cat: el.dataset.cat || '',
    price: Number(el.dataset.price) || 0,
    old: Number(el.dataset.old) || 0,
    sold: Number(el.dataset.sold) || 0,
    rating: Number(el.dataset.rating) || 0,
    order: Number(el.dataset.order) || 0,
    isNew: el.dataset.new === '1',
    best: el.dataset.best === '1',
    colors: (el.dataset.colors || '').split('|').filter(Boolean),
    materials: (el.dataset.materials || '').split('|').filter(Boolean),
    size: el.dataset.size || '',
    search: norm(el.dataset.search || ''),
  }));

  const els = {
    q: $('#shopSearch'),
    fcat: $$('input[name="fcat"]'),
    fcolor: $$('input[name="fcolor"]'),
    fmat: $$('input[name="fmat"]'),
    fsize: $$('input[name="fsize"]'),
    min: $('#fMin'),
    max: $('#fMax'),
    minVal: $('#fMinVal'),
    maxVal: $('#fMaxVal'),
    sale: $('#fSale'),
    isNew: $('#fNew'),
    sort: $('#fSort'),
    count: $('#shopCount'),
    active: $('#activeFilters'),
    empty: $('#shopEmpty'),
    reset: $('#fReset'),
    filters: $('#filters'),
    open: $('#filtersOpen'),
    close: $('#filtersClose'),
    overlay: $('#filtersOverlay'),
  };
  const MAX_PRICE = 2000000;

  const state = {
    q: '', cat: 'all', colors: [], mats: [], sizes: [], min: 0, max: MAX_PRICE, sale: false, isNew: false, sort: 'default',
  };

  const checkedValues = (list) => list.filter((i) => i.checked).map((i) => i.value);
  const setChecked = (list, values) => list.forEach((i) => { i.checked = values.includes(i.value); });

  function readStateFromControls() {
    state.cat = (els.fcat.find((i) => i.checked) || { value: 'all' }).value;
    state.colors = checkedValues(els.fcolor);
    state.mats = checkedValues(els.fmat);
    state.sizes = checkedValues(els.fsize);
    let mn = Number(toEn(els.min.value));
    let mx = Number(toEn(els.max.value));
    if (mn > mx) { const t = mn; mn = mx; mx = t; els.min.value = mn; els.max.value = mx; }
    state.min = mn; state.max = mx;
    state.sale = els.sale.checked;
    state.isNew = els.isNew.checked;
    state.sort = els.sort.value;
    state.q = els.q.value.trim();
  }

  function applyStateToControls() {
    els.fcat.forEach((i) => { i.checked = i.value === state.cat; });
    setChecked(els.fcolor, state.colors);
    setChecked(els.fmat, state.mats);
    setChecked(els.fsize, state.sizes);
    els.min.value = state.min;
    els.max.value = state.max;
    els.sale.checked = state.sale;
    els.isNew.checked = state.isNew;
    els.sort.value = state.sort;
    els.q.value = state.q;
  }

  function readUrl() {
    const p = new URLSearchParams(window.location.search);
    const get = (k) => p.get(k);
    state.q = get('q') || '';
    state.cat = get('cat') || 'all';
    if (!els.fcat.some((i) => i.value === state.cat)) state.cat = 'all';
    state.colors = (get('color') || '').split(',').filter(Boolean);
    state.mats = (get('mat') || '').split(',').filter(Boolean);
    state.sizes = (get('size') || '').split(',').filter(Boolean);
    const mn = Number(toEn(get('min') || 0));
    const mx = Number(toEn(get('max') || MAX_PRICE));
    state.min = Math.min(MAX_PRICE, Math.max(0, Number.isFinite(mn) ? mn : 0));
    state.max = Math.min(MAX_PRICE, Math.max(state.min, Number.isFinite(mx) ? mx : MAX_PRICE));
    state.sale = get('sale') === '1';
    state.isNew = get('new') === '1';
    const sort = get('sort') || 'default';
    state.sort = $$('option', els.sort).some((o) => o.value === sort) ? sort : 'default';
  }

  function writeUrl() {
    if (!window.history || !window.history.replaceState) return;
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.cat !== 'all') p.set('cat', state.cat);
    if (state.colors.length) p.set('color', state.colors.join(','));
    if (state.mats.length) p.set('mat', state.mats.join(','));
    if (state.sizes.length) p.set('size', state.sizes.join(','));
    if (state.min > 0) p.set('min', String(state.min));
    if (state.max < MAX_PRICE) p.set('max', String(state.max));
    if (state.sale) p.set('sale', '1');
    if (state.isNew) p.set('new', '1');
    if (state.sort !== 'default') p.set('sort', state.sort);
    const qs = p.toString();
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`);
    } catch (err) { /* خطای دسترسی به تاریخچه */ }
  }

  function matches(c) {
    if (state.cat !== 'all' && c.cat !== state.cat) return false;
    if (state.colors.length && !state.colors.some((x) => c.colors.includes(x))) return false;
    if (state.mats.length && !state.mats.some((x) => c.materials.includes(x))) return false;
    if (state.sizes.length && !state.sizes.includes(c.size)) return false;
    if (c.price < state.min || c.price > state.max) return false;
    if (state.sale && !(c.old > c.price)) return false;
    if (state.isNew && !c.isNew) return false;
    const q = norm(state.q);
    if (q && !q.split(' ').every((w) => c.search.includes(w))) return false;
    return true;
  }

  const discountOf = (c) => (c.old > c.price ? (c.old - c.price) / c.old : 0);

  function sortCards(list) {
    const arr = list.slice();
    switch (state.sort) {
      case 'price-asc': arr.sort((a, b) => a.price - b.price); break;
      case 'price-desc': arr.sort((a, b) => b.price - a.price); break;
      case 'discount': arr.sort((a, b) => discountOf(b) - discountOf(a) || a.price - b.price); break;
      case 'rating': arr.sort((a, b) => b.rating - a.rating || b.sold - a.sold); break;
      case 'new': arr.sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.order - b.order); break;
      case 'best': arr.sort((a, b) => b.sold - a.sold); break;
      default: arr.sort((a, b) => a.order - b.order);
    }
    return arr;
  }

  function renderActiveChips() {
    const chips = [];
    if (state.q) chips.push({ type: 'q', label: `جست‌وجو: «${state.q}»` });
    if (state.cat !== 'all') {
      const radio = els.fcat.find((i) => i.value === state.cat);
      chips.push({ type: 'cat', label: radio ? radio.dataset.label : state.cat });
    }
    state.colors.forEach((c) => chips.push({ type: 'color', value: c, label: `رنگ: ${c}` }));
    state.mats.forEach((m) => chips.push({ type: 'mat', value: m, label: `جنس: ${m}` }));
    state.sizes.forEach((s) => {
      const box = els.fsize.find((i) => i.value === s);
      chips.push({ type: 'size', value: s, label: `سایز/متراژ: ${box ? box.dataset.label : s}` });
    });
    if (state.min > 0 || state.max < MAX_PRICE) chips.push({ type: 'price', label: `قیمت: ${money(state.min)} تا ${state.max >= MAX_PRICE ? 'بی‌نهایت' : money(state.max)} تومان` });
    if (state.sale) chips.push({ type: 'sale', label: 'فقط تخفیف‌دارها' });
    if (state.isNew) chips.push({ type: 'isNew', label: 'فقط جدیدها' });

    els.active.innerHTML = chips.map((c) => `<button type="button" class="af-chip" data-chip="${c.type}"${c.value ? ` data-value="${c.value}"` : ''}>${c.label}<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>`).join('')
      + (chips.length > 1 ? '<button type="button" class="af-clear" data-chip="all">پاک‌کردن همه فیلترها</button>' : '');
    els.active.hidden = chips.length === 0;
  }

  function update() {
    readStateFromControls();
    const list = cards.filter(matches);
    const sorted = sortCards(list);
    sorted.forEach((c) => grid.appendChild(c.el));
    cards.forEach((c) => { c.el.hidden = !list.includes(c); });
    els.count.textContent = list.length ? `نمایش ${fa(list.length)} محصول` : 'محصولی پیدا نشد';
    els.empty.hidden = list.length > 0;
    grid.hidden = list.length === 0;
    els.minVal.textContent = `${money(state.min)} تومان`;
    els.maxVal.textContent = state.max >= MAX_PRICE ? 'بدون سقف' : `${money(state.max)} تومان`;
    renderActiveChips();
    writeUrl();
  }

  function resetAll() {
    state.q = ''; state.cat = 'all'; state.colors = []; state.mats = []; state.sizes = [];
    state.min = 0; state.max = MAX_PRICE; state.sale = false; state.isNew = false; state.sort = 'default';
    applyStateToControls();
    update();
  }

  /* رویدادها */
  els.q.addEventListener('input', update);
  [...els.fcat, ...els.fcolor, ...els.fmat, ...els.fsize, els.sale, els.isNew].forEach((i) => i.addEventListener('change', update));
  [els.min, els.max].forEach((r) => r.addEventListener('input', () => {
    if (Number(toEn(els.min.value)) > Number(toEn(els.max.value))) {
      if (r === els.min) els.max.value = els.min.value; else els.min.value = els.max.value;
    }
    update();
  }));
  els.sort.addEventListener('change', update);
  els.reset.addEventListener('click', resetAll);
  const reset2 = $('#fReset2');
  if (reset2) reset2.addEventListener('click', resetAll);
  els.active.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip]');
    if (!chip) return;
    const t = chip.dataset.chip;
    if (t === 'all') { resetAll(); return; }
    if (t === 'q') state.q = '';
    else if (t === 'cat') state.cat = 'all';
    else if (t === 'color') state.colors = state.colors.filter((x) => x !== chip.dataset.value);
    else if (t === 'mat') state.mats = state.mats.filter((x) => x !== chip.dataset.value);
    else if (t === 'size') state.sizes = state.sizes.filter((x) => x !== chip.dataset.value);
    else if (t === 'price') { state.min = 0; state.max = MAX_PRICE; }
    else if (t === 'sale') state.sale = false;
    else if (t === 'isNew') state.isNew = false;
    applyStateToControls();
    update();
  });

  /* کشوی فیلتر در موبایل */
  const openFilters = () => { els.filters.classList.add('is-open'); els.filters.setAttribute('aria-hidden', 'false'); els.overlay.classList.add('is-open'); BF.syncScrollLock(); const c = els.close; if (c) c.focus(); };
  const closeFilters = () => { els.filters.classList.remove('is-open'); els.filters.setAttribute('aria-hidden', 'true'); els.overlay.classList.remove('is-open'); BF.syncScrollLock(); };
  els.open.addEventListener('click', openFilters);
  els.close.addEventListener('click', closeFilters);
  els.overlay.addEventListener('click', closeFilters);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && els.filters.classList.contains('is-open')) closeFilters(); });

  readUrl();
  applyStateToControls();
  update();
})();
