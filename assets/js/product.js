/* بافتینه – صفحه محصول: گالری، انتخاب رنگ و سایز، تعداد، افزودن به سبد و واتساپ */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, money } = BF;
  const root = $('#pdp');
  if (!root) return;

  const id = root.dataset.id;
  const product = BF.productById(id);
  if (!product) return;

  /* گالری */
  const mainImg = $('#pdpMainImg');
  const thumbs = $$('.pdp-thumb', root);
  thumbs.forEach((t) => t.addEventListener('click', () => {
    thumbs.forEach((x) => { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
    t.classList.add('is-active');
    t.setAttribute('aria-pressed', 'true');
    mainImg.src = t.dataset.src;
    mainImg.alt = t.dataset.alt || product.name;
  }));

  /* تعداد */
  const qtyVal = $('#pdpQtyVal');
  const setQty = (n) => {
    const v = Math.min(20, Math.max(1, n));
    qtyVal.textContent = fa(v);
    return v;
  };
  let qty = 1;
  const minus = $('#pdpQtyMinus');
  const plus = $('#pdpQtyPlus');
  if (minus) minus.addEventListener('click', () => { qty = setQty(qty - 1); updateWa(); });
  if (plus) plus.addEventListener('click', () => { qty = setQty(qty + 1); updateWa(); });

  const selection = () => {
    const c = $('input[name="pdpColor"]:checked');
    const s = $('input[name="pdpSize"]:checked');
    return {
      color: c ? c.value : (product.colors[0] || ''),
      colorLabel: c ? c.dataset.label : (product.colors[0] || ''),
      size: s ? s.value : (product.sizes[0] || ''),
      qty,
    };
  };

  const waBtn = $('#pdpWa');
  function updateWa() {
    if (!waBtn) return;
    const sel = selection();
    const parts = [];
    if (sel.colorLabel) parts.push(`رنگ ${sel.colorLabel}`);
    if (sel.size) parts.push(`سایز ${sel.size}`);
    const text = `سلام بافتینه، می‌خواهم «${product.name}»${parts.length ? ` (${parts.join('، ')})` : ''} را با تعداد ${fa(sel.qty)} سفارش دهم. لطفاً درباره موجودی و ارسال راهنمایی‌ام کنید.`;
    waBtn.href = BF.wa(text);
  }
  $$('input[name="pdpColor"], input[name="pdpSize"]', root).forEach((r) => r.addEventListener('change', updateWa));
  updateWa();

  /* افزودن به سبد */
  const addBtn = $('#pdpAdd');
  if (addBtn) addBtn.addEventListener('click', () => {
    const sel = selection();
    BF.cart.add(id, { color: sel.color, size: sel.size, qty: sel.qty });
    BF.toast(`«${product.name}» (${fa(sel.qty)} عدد) به سبد خرید اضافه شد.`);
  });

  /* علاقه‌مندی: داده به روزرسانی برچسب دکمه */
  const favBtn = $('#pdpFav');
  if (favBtn) {
    const syncFav = () => {
      const on = BF.wish.has(id);
      favBtn.setAttribute('aria-label', on ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها');
    };
    document.addEventListener('bf:wish', syncFav);
    syncFav();
  }
})();
