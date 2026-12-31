/* بافتینه – تعامل‌های صفحه اصلی: شمارش معکوس، پرسش‌ها، نظرات، مقاله‌ها، فرم تماس */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, toEn, toFa, money } = window.BF;
  const faDigits = (v) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const pad2 = (n) => faDigits(String(n).padStart(2, '0'));

  /* ---------- شمارش معکوس پیشنهاد ویژه ---------- */
  const hours = $('#cdHours');
  if (hours) {
    const mins = $('#cdMinutes');
    const secs = $('#cdSeconds');
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, Math.floor((end - now) / 1000));
      hours.textContent = pad2(Math.floor(diff / 3600));
      mins.textContent = pad2(Math.floor((diff % 3600) / 60));
      secs.textContent = pad2(diff % 60);
    };
    tick();
    window.setInterval(tick, 1000);
  }

  /* ---------- آکاردئون پرسش‌های متداول ---------- */
  const faqItems = $$('.faq-item');
  const setFaq = (item, open) => {
    const btn = $('.faq-q', item);
    const panel = $('.faq-a', item);
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    panel.style.maxHeight = open ? `${panel.scrollHeight}px` : '0px';
  };
  faqItems.forEach((item) => {
    $('.faq-q', item).addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => { if (other !== item) setFaq(other, false); });
      setFaq(item, willOpen);
    });
  });
  faqItems.forEach((item) => setFaq(item, item.classList.contains('is-open')));
  let rTimer;
  window.addEventListener('resize', () => {
    clearTimeout(rTimer);
    rTimer = setTimeout(() => {
      $$('.faq-item.is-open').forEach((item) => {
        const panel = $('.faq-a', item);
        panel.style.maxHeight = 'none';
        const h = panel.scrollHeight;
        panel.style.maxHeight = `${h}px`;
      });
    }, 120);
  });

  /* ---------- اسلایدر نظر مشتریان ---------- */
  const rail = $('#tRail');
  if (rail) {
    const cards = $$('.tcard', rail);
    const prev = $('#tPrev');
    const next = $('#tNext');
    const dots = $('#tDots');
    const perView = () => (window.innerWidth <= 760 ? 1 : window.innerWidth <= 1020 ? 2 : 3);
    const pages = () => Math.max(1, Math.ceil(cards.length / perView()));
    let page = 0;
    const step = () => (cards.length > 1 ? Math.abs(cards[1].offsetLeft - cards[0].offsetLeft) : cards[0].offsetWidth);
    function buildDots() {
      dots.textContent = '';
      for (let i = 0; i < pages(); i += 1) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `اسلاید ${fa(i + 1)}`);
        b.addEventListener('click', () => go(i));
        dots.appendChild(b);
      }
      page = Math.min(page, pages() - 1);
      syncDots();
    }
    function syncDots() {
      Array.from(dots.children).forEach((d, i) => d.classList.toggle('is-active', i === page));
    }
    function go(p, smooth = true) {
      page = ((p % pages()) + pages()) % pages();
      const dir = -1; // RTL: مقدار منفی به سمت چپ
      rail.scrollTo({ left: dir * page * perView() * step(), behavior: smooth ? 'smooth' : 'auto' });
      syncDots();
    }
    prev.addEventListener('click', () => go(page - 1));
    next.addEventListener('click', () => go(page + 1));
    let sTimer;
    rail.addEventListener('scroll', () => {
      clearTimeout(sTimer);
      sTimer = setTimeout(() => {
        const unit = perView() * step();
        if (unit > 0) { page = Math.min(pages() - 1, Math.round(Math.abs(rail.scrollLeft) / unit)); syncDots(); }
      }, 90);
    }, { passive: true });
    buildDots();
    window.addEventListener('resize', () => { buildDots(); go(page, false); });
  }

  /* ---------- پنجره مقاله ---------- */
  const modal = $('#articleModal');
  if (modal) {
    const img = $('#amImg');
    const title = $('#amTitle');
    const meta = $('#amMeta');
    const body = $('#amBody');
    const articles = (BF.DATA && BF.DATA.articles) || [];
    let opener = null;
    const open = (key, trigger) => {
      const a = articles.find((x) => x.key === key);
      if (!a) return;
      opener = trigger || null;
      img.src = BF.asset(a.img);
      img.alt = a.alt || '';
      meta.innerHTML = `<span>${a.tag}</span><span aria-hidden="true">•</span><span>${a.read}</span><span aria-hidden="true">•</span><time datetime="${a.iso}">${a.date}</time>`;
      title.textContent = a.title;
      body.innerHTML = `<p>${a.excerpt}</p>${a.body.join('')}`;
      BF.openLayer(modal, '.modal-close');
    };
    const close = () => BF.closeLayer(modal, true);
    $$('.js-article').forEach((b) => b.addEventListener('click', () => open(b.dataset.article, b)));
    $$('[data-close-article]', modal).forEach((b) => b.addEventListener('click', close));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });
  }

  /* ---------- فرم تماس ---------- */
  const form = $('#contactForm');
  if (form) {
    const msg = $('#cfMsg');
    const f = {
      name: $('#cfName'), phone: $('#cfPhone'), subject: $('#cfSubject'),
      product: $('#cfProduct'), message: $('#cfMessage'),
    };
    const err = {
      name: $('#cfNameErr'), phone: $('#cfPhoneErr'), subject: $('#cfSubjectErr'), message: $('#cfMessageErr'),
    };
    const clearErr = (k) => {
      f[k].removeAttribute('aria-invalid');
      if (err[k]) err[k].textContent = '';
    };
    Object.keys(f).forEach((k) => {
      f[k].addEventListener('input', () => clearErr(k));
      f[k].addEventListener('change', () => clearErr(k));
    });
    const normPhone = (raw) => toEn(raw).replace(/[\s\-()]/g, '').replace(/^(\+98|0098|98)/, '0');
    function validate() {
      const data = {
        name: f.name.value.trim(),
        phone: normPhone(f.phone.value),
        subject: f.subject.value,
        product: f.product.value.trim(),
        message: f.message.value.trim(),
      };
      const errors = {
        name: data.name.length < 3 ? 'نام و نام خانوادگی را کامل بنویسید.' : '',
        phone: /^09\d{9}$/.test(data.phone) ? '' : 'شماره تماس معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹',
        subject: data.subject ? '' : 'موضوع درخواست را انتخاب کنید.',
        message: data.message.length < 10 ? 'پیام را کمی کامل‌تر بنویسید (حداقل ۱۰ حرف).' : '',
      };
      let firstBad = null;
      Object.keys(errors).forEach((k) => {
        if (err[k]) err[k].textContent = errors[k];
        if (errors[k]) { f[k].setAttribute('aria-invalid', 'true'); if (!firstBad) firstBad = f[k]; }
        else f[k].removeAttribute('aria-invalid');
      });
      return { firstBad, data };
    }
    const buildText = (d) => {
      let t = `سلام بافتینه،\nنام: ${d.name}\nشماره تماس: ${d.phone}\nموضوع: ${d.subject}`;
      if (d.product) t += `\nمحصول/مدل: ${d.product}`;
      t += `\nپیام: ${d.message}`;
      return t;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const { firstBad, data } = validate();
      if (firstBad) {
        msg.className = 'form-msg is-error';
        msg.textContent = 'لطفاً فیلدهای مشخص‌شده را کامل و درست پر کنید.';
        firstBad.focus();
        return;
      }
      const saved = BF.read('bafteene_messages_v1', []);
      const list = Array.isArray(saved) ? saved : [];
      list.push({ ...data, at: new Date().toISOString() });
      BF.write('bafteene_messages_v1', list.slice(-30));
      form.reset();
      msg.className = 'form-msg is-ok';
      msg.innerHTML = `درخواست شما ثبت شد، ${data.name} عزیز. در ساعات کاری با شماره ${faDigits(data.phone)} تماس می‌گیریم. اگر عجله دارید، <a href="${BF.wa(buildText(data))}" target="_blank" rel="noopener" style="font-weight:700;text-decoration:underline">همین پیام را در واتساپ بفرستید</a>.`;
      BF.toast('درخواست شما ثبت شد.');
    });
    const waBtn = $('#cfWhatsapp');
    if (waBtn) waBtn.addEventListener('click', () => {
      const { firstBad, data } = validate();
      if (firstBad) {
        msg.className = 'form-msg is-error';
        msg.textContent = 'برای ارسال در واتساپ، ابتدا فیلدهای مشخص‌شده را کامل کنید.';
        firstBad.focus();
        return;
      }
      msg.className = 'form-msg';
      msg.textContent = '';
      window.open(BF.wa(buildText(data)), '_blank', 'noopener');
    });
  }
})();
