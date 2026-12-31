/* ==========================================================================
   بافتینه – هسته مشترک فروشگاه (وانیلا جاوااسکریپت، بدون کتابخانه)
   سبد خرید، علاقه‌مندی، جست‌وجوی زنده، منوها، کارت محصول و ابزارهای کمکی
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.BF_CONFIG || {};
  const DATA = window.BF_DATA || { products: [], categories: [], colors: [] };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const BASE = document.documentElement.dataset.base || '';

  /* ---------- ابزارهای متن و عدد ---------- */
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const fa = (v) => String(v).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  const toEn = (v) => String(v == null ? '' : v)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const money = (n) => Number(n || 0).toLocaleString('fa-IR');
  const norm = (t) => toEn(String(t || ''))
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[أإآ]/g, 'ا')
    .replace(/[\u200c\u200f\u200e]/g, ' ').replace(/[،,.\-_/]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const discount = (p) => (p.old && p.old > p.price ? Math.round(((p.old - p.price) / p.old) * 100) : 0);
  const wa = (text) => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(text)}`;
  const asset = (path) => BASE + String(path || '').replace(/^\//, '');
  const productUrl = (p) => asset(`products/${p.slug}.html`);
  const productById = (id) => DATA.products.find((p) => p.id === id) || null;
  const colorHex = (name) => {
    const c = (DATA.colors || []).find((x) => x.name === name);
    return c ? c.hex : '#e3d5bf';
  };
  const catName = (id) => {
    const c = (DATA.categories || []).find((x) => x.id === id);
    return c ? c.name : '';
  };

  /* ---------- ذخیره‌سازی محلی ---------- */
  const read = (key, fallback) => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(key) || 'null');
      return raw == null ? fallback : raw;
    } catch (err) { return fallback; }
  };
  const write = (key, value) => {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (err) { return false; }
  };

  /* ---------- سبد خرید ---------- */
  const CART_KEY = 'bafteene_cart_v2';
  const WISH_KEY = 'bafteene_wish_v2';
  const itemKey = (id, size, color) => `${id}|${size || ''}|${color || ''}`;

  function loadCart() {
    const raw = read(CART_KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((it) => it && typeof it.id === 'string' && productById(it.id))
      .map((it) => ({
        id: it.id,
        size: String(it.size || ''),
        color: String(it.color || ''),
        qty: Math.min(99, Math.max(1, parseInt(toEn(it.qty), 10) || 1)),
      }));
  }
  let cart = loadCart();
  const saveCart = () => { write(CART_KEY, cart); };

  const cartCount = () => cart.reduce((s, it) => s + it.qty, 0);
  const cartTotal = () => cart.reduce((s, it) => { const p = productById(it.id); return s + (p ? p.price * it.qty : 0); }, 0);
  const cartSaved = () => cart.reduce((s, it) => { const p = productById(it.id); return s + (p && p.old > p.price ? (p.old - p.price) * it.qty : 0); }, 0);

  function cartDetailed() {
    return cart.map((it) => ({ ...it, key: itemKey(it.id, it.size, it.color), product: productById(it.id) })).filter((it) => it.product);
  }

  const cartApi = {
    all: () => cart.map((it) => ({ ...it })),
    detailed: cartDetailed,
    count: cartCount,
    total: cartTotal,
    saved: cartSaved,
    add(id, opts) {
      const p = productById(id);
      if (!p) return false;
      const o = opts || {};
      const size = String(o.size || (p.sizes && p.sizes[0]) || '');
      const color = String(o.color || (p.colors && p.colors[0]) || '');
      const qty = Math.min(99, Math.max(1, parseInt(toEn(o.qty), 10) || 1));
      const found = cart.find((it) => it.id === id && it.size === size && it.color === color);
      if (found) found.qty = Math.min(99, found.qty + qty);
      else cart.push({ id, size, color, qty });
      saveCart();
      document.dispatchEvent(new CustomEvent('bf:cart'));
      return true;
    },
    setQty(key, qty) {
      const idx = cart.findIndex((it) => itemKey(it.id, it.size, it.color) === key);
      if (idx === -1) return;
      const n = parseInt(toEn(qty), 10) || 0;
      if (n <= 0) cart.splice(idx, 1);
      else cart[idx].qty = Math.min(99, n);
      saveCart();
      document.dispatchEvent(new CustomEvent('bf:cart'));
    },
    remove(key) {
      const idx = cart.findIndex((it) => itemKey(it.id, it.size, it.color) === key);
      if (idx === -1) return null;
      const removed = cart[idx];
      cart.splice(idx, 1);
      saveCart();
      document.dispatchEvent(new CustomEvent('bf:cart'));
      return removed;
    },
    clear() {
      cart = [];
      saveCart();
      document.dispatchEvent(new CustomEvent('bf:cart'));
    }
  };

  /* ---------- علاقه‌مندی ---------- */
  let wish = read(WISH_KEY, []);
  if (!Array.isArray(wish)) wish = [];
  wish = wish.filter((id) => productById(id));
  const saveWish = () => { write(WISH_KEY, wish); };
  const wishApi = {
    all: () => wish.slice(),
    has: (id) => wish.includes(id),
    count: () => wish.length,
    toggle(id) {
      if (!productById(id)) return false;
      const i = wish.indexOf(id);
      if (i === -1) wish.push(id); else wish.splice(i, 1);
      saveWish();
      document.dispatchEvent(new CustomEvent('bf:wish'));
      return i === -1;
    },
    remove(id) {
      wish = wish.filter((x) => x !== id);
      saveWish();
      document.dispatchEvent(new CustomEvent('bf:wish'));
    }
  };

  /* ---------- پیام شناور ---------- */
  function toast(message) {
    let el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(el._t);
    el._t = window.setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  /* ---------- ساخت HTML کارت محصول ---------- */
  const icons = {
    heart: '<svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg>',
    cart: '<svg class="icon icon--sm" aria-hidden="true"><use href="#i-cart"></use></svg>',
    eye: '<svg class="icon icon--sm" aria-hidden="true"><use href="#i-eye"></use></svg>',
  };

  const badgesHtml = (p) => {
    const parts = [];
    const off = discount(p);
    if (off > 0) parts.push(`<span class="badge badge--off">${fa(off)}٪ تخفیف</span>`);
    if (p.isNew) parts.push('<span class="badge badge--new">جدید</span>');
    if (p.best) parts.push('<span class="badge badge--best">پرفروش</span>');
    if (p.fromPrice) parts.push('<span class="badge badge--custom">سفارشی</span>');
    return parts.join('');
  };

  const priceHtml = (p) => {
    const off = discount(p);
    const now = p.fromPrice
      ? `<span class="price-now">از ${money(p.price)} <small>تومان</small></span>`
      : `<span class="price-now">${money(p.price)} <small>تومان</small></span>`;
    const old = p.old > p.price ? `<span class="price-old">${money(p.old)}</span>` : '';
    const offEl = off > 0 ? `<span class="price-off">${fa(off)}٪</span>` : '';
    return `<div class="price">${now}${old}${offEl}</div>`;
  };

  function cardHtml(p) {
    const url = productUrl(p);
    const favOn = wishApi.has(p.id);
    const dots = (p.colors || []).slice(0, 4).map((c) => `<span class="dot" style="background:${colorHex(c)}" title="${c}"></span>`).join('');
    return `
      <article class="pcard" data-id="${p.id}">
        <div class="pcard-media">
          <a href="${url}" aria-label="مشاهده ${p.name}"><img src="${asset(p.img)}" alt="${p.imgAlt || p.name}" width="520" height="520" loading="lazy" decoding="async"></a>
          <div class="pcard-badges">${badgesHtml(p)}</div>
          <button type="button" class="pcard-fav${favOn ? ' is-on' : ''}" data-fav="${p.id}" aria-label="افزودن ${p.name} به علاقه‌مندی‌ها" aria-pressed="${favOn}">${icons.heart}</button>
          <a class="pcard-quick" href="${url}">${icons.eye}مشاهده محصول</a>
        </div>
        <div class="pcard-body">
          <span class="pcard-cat">${catName(p.cat)}</span>
          <h3 class="pcard-name"><a href="${url}">${p.name}</a></h3>
          <div class="pcard-dots">${dots}</div>
          <div class="pcard-rate"><span class="stars" style="--rating:${p.rating}" role="img" aria-label="امتیاز ${fa(p.rating)} از ۵"></span><span>${fa(p.rating)} (${fa(p.reviews)} نظر)</span></div>
          ${priceHtml(p)}
          <div class="pcard-foot">
            <button type="button" class="btn btn--dark btn--sm btn--add" data-add="${p.id}">${icons.cart}<span>افزودن به سبد</span></button>
            <a class="iconbtn" href="${url}" aria-label="مشاهده صفحه ${p.name}">${icons.eye}</a>
          </div>
        </div>
      </article>`;
  }

  /* ---------- جایگزینی آیکون‌های قلب و شمارنده‌ها ---------- */
  function syncWishUI() {
    $$('[data-fav]').forEach((btn) => {
      const on = wishApi.has(btn.dataset.fav);
      if (btn.classList.contains('pcard-fav')) {
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.setAttribute('aria-label', `${on ? 'حذف' : 'افزودن'} ${productById(btn.dataset.fav) ? productById(btn.dataset.fav).name : 'محصول'} ${on ? 'از' : 'به'} علاقه‌مندی‌ها`);
      } else {
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
      }
    });
    $$('[data-wish-count]').forEach((el) => {
      const n = wishApi.count();
      el.textContent = fa(n);
      el.hidden = n === 0;
    });
  }

  function syncCartUI() {
    $$('[data-cart-count]').forEach((el) => {
      const n = cartCount();
      el.textContent = fa(n);
      el.hidden = n === 0;
    });
    renderCartDrawer();
    document.dispatchEvent(new CustomEvent('bf:cart-ui'));
  }

  /* ---------- سبد خرید کشویی ---------- */
  const FREE = Number(CFG.freeShipping) || 1500000;

  function renderCartDrawer() {
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    const list = $('#cartItems');
    const empty = $('#cartEmpty');
    const foot = $('#cartFoot');
    const items = cartDetailed();
    const count = cartCount();
    const total = cartTotal();
    $('#cartTitleCount').textContent = count ? `(${fa(count)} کالا)` : '';

    list.innerHTML = items.map((it) => {
      const p = it.product;
      const variant = [it.color, it.size].filter(Boolean).join(' · ');
      return `
        <li class="citem-row" data-key="${it.key}">
          <img src="${asset(p.img)}" alt="${p.name}" width="66" height="66" loading="lazy">
          <div class="citem-info">
            <a class="citem-name" href="${productUrl(p)}">${p.name}</a>
            ${variant ? `<span class="citem-variant">${variant}</span>` : ''}
            <span class="citem-price">${money(p.price)} تومان</span>
            <div class="qty" style="margin-top:4px">
              <button type="button" data-qty="-1" aria-label="کاهش تعداد ${p.name}">−</button>
              <span aria-live="polite">${fa(it.qty)}</span>
              <button type="button" data-qty="1" aria-label="افزایش تعداد ${p.name}">+</button>
            </div>
          </div>
          <div class="citem-side">
            <button type="button" class="citem-remove" data-remove aria-label="حذف ${p.name} از سبد"><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg></button>
            <span class="citem-total">${money(p.price * it.qty)} تومان</span>
          </div>
        </li>`;
    }).join('');

    empty.hidden = items.length > 0;
    foot.hidden = items.length === 0;

    const shipMsg = $('#shipMsg');
    const shipBar = $('#shipBarFill');
    if (items.length === 0) {
      shipMsg.textContent = `با خرید بالای ${money(FREE)} تومان، ارسال رایگان می‌شود.`;
      shipMsg.classList.remove('is-free');
      shipBar.style.width = '0%';
    } else if (total < FREE) {
      shipMsg.textContent = `${money(FREE - total)} تومان تا ارسال رایگان باقی مانده است.`;
      shipMsg.classList.remove('is-free');
      shipBar.style.width = `${Math.min(100, (total / FREE) * 100)}%`;
    } else {
      shipMsg.textContent = 'تبریک! ارسال این سفارش رایگان است.';
      shipMsg.classList.add('is-free');
      shipBar.style.width = '100%';
    }
    $('#cartTotal').textContent = `${money(total)} تومان`;
    const checkout = $('#cartCheckout');
    if (checkout) {
      checkout.href = items.length
        ? wa(cartMessage(items, total))
        : wa('سلام بافتینه، درباره محصولات سایت سوال داشتم.');
    }
  }

  function cartMessage(items, total) {
    const lines = items.map((it, i) => {
      const variant = [it.color, it.size].filter(Boolean).join(' / ');
      return `${fa(i + 1)}. ${it.product.name}${variant ? ` (${variant})` : ''} × ${fa(it.qty)} — ${money(it.product.price * it.qty)} تومان`;
    });
    return `سلام بافتینه،\nمی‌خواهم این سفارش را ثبت کنم:\n${lines.join('\n')}\n\nجمع کل: ${money(total)} تومان`;
  }

  /* ---------- لایه‌ها (منو، سبد، فیلتر) ---------- */
  let lastFocus = null;
  function syncScrollLock() {
    const open = $$('.drawer.is-open, .modal.is-open, .filters.is-open').length > 0;
    document.body.classList.toggle('no-scroll', open);
  }
  function openLayer(el, focusSel) {
    if (!el) return;
    lastFocus = document.activeElement;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    const ov = el._overlay ? $(el._overlay) : null;
    if (ov) { ov.classList.add('is-open'); ov.setAttribute('aria-hidden', 'false'); }
    syncScrollLock();
    const f = focusSel ? $(focusSel, el) : null;
    if (f) f.focus();
  }
  function closeLayer(el, restore) {
    if (!el || !el.classList.contains('is-open')) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    const ov = el._overlay ? $(el._overlay) : null;
    if (ov) { ov.classList.remove('is-open'); ov.setAttribute('aria-hidden', 'true'); }
    syncScrollLock();
    if (restore && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  /* ---------- جست‌وجوی زنده هدر ---------- */
  function initSearch() {
    const form = $('#searchForm');
    const input = $('#searchInput');
    const box = $('#searchResults');
    if (!form || !input || !box) return;
    const shopUrl = asset('shop.html');

    const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); };
    const open = () => { box.hidden = false; input.setAttribute('aria-expanded', 'true'); };

    function render() {
      const q = norm(input.value);
      if (!q) { close(); box.innerHTML = ''; return; }
      const hits = DATA.products.filter((p) => {
        const hay = norm([p.name, catName(p.cat), p.short, (p.tags || []).join(' '), (p.colors || []).join(' '), (p.materials || []).join(' ')].join(' '));
        return q.split(' ').every((w) => hay.includes(w));
      });
      if (!hits.length) {
        box.innerHTML = `<div class="sresult-empty">برای «${input.value.trim()}» محصولی پیدا نشد. عبارت دیگری را امتحان کنید یا در واتساپ بپرسید.</div>`;
      } else {
        box.innerHTML = hits.slice(0, 6).map((p) => `
          <a class="sresult" href="${productUrl(p)}" role="option">
            <img src="${asset(p.img)}" alt="" width="50" height="50" loading="lazy">
            <span class="sresult-info"><span class="sresult-name">${p.name}</span><span class="sresult-meta">${catName(p.cat)} · ${(p.materials || [])[0] || ''}</span></span>
            <span class="sresult-price">${money(p.price)} تومان</span>
          </a>`).join('') + `<a class="sresult-all" href="${shopUrl}?q=${encodeURIComponent(input.value.trim())}">دیدن همه نتایج در فروشگاه</a>`;
      }
      open();
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', () => { if (input.value.trim()) render(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      close();
      window.location.href = q ? `${shopUrl}?q=${encodeURIComponent(q)}` : shopUrl;
    });
    document.addEventListener('click', (e) => {
      if (!box.contains(e.target) && !form.contains(e.target)) close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ---------- راه‌اندازی مشترک ---------- */
  function init() {
    // سال جاری
    $$('[data-year]').forEach((el) => {
      try { el.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date()).replace(/[^\d۰-۹]/g, ''); }
      catch (err) { el.textContent = '۱۴۰۵'; }
    });

    // هدر چسبان + دکمه بالا
    const header = $('#siteHeader');
    const toTop = $('#toTop');
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle('is-scrolled', y > 6);
      if (toTop) toTop.hidden = y < 520;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // منوی موبایل
    const menu = $('#mobileMenu');
    const menuOv = $('#menuOverlay');
    if (menu) {
      menu._overlay = '#menuOverlay';
      const navToggle = $('#navToggle');
      const openMenu = () => openLayer(menu, '#menuClose');
      const closeMenu = () => closeLayer(menu, true);
      if (navToggle) navToggle.addEventListener('click', openMenu);
      const mc = $('#menuClose');
      if (mc) mc.addEventListener('click', closeMenu);
      if (menuOv) menuOv.addEventListener('click', closeMenu);
      $$('a', menu).forEach((a) => a.addEventListener('click', () => closeLayer(menu, false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu(); });
    }

    // جست‌وجوی موبایل
    const mSearch = $('#mSearchBtn');
    if (mSearch && header) {
      mSearch.addEventListener('click', () => {
        const willOpen = !header.classList.contains('is-search-open');
        header.classList.toggle('is-search-open', willOpen);
        mSearch.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) { const si = $('#searchInput'); if (si) si.focus(); }
      });
    }

    // پنل دسته‌بندی‌ها در ناوبری
    const navCats = $('#navCats');
    if (navCats) {
      const btn = $('.nav-cats-btn', navCats);
      const panel = $('#catPanel');
      const setOpen = (open) => {
        navCats.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
      };
      btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(panel.hidden); });
      document.addEventListener('click', (e) => { if (!navCats.contains(e.target)) setOpen(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
      $$('a', panel).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    }

    // سبد خرید کشویی
    const cartDrawer = $('#cartDrawer');
    if (cartDrawer) {
      cartDrawer._overlay = '#cartOverlay';
      const openCart = () => openLayer(cartDrawer, '#cartClose');
      const closeCart = () => closeLayer(cartDrawer, true);
      const ct = $('#cartToggle');
      if (ct) ct.addEventListener('click', openCart);
      $$('[data-open-cart]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openCart(); }));
      const cc = $('#cartClose');
      if (cc) cc.addEventListener('click', closeCart);
      const co = $('#cartOverlay');
      if (co) co.addEventListener('click', closeCart);
      const cont = $('#cartContinue');
      if (cont) cont.addEventListener('click', closeCart);
      const emptyBtn = $('#cartEmptyBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', () => { closeLayer(cartDrawer, false); window.location.href = asset('shop.html'); });
      const list = $('#cartItems');
      if (list) {
        list.addEventListener('click', (e) => {
          const row = e.target.closest('.citem-row');
          if (!row) return;
          const key = row.dataset.key;
          const item = cart.find((it) => itemKey(it.id, it.size, it.color) === key);
          if (!item) return;
          const qbtn = e.target.closest('[data-qty]');
          if (qbtn) {
            cartApi.setQty(key, item.qty + Number(qbtn.dataset.qty));
            return;
          }
          if (e.target.closest('[data-remove]')) {
            const p = productById(item.id);
            cartApi.remove(key);
            toast(`«${p ? p.name : 'محصول'}» از سبد خرید حذف شد.`);
          }
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && cartDrawer.classList.contains('is-open')) closeCart();
      });
    }

    // کلیک‌های سراسری: افزودن به سبد و علاقه‌مندی
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) {
        const id = addBtn.dataset.add;
        const p = productById(id);
        if (!p) return;
        const opts = {};
        if (addBtn.dataset.size) opts.size = addBtn.dataset.size;
        if (addBtn.dataset.color) opts.color = addBtn.dataset.color;
        if (addBtn.dataset.qty) opts.qty = addBtn.dataset.qty;
        cartApi.add(id, opts);
        toast(`«${p.name}» به سبد خرید اضافه شد.`);
        return;
      }
      const favBtn = e.target.closest('[data-fav]');
      if (favBtn) {
        const id = favBtn.dataset.fav;
        const p = productById(id);
        if (!p) return;
        const added = wishApi.toggle(id);
        toast(added ? `«${p.name}» به علاقه‌مندی‌ها اضافه شد.` : `«${p.name}» از علاقه‌مندی‌ها حذف شد.`);
      }
    });

    document.addEventListener('bf:cart', syncCartUI);
    document.addEventListener('bf:wish', syncWishUI);

    // انیمیشن ورود
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const targets = $$('[data-reveal]');
      targets.forEach((el) => el.classList.add('reveal'));
      const obs = new IntersectionObserver((entries, o) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('is-in'); o.unobserve(entry.target); }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      targets.forEach((el) => obs.observe(el));
    }

    initSearch();
    syncWishUI();
    syncCartUI();
  }

  /* ---------- API عمومی ---------- */
  window.BF = {
    CFG, DATA, $, $$, fa, toEn, money, norm, discount, wa, asset, productUrl, productById, colorHex, catName,
    toast, read, write, itemKey, cardHtml, priceHtml, badgesHtml, color: colorHex,
    cart: cartApi, wish: wishApi,
    openLayer, closeLayer, syncScrollLock,
    waOrderLink(text) { return wa(text); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
