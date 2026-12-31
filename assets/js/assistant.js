/* بافتینه – دستیار خرید محلی: پیشنهاد بر اساس کاربرد، بودجه و سلیقه رنگ */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, money, asset, productUrl } = BF;
  const form = $('#aiForm');
  if (!form) return;

  const data = BF.DATA;
  const usageOpts = data.usageOptions || [];
  const moodOpts = data.moodOptions || [];
  const budgetOpts = data.budgetOptions || [];

  const els = {
    go: $('#aiGo'),
    reset: $('#aiReset'),
    results: $('#aiResults'),
    cards: $('#aiCards'),
    summary: $('#aiSummary'),
    addAll: $('#aiAddAll'),
    wa: $('#aiWa'),
    again: $('#aiAgain'),
    fallback: $('#aiFallback'),
  };
  let lastPicks = [];

  const val = (name) => {
    const el = $(`input[name="${name}"]:checked`, form);
    return el ? el.value : '';
  };

  function usageLabel(id) { const u = usageOpts.find((x) => x.id === id); return u ? u.label : ''; }
  function budgetLabel(id) { const b = budgetOpts.find((x) => x.id === id); return b ? b.label : ''; }
  function moodLabel(id) { const m = moodOpts.find((x) => x.id === id); return m ? m.label : ''; }

  function scoreProducts(usage, budgetId, moodId) {
    const budget = (budgetOpts.find((b) => b.id === budgetId) || budgetOpts[budgetOpts.length - 1] || { max: 99000000 }).max;
    const mood = moodOpts.find((m) => m.id === moodId) || { colors: [] };
    const out = [];
    data.products.forEach((p) => {
      let score = 0;
      const reasons = [];
      const hasUsage = (p.usage || []).includes(usage);
      if (usage === 'custom') {
        if (p.id === 'p-custom') { score += 70; reasons.push('دقیقاً برای سفارش اختصاصی با مدل، رنگ و سایز دلخواه'); }
        else { score += 10; }
      } else if (hasUsage) {
        score += 46;
        reasons.push(reasonForUsage(usage));
      } else {
        score += 6;
      }

      if (p.fromPrice) {
        if (p.price <= budget) { score += 22; reasons.push('قیمت پایه آن در بودجه شماست'); }
        else if (p.price <= budget * 1.3) { score += 10; reasons.push('قیمت پایه آن کمی بالاتر از بودجه است و با مدل ساده‌تر به بودجه می‌رسد'); }
      } else if (p.price <= budget) {
        score += 30;
        reasons.push(`قیمت ${money(p.price)} تومان؛ در بودجه شما`);
      } else if (p.price <= budget * 1.25) {
        score += 10;
        reasons.push('کمی بالاتر از بودجه، اما ارزش خرید دارد');
      } else {
        return; // خارج از بودجه
      }

      if (moodId && moodId !== 'any') {
        const hit = (p.colors || []).some((c) => (mood.colors || []).includes(c));
        if (hit) { score += 24; reasons.push(`رنگ‌بندی متناسب با سلیقه «${moodLabel(moodId)}»`); }
        else if ((p.colors || []).includes('دلخواه')) { score += 12; reasons.push('رنگ آن را می‌توانید در طیف دلخواه خود انتخاب کنید'); }
        else score += 2;
      } else {
        score += 8;
      }

      score += p.rating * 2 + Math.min(10, p.sold / 25);
      if (p.old > p.price) { score += 3; reasons.push('همین حالا تخفیف دارد'); }
      out.push({ p, score, reasons });
    });
    out.sort((a, b) => b.score - a.score || b.p.sold - a.p.sold);
    return out.slice(0, 3);
  }

  function reasonForUsage(usage) {
    switch (usage) {
      case 'gift': return 'برای هدیه دادن انتخاب محبوبی است';
      case 'daily': return 'برای استفاده روزمره و طولانی مناسب است';
      case 'cold': return 'در سرما و سفر گرم نگه می‌دارد';
      case 'style': return 'برای استایل و مهمانی خوش‌ایستا است';
      case 'home': return 'برای راحتی خانه و شب‌های سرد عالی است';
      default: return 'با انتخاب شما هم‌خوان است';
    }
  }

  function renderCards(list, note) {
    els.cards.innerHTML = list.map(({ p, reasons }) => `
      <article class="ai-card">
        <img src="${asset(p.img)}" alt="${p.imgAlt || p.name}" width="110" height="110" loading="lazy">
        <div class="ai-card-body">
          <span class="ai-card-tag"><svg class="icon icon--xs" aria-hidden="true"><use href="#i-sparkle"></use></svg>${reasons[0] ? 'پیشنهاد دستیار' : 'پیشنهاد'}</span>
          <h3><a href="${productUrl(p)}">${p.name}</a></h3>
          <p>${reasons.slice(0, 3).join(' · ')}.</p>
          ${BF.priceHtml(p)}
        </div>
        <div class="ai-card-buy">
          <button type="button" class="btn btn--dark btn--sm" data-add="${p.id}"><svg class="icon icon--sm" aria-hidden="true"><use href="#i-cart"></use></svg>افزودن به سبد</button>
          <a class="btn btn--outline btn--sm" href="${productUrl(p)}">مشاهده محصول</a>
        </div>
      </article>`).join('');
    els.summary.textContent = note;
    els.results.hidden = false;
    lastPicks = list.map((x) => x.p.id);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const usage = val('aiUsage');
    const budget = val('aiBudget');
    const mood = val('aiMood') || 'any';
    if (!usage || !budget) {
      BF.toast('لطفاً کاربرد و بودجه را انتخاب کنید.');
      const missing = form.querySelector(`input[name="${usage ? 'aiBudget' : 'aiUsage'}"]`);
      if (missing) missing.focus();
      return;
    }
    let picks = scoreProducts(usage, budget, mood);
    let note = `بر اساس «${usageLabel(usage)}»، بودجه «${budgetLabel(budget)}» و سلیقه «${moodLabel(mood)}»`;
    if (!picks.length) {
      // نزدیک‌ترین گزینه‌ها وقتی بودجه کم است
      const max = (budgetOpts.find((b) => b.id === budget) || { max: 0 }).max;
      picks = data.products
        .slice()
        .sort((a, b) => Math.abs(a.price - max) - Math.abs(b.price - max))
        .slice(0, 2)
        .map((p) => ({ p, reasons: ['نزدیک‌ترین گزینه به بودجه شما', 'می‌توانید با سفارش اختصاصی مدل ساده‌تر و کم‌هزینه‌تری بخواهید'] }));
      note = `برای بودجه «${budgetLabel(budget)}» گزینه دقیقی در محدوده انتخاب شما نبود؛ نزدیک‌ترین پیشنهادها را ببینید یا سفارش اختصاصی ثبت کنید.`;
    }
    renderCards(picks, note);
    els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.addAll.addEventListener('click', () => {
    if (!lastPicks.length) return;
    lastPicks.forEach((id) => BF.cart.add(id));
    BF.toast(`${fa(lastPicks.length)} محصول پیشنهادی به سبد خرید اضافه شد.`);
  });

  els.again.addEventListener('click', () => {
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = form.querySelector('input[name="aiUsage"]');
    if (first) window.setTimeout(() => first.focus({ preventScroll: true }), 450);
  });

  els.reset.addEventListener('click', () => {
    form.reset();
    const d = (name, v) => { const el = form.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
    d('aiUsage', 'daily'); d('aiBudget', 'b3'); d('aiMood', 'any');
    els.results.hidden = true;
    lastPicks = [];
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    BF.toast('پاسخ‌ها پاک شد.');
  });

  // به‌روزرسانی لینک واتساپ با پاسخ‌های فعلی
  const syncWa = () => {
    if (!els.wa) return;
    const usage = val('aiUsage');
    const budget = val('aiBudget');
    const mood = val('aiMood') || 'any';
    const text = `سلام بافتینه، از دستیار خرید سایت استفاده کردم.\nکاربرد: ${usageLabel(usage) || '—'}\nبودجه: ${budgetLabel(budget) || '—'}\nسلیقه رنگ: ${moodLabel(mood)}\nلطفاً برای انتخاب محصول راهنمایی‌ام کنید.`;
    els.wa.href = BF.wa(text);
  };
  $$('input[name="aiUsage"], input[name="aiBudget"], input[name="aiMood"]', form).forEach((r) => r.addEventListener('change', syncWa));
  syncWa();
})();
