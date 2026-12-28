/* ==========================================================================
   بافتینه – تعامل‌های اصلی (وانیلا جاوااسکریپت، بدون کتابخانه)
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const toFa = (value) => String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  const toEn = (value) => String(value)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const faMoney = (n) => Number(n).toLocaleString('fa-IR');
  const pad2 = (n) => toFa(String(n).padStart(2, '0'));
  const WHATSAPP = '989192477435';
  const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

  /* ---------- ۱) هدر چسبان + دکمه بازگشت به بالا ---------- */
  const header = $('#siteHeader');
  const toTop = $('#toTop');
  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 8);
    toTop.hidden = y < 500;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- قفل اسکرول هنگام باز بودن لایه‌ها ---------- */
  const syncScrollLock = () => {
    const anyOpen = $$('.mmenu.is-open, .cart.is-open, .modal.is-open').length > 0;
    document.body.classList.toggle('no-scroll', anyOpen);
  };

  /* ---------- ۲) منوی موبایل ---------- */
  const menu = $('#mobileNav');
  const menuOverlay = $('#menuOverlay');
  const navToggle = $('#navToggle');
  const navClose = $('#navClose');

  const openMenu = () => {
    menu.classList.add('is-open');
    menuOverlay.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    menuOverlay.setAttribute('aria-hidden', 'false');
    navToggle.setAttribute('aria-expanded', 'true');
    syncScrollLock();
    navClose.focus();
  };
  const closeMenu = (returnFocus) => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menuOverlay.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menuOverlay.setAttribute('aria-hidden', 'true');
    navToggle.setAttribute('aria-expanded', 'false');
    syncScrollLock();
    if (returnFocus) navToggle.focus();
  };
  navToggle.addEventListener('click', openMenu);
  navClose.addEventListener('click', () => closeMenu(true));
  menuOverlay.addEventListener('click', () => closeMenu(true));
  $$('a', menu).forEach((link) => link.addEventListener('click', () => closeMenu(false)));

  /* ---------- ۳) منوی کشویی دسته‌بندی‌ها ---------- */
  const catItem = $('.nav__item--has-sub');
  const catBtn = $('#catMenuBtn');
  const setCatOpen = (open) => {
    catItem.classList.toggle('is-open', open);
    catBtn.setAttribute('aria-expanded', String(open));
  };
  catBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setCatOpen(!catItem.classList.contains('is-open'));
  });
  document.addEventListener('click', (e) => {
    if (!catItem.contains(e.target)) setCatOpen(false);
  });
  $$('a', catItem).forEach((a) => a.addEventListener('click', () => setCatOpen(false)));

  /* ---------- ۴) پنل جست‌وجو ---------- */
  const searchToggle = $('#searchToggle');
  const searchPanel = $('#searchPanel');
  const searchForm = $('#searchForm');
  const searchInput = $('#searchInput');
  const searchHint = $('#searchHint');

  const setSearchOpen = (open) => {
    searchPanel.hidden = !open;
    searchToggle.setAttribute('aria-expanded', String(open));
    if (open) searchInput.focus();
  };
  searchToggle.addEventListener('click', () => setSearchOpen(searchPanel.hidden));
  document.addEventListener('click', (e) => {
    if (!searchPanel.hidden && !searchPanel.contains(e.target) && !searchToggle.contains(e.target)) {
      setSearchOpen(false);
    }
  });

  /* ---------- ۵) فیلتر محصولات پرفروش ---------- */
  const state = { cat: 'all', query: '' };
  const cards = $$('#bsGrid .pcard');
  const chips = $$('.chip[data-cat]');
  const bsEmpty = $('#bsEmpty');
  const bsCount = $('#bsCount');

  const normalize = (text) => toEn(String(text || '')).replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  function applyFilters() {
    const q = normalize(state.query);
    let visible = 0;
    cards.forEach((card) => {
      const matchCat = state.cat === 'all' || card.dataset.cat === state.cat;
      const haystack = normalize(`${card.dataset.search || ''} ${card.textContent}`);
      const matchQuery = !q || haystack.includes(q);
      const show = matchCat && matchQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });
    bsEmpty.hidden = visible > 0;
    bsCount.textContent = visible > 0 ? `نمایش ${toFa(visible)} محصول` : 'محصولی پیدا نشد';
    chips.forEach((chip) => {
      const active = chip.dataset.cat === state.cat;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
    if (state.query) {
      searchHint.textContent = visible > 0
        ? `${toFa(visible)} محصول برای «${state.query}» پیدا شد.`
        : `برای «${state.query}» محصولی پیدا نشد.`;
    }
  }

  const setFilter = (cat) => {
    state.cat = cat || 'all';
    applyFilters();
  };
  chips.forEach((chip) => chip.addEventListener('click', () => setFilter(chip.dataset.cat)));

  $$('a[data-filter]').forEach((link) => {
    link.addEventListener('click', () => {
      state.query = '';
      setFilter(link.dataset.filter);
    });
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = searchInput.value.trim();
    state.cat = 'all';
    applyFilters();
    setSearchOpen(false);
    $('#products').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value.trim();
    applyFilters();
    if (!state.query) searchHint.textContent = 'نتیجه در بخش «پرفروش‌ترین محصولات» نمایش داده می‌شود.';
  });
  applyFilters();

  /* ---------- ۶) آکاردئون پرسش‌های متداول ---------- */
  const faqItems = $$('.faq__item');
  const setFaqOpen = (item, open) => {
    const btn = $('.faq__q', item);
    const panel = $('.faq__a', item);
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    panel.style.maxHeight = open ? `${panel.scrollHeight}px` : '0px';
  };
  faqItems.forEach((item) => {
    $('.faq__q', item).addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => { if (other !== item) setFaqOpen(other, false); });
      setFaqOpen(item, willOpen);
    });
  });
  faqItems.forEach((item) => setFaqOpen(item, item.classList.contains('is-open')));
  let faqTimer;
  window.addEventListener('resize', () => {
    clearTimeout(faqTimer);
    faqTimer = setTimeout(() => {
      $$('.faq__item.is-open').forEach((item) => {
        const panel = $('.faq__a', item);
        panel.style.maxHeight = 'none';
        const h = panel.scrollHeight;
        panel.style.maxHeight = `${h}px`;
      });
    }, 120);
  });

  /* ---------- ۷) شمارش معکوس پیشنهادها ---------- */
  const cd = { h: $('#cd-hours'), m: $('#cd-minutes'), s: $('#cd-seconds') };
  function tickCountdown() {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    let diff = Math.max(0, Math.floor((end - now) / 1000));
    cd.h.textContent = pad2(Math.floor(diff / 3600));
    cd.m.textContent = pad2(Math.floor((diff % 3600) / 60));
    cd.s.textContent = pad2(diff % 60);
  }
  tickCountdown();
  window.setInterval(tickCountdown, 1000);

  /* ---------- ۸) پیام شناور ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 3000);
  }

  /* ---------- ۹) سبد خرید کشویی ---------- */
  const CART_KEY = 'bafteene_cart_v1';
  const FREE_SHIPPING = 1500000;
  const cartDrawer = $('#cartDrawer');
  const cartOverlay = $('#cartOverlay');
  const cartToggle = $('#cartToggle');
  const cartClose = $('#cartClose');
  const cartItemsEl = $('#cartItems');
  const cartEmpty = $('#cartEmpty');
  const cartFoot = $('#cartFoot');
  const cartCount = $('#cartCount');
  const cartTitleCount = $('#cartTitleCount');
  const cartTotal = $('#cartTotal');
  const cartCheckout = $('#cartCheckout');
  const shipMsg = $('#shipMsg');
  const shipBarFill = $('#shipBarFill');

  function loadCart() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((it) => it && typeof it.id === 'string' && typeof it.name === 'string' && Number(it.price) > 0)
        .map((it) => ({
          id: it.id,
          name: it.name,
          price: Number(it.price),
          img: String(it.img || ''),
          qty: Math.min(99, Math.max(1, parseInt(it.qty, 10) || 1)),
        }));
    } catch (err) {
      return [];
    }
  }
  function saveCart() {
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (err) { /* حافظه محلی غیرفعال است */ }
  }

  let cart = loadCart();
  const cartQty = () => cart.reduce((sum, it) => sum + it.qty, 0);
  const cartSum = () => cart.reduce((sum, it) => sum + it.qty * it.price, 0);

  function renderCart() {
    cartItemsEl.textContent = '';
    const empty = cart.length === 0;
    cartEmpty.hidden = !empty;
    cartFoot.hidden = empty;

    const count = cartQty();
    const total = cartSum();
    cartCount.textContent = toFa(count);
    cartCount.hidden = count === 0;
    cartTitleCount.textContent = count ? `(${toFa(count)} کالا)` : '';
    cartTotal.textContent = `${faMoney(total)} تومان`;

    if (!empty) {
      const frag = document.createDocumentFragment();
      cart.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'cart-item';
        li.dataset.id = item.id;

        const img = document.createElement('img');
        img.className = 'cart-item__img';
        img.src = item.img;
        img.alt = item.name;
        img.width = 68;
        img.height = 68;

        const info = document.createElement('div');
        info.className = 'cart-item__info';
        const name = document.createElement('h3');
        name.className = 'cart-item__name';
        name.textContent = item.name;
        const unit = document.createElement('span');
        unit.className = 'cart-item__price';
        unit.textContent = `${faMoney(item.price)} تومان`;
        const qty = document.createElement('div');
        qty.className = 'qty';
        qty.innerHTML = `<button type="button" data-action="dec" aria-label="کاهش تعداد">−</button><span aria-live="polite">${toFa(item.qty)}</span><button type="button" data-action="inc" aria-label="افزایش تعداد">+</button>`;
        info.append(name, unit, qty);

        const side = document.createElement('div');
        side.className = 'cart-item__side';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'cart-item__remove';
        remove.dataset.action = 'remove';
        remove.setAttribute('aria-label', `حذف ${item.name} از سبد`);
        remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';
        const line = document.createElement('span');
        line.className = 'cart-item__total';
        line.textContent = `${faMoney(item.price * item.qty)} تومان`;
        side.append(remove, line);

        li.append(img, info, side);
        frag.appendChild(li);
      });
      cartItemsEl.appendChild(frag);
    }

    const remain = Math.max(0, FREE_SHIPPING - total);
    if (empty) {
      shipMsg.textContent = 'با خرید بالای ۱٬۵۰۰٬۰۰۰ تومان، ارسال رایگان می‌شود.';
      shipMsg.classList.remove('is-free');
      shipBarFill.style.width = '0%';
    } else if (remain > 0) {
      shipMsg.textContent = `${faMoney(remain)} تومان تا ارسال رایگان باقی مانده است.`;
      shipMsg.classList.remove('is-free');
      shipBarFill.style.width = `${Math.min(100, (total / FREE_SHIPPING) * 100)}%`;
    } else {
      shipMsg.textContent = 'تبریک! ارسال این سفارش رایگان است.';
      shipMsg.classList.add('is-free');
      shipBarFill.style.width = '100%';
    }

    // پیام آماده سفارش برای واتساپ
    if (!empty) {
      const lines = cart.map((it, i) => `${toFa(i + 1)}. ${it.name} × ${toFa(it.qty)} — ${faMoney(it.price * it.qty)} تومان`);
      const text = `سلام بافتینه،\nمی‌خواهم این سفارش را ثبت کنم:\n${lines.join('\n')}\n\nجمع کل: ${faMoney(total)} تومان`;
      cartCheckout.href = waLink(text);
    } else {
      cartCheckout.href = waLink('سلام بافتینه، درباره محصولات سایت سوال داشتم.');
    }
  }

  function addToCart(product) {
    const id = String(product.id || '');
    const price = Number(product.price) || 0;
    if (!id || !product.name || price <= 0) return;
    const found = cart.find((it) => it.id === id);
    if (found) found.qty = Math.min(99, found.qty + 1);
    else cart.push({ id, name: String(product.name), price, img: String(product.img || ''), qty: 1 });
    saveCart();
    renderCart();
    showToast(`«${product.name}» به سبد خرید اضافه شد.`);
  }

  const openCart = () => {
    closeMenu(false);
    cartDrawer.classList.add('is-open');
    cartOverlay.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartOverlay.setAttribute('aria-hidden', 'false');
    syncScrollLock();
    cartClose.focus();
  };
  const closeCart = (returnFocus) => {
    if (!cartDrawer.classList.contains('is-open')) return;
    cartDrawer.classList.remove('is-open');
    cartOverlay.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartOverlay.setAttribute('aria-hidden', 'true');
    syncScrollLock();
    if (returnFocus) cartToggle.focus();
  };
  cartToggle.addEventListener('click', openCart);
  cartClose.addEventListener('click', () => closeCart(true));
  cartOverlay.addEventListener('click', () => closeCart(true));
  $('#cartContinue').addEventListener('click', () => closeCart(true));
  $('#cartEmptyBtn').addEventListener('click', () => {
    closeCart(false);
    $('#products').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('.cart-item');
    const idx = cart.findIndex((it) => it.id === li.dataset.id);
    if (idx === -1) return;
    const action = btn.dataset.action;
    if (action === 'inc') cart[idx].qty = Math.min(99, cart[idx].qty + 1);
    else if (action === 'dec') {
      cart[idx].qty -= 1;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
    } else if (action === 'remove') {
      const removed = cart.splice(idx, 1)[0];
      showToast(`«${removed.name}» از سبد حذف شد.`);
    }
    saveCart();
    renderCart();
  });
  renderCart();

  /* ---------- ۱۰) پنجره مشاهده محصول ---------- */
  const productModal = $('#productModal');
  const articleModal = $('#articleModal');
  const pm = {
    img: $('#pmImg'), cat: $('#pmCat'), title: $('#pmTitle'), stars: $('#pmStars'),
    rating: $('#pmRating'), desc: $('#pmDesc'), price: $('#pmPrice'), old: $('#pmOld'), wa: $('#pmWhatsapp'),
  };
  let currentProduct = null;
  let modalTrigger = null;

  const readProduct = (btn) => {
    const d = btn.dataset;
    return {
      id: d.id, name: d.name, price: Number(d.price), old: Number(d.old) || 0,
      img: d.img, cat: d.cat || '', rating: d.rating || '5', desc: d.desc || '',
    };
  };

  function openProduct(product, trigger) {
    currentProduct = product;
    modalTrigger = trigger || null;
    pm.img.src = product.img;
    pm.img.alt = product.name;
    pm.cat.textContent = product.cat;
    pm.title.textContent = product.name;
    pm.stars.style.setProperty('--rating', product.rating);
    pm.stars.setAttribute('aria-label', `امتیاز ${toFa(product.rating)} از ۵`);
    pm.rating.textContent = toFa(product.rating);
    pm.desc.textContent = product.desc;
    pm.price.innerHTML = `${faMoney(product.price)} <small>تومان</small>`;
    if (product.old > product.price) {
      pm.old.textContent = `${faMoney(product.old)} تومان`;
      pm.old.hidden = false;
    } else {
      pm.old.textContent = '';
      pm.old.hidden = true;
    }
    pm.wa.href = waLink(`سلام بافتینه، می‌خواهم «${product.name}» را سفارش دهم. لطفاً درباره رنگ و سایز راهنمایی‌ام کنید.`);
    productModal.classList.add('is-open');
    productModal.setAttribute('aria-hidden', 'false');
    syncScrollLock();
    $('#pmAdd').focus();
  }

  function closeModals(returnFocus) {
    const wasOpen = productModal.classList.contains('is-open') || articleModal.classList.contains('is-open');
    [productModal, articleModal].forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    syncScrollLock();
    if (wasOpen && returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
  }

  $('#pmAdd').addEventListener('click', () => {
    if (!currentProduct) return;
    const product = currentProduct;
    closeModals(null);
    addToCart(product);
    openCart();
  });

  /* ---------- ۱۱) مقاله‌های مجله بافت ---------- */
  const ARTICLES = {
    shawl: {
      title: 'راهنمای کامل انتخاب شال و روسری بافت برای زمستان',
      read: '۵ دقیقه مطالعه',
      date: '۱۸ آذر ۱۴۰۵',
      datetime: '2026-12-09',
      img: 'assets/cat-shawl.webp',
      alt: 'شال و روسری بافت دست‌باف زمستانی روی هم چیده‌شده با سوزن بافت',
      blocks: [
        { t: 'p', v: 'شال و روسری بافت یکی از آن تکه‌هایی است که هم گرم است و هم به هر لباسی می‌آید. اما وقتی پای خرید می‌نشیند، انتخاب بین پشمی و آکریلیک، رنگ‌ها و اندازه‌ها کمی گیج‌کننده می‌شود. در این راهنما قدم‌به‌قدم همراهتان هستیم.' },
        { t: 'h', v: 'پشمی یا آکریلیک؟' },
        { t: 'p', v: 'اگر بیشتر در فضای باز و سرما هستید، شال با نخ پشمی یا مرینو گرمای بیشتری می‌دهد و سال‌ها ماندگارتر است. اگر پوست حساسی دارید یا شال را روی لباس‌های نازک می‌اندازید، آکریلیک ضدخارش سبک‌تر و نرم‌تر است و خارش نمی‌دهد. ترکیب پشم و آکریلیک یک انتخاب میانه و خوش‌قیمت است.' },
        { t: 'h', v: 'چه رنگی انتخاب کنیم؟' },
        { t: 'p', v: 'کرم، شتری و خاکی با اکثر پالت‌های پوشاک کنار می‌آیند و انتخاب مطمئنی برای هدیه هستند. زیتونی و خردلی با لباس‌های تیره جلوه‌ای گرم و پاییزی می‌سازند و آجری هم برای مانتو و پالتوی مشکی یا سرمه‌ای عالی است. اگر نمی‌دانید چه رنگی به لباس‌هایتان می‌آید، عکس لباس‌تان را برای ما در واتساپ بفرستید.' },
        { t: 'h', v: 'اندازه و نحوه بستن شال' },
        { t: 'p', v: 'شال‌های مستطیلی معمولاً ۶۰ تا ۷۵ سانتی‌متر عرض و ۱۸۰ تا ۲۰۰ سانتی‌متر طول دارند و برای بستن‌های مختلف مناسب‌اند. شال‌های بزرگ‌تر مثل شال سه‌گوش یا شال گردنی را می‌توان روی کت و پالتو انداخت. اگر قدتان کوتاه‌تر است، شال‌های باریک‌تر و بلندتر فرم بهتری می‌دهند.' },
        { t: 'p', v: 'در پایان، شال را طوری انتخاب کنید که هم با لباس‌های زمستانی‌تان هماهنگ باشد و هم راحت روی پوستتان بنشیند. در بافتینه می‌توانید رنگ و اندازه دلخواهتان را سفارش دهید تا شالی داشته باشید که دقیقاً مناسب خودتان است.' },
      ],
    },
    care: {
      title: 'چطور لباس بافت را بشوییم که کش نیاید و پشمی نشود؟',
      read: '۴ دقیقه مطالعه',
      date: '۵ آذر ۱۴۰۵',
      datetime: '2026-11-26',
      img: 'assets/cat-sweater.webp',
      alt: 'پلیورهای بافت قهوه‌ای و زیتونی روی هم چیده‌شده',
      blocks: [
        { t: 'p', v: 'لباس بافت با یک شست‌وشوی درست، سال‌ها نو می‌ماند و با یک اشتباه کوچک، کش می‌آید یا کلافه می‌شود. خبر خوب این است که قوانین ساده‌ای دارد که یاد گرفتنشان چند دقیقه بیشتر وقت نمی‌گیرد.' },
        { t: 'h', v: 'قبل از شست‌وشو' },
        { t: 'p', v: 'برچسب لباس را بخوانید. لباس بافت را با لباس‌هایی که دکمه، زیپ یا قلاب دارند نشویید تا نخ‌ها کشیده نشوند. اگر لباس رنگ تیره است، بار اول جدا بشویید تا بعد رنگ پس ندهد.' },
        { t: 'h', v: 'شست‌وشوی دستی، آرام و با آب سرد' },
        { t: 'p', v: 'در تشت آب سرد یا حداکثر ۳۰ درجه، کمی مایع ملایم یا شامپوی لباس بافت حل کنید. لباس را داخل آب بگذارید و بدون مالیدن و چنگ زدن، آرام فشار دهید. پانزده دقیقه خیس خوردن کافی است. سپس آب را عوض کنید و تا وقتی کف صابون باقی مانده لباس را بشویید.' },
        { t: 'h', v: 'آب‌گیری بدون پیچاندن' },
        { t: 'p', v: 'هرگز لباس خیس را نپیچانید یا نچلانید. آن را روی حوله سفید تمیز پهن کنید و لوله کنید و با فشار ملایم دست، آب اضافه را بگیرید. این کار از کش‌آمدن و وارفتگی لباس جلوگیری می‌کند.' },
        { t: 'h', v: 'خشک‌کردن درازکش' },
        { t: 'p', v: 'لباس را روی حوله خشک یا زیرانداز توری پهن کنید و شکل طبیعی‌اش را بدهید. در سایه و دور از شوفاژ و نور مستقیم آفتاب خشک شود. هرگز لباس بافت خیس را روی چوب‌لباسی نیاویزید؛ وزن آب باعث کش‌آمدن و تغییر فرم شانه‌ها می‌شود.' },
        { t: 'p', v: 'برای نگهداری، لباس بافت را تا کنید و در کشو یا قفسه بگذارید. اگر گلوله‌های ریز روی لباس افتاد، با شانه مخصوص بافت یا ماشین ضدپرز به‌آرامی بردارید.' },
      ],
    },
    size: {
      title: 'پلیور و مانتو بافت را با چه سایزی بخریم؟',
      read: '۶ دقیقه مطالعه',
      date: '۲۱ آبان ۱۴۰۵',
      datetime: '2026-11-12',
      img: 'assets/cat-manto.webp',
      alt: 'مانتو کاردیگان بافت قرمز روی چوب‌لباسی',
      blocks: [
        { t: 'p', v: 'سایزبندی لباس‌های بافت با لباس‌های آماده کمی متفاوت است؛ چون بافت کش می‌آید و فرم می‌گیرد. در این مقاله یاد می‌گیرید سایز درست خودتان را در دو دقیقه پیدا کنید.' },
        { t: 'h', v: 'اندازه‌گیری دور سینه' },
        { t: 'p', v: 'متر خیاطی را دور سینه، در برجسته‌ترین نقطه، بگیرید. متر نباید سفت باشد و نه شل؛ باید راحت روی بدن بنشیند. عدد به دست آمده را با جدول سایزبندی سیته مقایسه کنید: ۸۸ تا ۹۴ سایز S، ۹۴ تا ۱۰۰ سایز M، ۱۰۰ تا ۱۰۶ سایز L، ۱۰۶ تا ۱۱۲ سایز XL و ۱۱۲ تا ۱۲۰ سایز XXL است.' },
        { t: 'h', v: 'قد لباس و قد آستین' },
        { t: 'p', v: 'قد لباس را از کنار گردن تا پایین‌ترین قسمت دلخواه اندازه بگیرید. برای پلیور معمولاً عدد ۶۰ تا ۶۶ و برای مانتو و کاردیگان ۷۵ تا ۹۵ سانتی‌متر است. قد آستین را هم از سرشانه تا مچ انجام اندازه بگیرید تا آستین کوتاه یا بلند نشود.' },
        { t: 'h', v: 'بین دو سایز هستید؟' },
        { t: 'p', v: 'برای لباس‌های بافت، سایز بزرگ‌تر را انتخاب کنید؛ چون بافت هم کشسانی دارد و هم کمی جمع می‌شود. اگر مدل را دوست دارید ولی سایز شما در جدول نیست، در بافتینه می‌توانید سایز خودتان را سفارش دهید.' },
        { t: 'p', v: 'برای مانتو و کاردیگان، اگر می‌خواهید روی لباس کلفت‌تر بپوشید، یک سایز بالاتر بگیرید. برای پلیور یقه‌گرد چسبان هم سایز دقیق خودتان بهترین انتخاب است. مشاوره سایز در واتساپ بافتینه رایگان است.' },
      ],
    },
  };
  const am = { img: $('#amImg'), meta: $('#amMeta'), title: $('#amTitle'), body: $('#amBody') };

  function openArticle(key, trigger) {
    const data = ARTICLES[key];
    if (!data) return;
    modalTrigger = trigger || null;
    am.img.src = data.img;
    am.img.alt = data.alt;
    am.title.textContent = data.title;
    am.meta.innerHTML = `<svg class="icon icon--xs" aria-hidden="true"><use href="#i-clock"></use></svg><span>${data.read}</span><span aria-hidden="true">•</span><time datetime="${data.datetime}">${data.date}</time>`;
    am.body.textContent = '';
    data.blocks.forEach((block) => {
      const el = document.createElement(block.t === 'h' ? 'h3' : 'p');
      el.textContent = block.v;
      am.body.appendChild(el);
    });
    articleModal.classList.add('is-open');
    articleModal.setAttribute('aria-hidden', 'false');
    syncScrollLock();
    $('.modal__close', articleModal).focus();
  }

  /* ---------- کلیک‌های سراسری ---------- */
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.js-add');
    if (addBtn) {
      addToCart(readProduct(addBtn));
      return;
    }
    const viewBtn = e.target.closest('.js-view');
    if (viewBtn) {
      const source = viewBtn.closest('.pcard') && viewBtn.closest('.pcard').querySelector('.js-add');
      if (source) openProduct(readProduct(source), viewBtn);
      return;
    }
    const articleBtn = e.target.closest('.js-article');
    if (articleBtn) {
      openArticle(articleBtn.dataset.article, articleBtn);
      return;
    }
    const closer = e.target.closest('[data-close-modal]');
    if (closer) {
      closeModals(modalTrigger);
      return;
    }
    if (e.target.classList.contains('modal')) closeModals(modalTrigger);
  });

  /* ---------- ۱۲) بستن لایه‌ها با Escape ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (productModal.classList.contains('is-open') || articleModal.classList.contains('is-open')) {
      closeModals(modalTrigger);
    } else if (cartDrawer.classList.contains('is-open')) {
      closeCart(true);
    } else if (menu.classList.contains('is-open')) {
      closeMenu(true);
    } else if (!searchPanel.hidden) {
      setSearchOpen(false);
    } else if (catItem.classList.contains('is-open')) {
      setCatOpen(false);
    }
  });

  /* ---------- ۱۳) اسلایدر نظر مشتریان ---------- */
  const tTrack = $('#tTrack');
  const tPrev = $('#tPrev');
  const tNext = $('#tNext');
  const tDots = $('#tDots');
  const tCards = $$('.tcard', tTrack);

  const visiblePerView = () => {
    if (window.innerWidth <= 720) return 1;
    if (window.innerWidth <= 980) return 2;
    return 3;
  };
  const pageCount = () => Math.max(1, Math.ceil(tCards.length / visiblePerView()));
  const tStep = () => (tCards.length > 1 ? tCards[1].offsetLeft - tCards[0].offsetLeft : tCards[0].offsetWidth);
  let tPage = 0;

  function buildDots() {
    tDots.textContent = '';
    const pages = pageCount();
    for (let i = 0; i < pages; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `اسلاید ${toFa(i + 1)}`);
      dot.addEventListener('click', () => goToPage(i));
      tDots.appendChild(dot);
    }
    tPage = Math.min(tPage, pages - 1);
    updateDots();
  }
  function updateDots() {
    Array.from(tDots.children).forEach((dot, i) => dot.classList.toggle('is-active', i === tPage));
  }
  function goToPage(page, smooth = true) {
    const pages = pageCount();
    tPage = ((page % pages) + pages) % pages;
    // RTL: اسکرول به سمت چپ مقداری منفی است
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
    const offset = tPage * visiblePerView() * tStep();
    tTrack.scrollTo({ left: dir * offset, behavior: smooth ? 'smooth' : 'auto' });
    updateDots();
  }
  const syncPageFromScroll = () => {
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
    const pos = Math.abs(tTrack.scrollLeft);
    const unit = visiblePerView() * tStep();
    if (unit > 0) {
      tPage = Math.min(pageCount() - 1, Math.round(pos / unit));
      updateDots();
    }
  };
  let scrollTimer;
  tTrack.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(syncPageFromScroll, 90);
  }, { passive: true });
  tPrev.addEventListener('click', () => goToPage(tPage - 1));
  tNext.addEventListener('click', () => goToPage(tPage + 1));
  buildDots();
  window.addEventListener('resize', () => { buildDots(); goToPage(tPage, false); });

  /* ---------- ۱۴) فرم تماس و سفارش ---------- */
  const cfForm = $('#contactForm');
  const cfMsg = $('#cfMsg');
  const cf = {
    name: $('#cfName'), phone: $('#cfPhone'), subject: $('#cfSubject'),
    product: $('#cfProduct'), message: $('#cfMessage'),
  };
  const cfErr = { name: $('#cfNameErr'), phone: $('#cfPhoneErr'), subject: $('#cfSubjectErr'), message: $('#cfMessageErr') };

  const clearError = (key) => {
    cf[key].removeAttribute('aria-invalid');
    if (cfErr[key]) cfErr[key].textContent = '';
    if (cfMsg.classList.contains('is-error')) {
      cfMsg.textContent = '';
      cfMsg.classList.remove('is-error');
    }
  };
  Object.keys(cf).forEach((key) => {
    const handler = () => clearError(key);
    cf[key].addEventListener('input', handler);
    cf[key].addEventListener('change', handler);
  });

  function normalizePhone(raw) {
    return toEn(raw).replace(/[\s\-()]/g, '').replace(/^(\+98|0098|98)/, '0');
  }

  function validateForm() {
    const name = cf.name.value.trim();
    const phone = normalizePhone(cf.phone.value);
    const subject = cf.subject.value;
    const message = cf.message.value.trim();

    const errors = {
      name: name.length < 3 ? 'نام و نام خانوادگی را کامل بنویسید.' : '',
      phone: /^09\d{9}$/.test(phone) ? '' : 'شماره تماس معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹',
      subject: subject ? '' : 'موضوع درخواست را انتخاب کنید.',
      message: message.length < 10 ? 'پیام را کمی کامل‌تر بنویسید (حداقل ۱۰ حرف).' : '',
    };
    let firstBad = null;
    Object.keys(errors).forEach((key) => {
      cfErr[key].textContent = errors[key];
      if (errors[key]) cf[key].setAttribute('aria-invalid', 'true');
      else cf[key].removeAttribute('aria-invalid');
      if (errors[key] && !firstBad) firstBad = cf[key];
    });
    return { firstBad, data: { name, phone, subject, message, product: cf.product.value.trim() } };
  }

  const buildOrderMessage = (data) => {
    let text = `سلام بافتینه،\nنام: ${data.name}\nشماره تماس: ${data.phone}\nموضوع: ${data.subject}`;
    if (data.product) text += `\nمحصول/مدل: ${data.product}`;
    text += `\nپیام: ${data.message}`;
    return text;
  };

  cfForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const { firstBad, data } = validateForm();
    if (firstBad) {
      cfMsg.classList.add('is-error');
      cfMsg.textContent = 'لطفاً فیلدهای مشخص‌شده را کامل و درست پر کنید.';
      firstBad.focus();
      return;
    }
    cfForm.reset();
    cfMsg.classList.remove('is-error');
    cfMsg.classList.add('is-ok');
    cfMsg.textContent = `درخواست شما ثبت شد، ${data.name} عزیز. همکاران بافتینه در ساعات کاری با شماره ${toFa(data.phone)} تماس می‌گیرند. اگر عجله دارید، پیام را از دکمه واتساپ هم بفرستید.`;
    showToast('درخواست شما با موفقیت ثبت شد.');
  });

  $('#cfWhatsapp').addEventListener('click', () => {
    const { firstBad, data } = validateForm();
    if (firstBad) {
      cfMsg.classList.add('is-error');
      cfMsg.textContent = 'برای ارسال در واتساپ، ابتدا فیلدهای مشخص‌شده را کامل کنید.';
      firstBad.focus();
      return;
    }
    cfMsg.classList.remove('is-error', 'is-ok');
    cfMsg.textContent = '';
    window.open(waLink(buildOrderMessage(data)), '_blank', 'noopener');
  });

  /* ---------- ۱۵) لینک فعال منو هنگام اسکرول + انیمیشن ورود ---------- */
  const navLinks = $$('.nav__link[href^="#"]');
  const sections = $$('main section[id]');
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach((sec) => navObserver.observe(sec));

    const revealTargets = $$('.cat-card, .pcard, .why-card, .step, .guide-card, .bcard, .tcard, .size-card');
    revealTargets.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
    });
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach((el) => revealObserver.observe(el));
  }
})();
