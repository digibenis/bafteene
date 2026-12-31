/* بافتینه – صفحه سبد خرید: نمایش اقلام، خلاصه سفارش، فرم سفارش و ذخیره در مرورگر */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, toEn, money, asset, productUrl } = BF;

  const listEl = $('#cartPageItems');
  if (!listEl) return;
  const FREE = Number(BF.CFG.freeShipping) || 1500000;
  const els = {
    list: listEl,
    empty: $('#cartEmptyPage'),
    orderPanel: $('#orderPanel'),
    success: $('#orderSuccess'),
    clear: $('#cartClear'),
    sumItems: $('#sumItems'),
    sumSaved: $('#sumSaved'),
    sumTotal: $('#sumTotal'),
    sumShip: $('#sumShip'),
    sumSavedRow: $('#sumSavedRow'),
    summary: $('#summaryPanel'),
    form: $('#orderForm'),
    msg: $('#ofMsg'),
    goForm: $('#goOrderForm'),
  };

  const faDigits = (v) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const normPhone = (raw) => toEn(raw).replace(/[\s\-()]/g, '').replace(/^(\+98|0098|98)/, '0');

  function render() {
    const items = BF.cart.detailed();
    const total = BF.cart.total();
    const saved = BF.cart.saved();
    const empty = items.length === 0;

    els.list.innerHTML = items.map((it) => {
      const p = it.product;
      const variant = [it.color, it.size].filter(Boolean).join(' · ');
      return `
        <li class="citem-row" data-key="${it.key}">
          <img src="${asset(p.img)}" alt="${p.name}" width="84" height="84" loading="lazy">
          <div class="citem-info">
            <a class="citem-name" href="${productUrl(p)}">${p.name}</a>
            ${variant ? `<span class="citem-variant">${variant}</span>` : ''}
            <span class="citem-price">${money(p.price)} تومان${p.old > p.price ? ` <span class="price-old">${money(p.old)}</span>` : ''}</span>
            <div class="qty" style="margin-top:6px">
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

    els.empty.hidden = !empty;
    els.list.hidden = empty;
    els.orderPanel.hidden = empty;
    els.clear.hidden = empty;
    els.sumItems.textContent = `${money(total)} تومان`;
    els.sumTotal.textContent = `${money(total)} تومان`;
    els.sumSaved.textContent = `${money(saved)} تومان`;
    els.sumSavedRow.hidden = saved <= 0;
    if (empty) {
      els.sumShip.textContent = 'سبد خرید شما خالی است.';
      els.sumShip.classList.remove('is-free');
      if (els.goForm) { els.goForm.hidden = true; }
    } else if (total >= FREE) {
      els.sumShip.textContent = 'ارسال این سفارش رایگان است.';
      els.sumShip.classList.add('is-free');
      if (els.goForm) els.goForm.hidden = false;
    } else {
      els.sumShip.textContent = `${money(FREE - total)} تومان تا ارسال رایگان باقی مانده است. هزینه ارسال سفارش‌های کمتر از این مبلغ پس از تأیید سفارش و بر اساس شهر شما اعلام می‌شود.`;
      els.sumShip.classList.remove('is-free');
      if (els.goForm) els.goForm.hidden = false;
    }
    if (empty && !els.success.hidden === false) { /* فرم پس از ثبت سفارش پنهان می‌ماند */ }
  }

  els.list.addEventListener('click', (e) => {
    const row = e.target.closest('.citem-row');
    if (!row) return;
    const key = row.dataset.key;
    const item = BF.cart.detailed().find((x) => x.key === key);
    if (!item) return;
    const qbtn = e.target.closest('[data-qty]');
    if (qbtn) { BF.cart.setQty(key, item.qty + Number(qbtn.dataset.qty)); return; }
    if (e.target.closest('[data-remove]')) {
      BF.cart.remove(key);
      BF.toast(`«${item.product.name}» از سبد خرید حذف شد.`);
    }
  });

  els.clear.addEventListener('click', () => {
    if (!window.confirm('همه اقلام از سبد خرید حذف شوند؟')) return;
    BF.cart.clear();
    BF.toast('سبد خرید خالی شد.');
  });

  document.addEventListener('bf:cart', () => { render(); if (!els.success.hidden) { /* نتیجه سفارش قبلی را دست نزن */ } });

  /* ---------- فرم سفارش ---------- */
  const f = {
    name: $('#ofName'), phone: $('#ofPhone'), city: $('#ofCity'),
    address: $('#ofAddress'), postal: $('#ofPostal'), note: $('#ofNote'), gift: $('#ofGift'),
  };
  const errEls = {
    name: $('#ofNameErr'), phone: $('#ofPhoneErr'), city: $('#ofCityErr'), address: $('#ofAddressErr'), postal: $('#ofPostalErr'),
  };
  if (!els.form) return;

  // پرکردن اطلاعات از آخرین سفارش
  const savedCustomer = BF.read('bafteene_customer_v1', null);
  if (savedCustomer && typeof savedCustomer === 'object') {
    Object.keys(f).forEach((k) => {
      if (k === 'gift' || !f[k]) return;
      const v = savedCustomer[k];
      if (typeof v === 'string' && v) f[k].value = v;
    });
    if (f.gift && savedCustomer.gift) f.gift.checked = true;
  }

  Object.keys(errEls).forEach((k) => {
    if (!f[k]) return;
    const clear = () => { f[k].removeAttribute('aria-invalid'); if (errEls[k]) errEls[k].textContent = ''; };
    f[k].addEventListener('input', clear);
    f[k].addEventListener('change', clear);
  });

  function validate() {
    const data = {
      name: f.name.value.trim(),
      phone: normPhone(f.phone.value),
      city: f.city.value.trim(),
      address: f.address.value.trim(),
      postal: toEn(f.postal.value).replace(/\D/g, ''),
      note: f.note.value.trim(),
      gift: f.gift ? f.gift.checked : false,
    };
    const errors = {
      name: data.name.length < 3 ? 'نام و نام خانوادگی را کامل بنویسید.' : '',
      phone: /^09\d{9}$/.test(data.phone) ? '' : 'شماره موبایل معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹',
      city: data.city.length < 2 ? 'نام شهر را بنویسید.' : '',
      address: data.address.length < 10 ? 'نشانی کامل پستی را بنویسید (حداقل ۱۰ حرف).' : '',
      postal: data.postal && !/^\d{10}$/.test(data.postal) ? 'کد پستی باید ۱۰ رقم باشد.' : '',
    };
    let firstBad = null;
    Object.keys(errors).forEach((k) => {
      if (errEls[k]) errEls[k].textContent = errors[k];
      if (errors[k]) { f[k].setAttribute('aria-invalid', 'true'); if (!firstBad) firstBad = f[k]; }
      else f[k].removeAttribute('aria-invalid');
    });
    return { firstBad, data };
  }

  function buildOrderMessage(order) {
    const lines = order.items.map((it, i) => {
      const variant = [it.color, it.size].filter(Boolean).join(' / ');
      return `${faDigits(i + 1)}. ${it.name}${variant ? ` (${variant})` : ''} × ${faDigits(it.qty)} — ${money(it.price * it.qty)} تومان`;
    });
    const c = order.customer;
    let t = `سلام بافتینه، سفارش من ثبت شد.\nکد پیگیری: ${order.code}\nنام: ${c.name}\nموبایل: ${c.phone}\nشهر: ${c.city}\nنشانی: ${c.address}`;
    if (c.postal) t += `\nکد پستی: ${c.postal}`;
    t += `\nبسته‌بندی هدیه: ${c.gift ? 'بله' : 'خیر'}`;
    if (c.note) t += `\nتوضیحات: ${c.note}`;
    t += `\n\nاقلام سفارش:\n${lines.join('\n')}`;
    if (order.saved > 0) t += `\nسود شما از تخفیف: ${money(order.saved)} تومان`;
    t += `\nمبلغ قابل پرداخت: ${money(order.total)} تومان`;
    return t;
  }

  const code = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const rand = Math.floor(Math.random() * 900 + 100);
    return `BF-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rand}`;
  };

  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = BF.cart.detailed();
    if (!items.length) { BF.toast('سبد خرید شما خالی است.'); return; }
    const { firstBad, data } = validate();
    if (firstBad) {
      els.msg.className = 'form-msg is-error';
      els.msg.textContent = 'لطفاً فیلدهای مشخص‌شده را کامل و درست پر کنید.';
      firstBad.focus();
      return;
    }
    const order = {
      code: code(),
      at: new Date().toISOString(),
      items: items.map((it) => ({ id: it.id, name: it.product.name, size: it.size, color: it.color, qty: it.qty, price: it.product.price })),
      total: BF.cart.total(),
      saved: BF.cart.saved(),
      customer: data,
    };
    const orders = BF.read('bafteene_orders_v1', []);
    const list = Array.isArray(orders) ? orders : [];
    list.push(order);
    const stored = BF.write('bafteene_orders_v1', list.slice(-30));
    BF.write('bafteene_customer_v1', data);
    if (!stored) {
      els.msg.className = 'form-msg is-error';
      els.msg.textContent = 'حافظه مرورگر شما اجازه ذخیره ندارد. لطفاً تنظیمات مرورگر را بررسی کنید یا سفارش را مستقیم در واتساپ بفرستید.';
      return;
    }
    const waHref = BF.wa(buildOrderMessage(order));
    els.msg.className = 'form-msg';
    els.msg.textContent = '';
    els.form.reset();
    els.orderPanel.hidden = true;
    els.success.hidden = false;
    $('#osCode').textContent = order.code;
    $('#osText').innerHTML = `${data.name} عزیز، سفارش شما با کد <strong>${order.code}</strong> در همین مرورگر ذخیره شد. برای قطعی‌شدن سفارش، خلاصه آن را در واتساپ بفرستید تا موجودی و هزینه ارسال را تأیید کنیم.`;
    $('#orderWa').href = waHref;
    els.success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    BF.cart.clear();
    BF.toast('سفارش ثبت شد و در مرورگر ذخیره گردید.');
  });

  const again = $('#orderAgain');
  if (again) again.addEventListener('click', () => {
    els.success.hidden = true;
    els.orderPanel.hidden = false;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  if (els.goForm) els.goForm.addEventListener('click', () => {
    els.orderPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const n = $('#ofName');
    if (n) window.setTimeout(() => n.focus({ preventScroll: true }), 450);
  });

  render();
})();
