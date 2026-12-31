/* بافتینه – ست‌ساز: انتخاب قطعه‌ها و سنجش هماهنگی رنگ و جنس */
(function () {
  'use strict';
  const BF = window.BF;
  if (!BF) return;
  const { $, $$, fa, money, asset } = BF;
  const board = $('#setBoard');
  if (!board) return;

  /* ---------- ابزار رنگ ---------- */
  function hexToHsl(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let s = 0;
    let hue = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) hue = ((b - r) / d + 2) * 60;
      else hue = ((r - g) / d + 4) * 60;
    }
    return { h: hue, s, l };
  }
  const isNeutral = (c) => c.s < 0.16 || c.l > 0.88 || c.l < 0.16;

  function pairColorScore(a, b) {
    if (isNeutral(a) || isNeutral(b)) return 92;
    let d = Math.abs(a.h - b.h);
    if (d > 180) d = 360 - d;
    if (d <= 25) return 96;      // هم‌رنگ و هم‌خانواده
    if (d <= 60) return 90;      // همسایه گرم
    if (d >= 150) return 84;     // مکمل آرام
    if (d >= 110) return 72;     // تضاد متعادل
    return 56;                   // تضاد تند
  }

  function colorAdvice(score, count) {
    if (count < 2) return 'برای دیدن هماهنگی رنگ، حداقل دو قطعه انتخاب کنید.';
    if (score >= 90) return 'رنگ‌ها هم‌خانواده یا خنثی‌اند؛ ست آرام، گرم و چشم‌نواز می‌شود.';
    if (score >= 80) return 'ترکیب رنگ متعادل و مکمل است؛ کنار هم خوب می‌نشیند.';
    if (score >= 68) return 'رنگ‌ها کمی متضادند؛ اگر یک قطعه خنثی (کرم یا طوسی) هم اضافه کنید، ست یکدست‌تر می‌شود.';
    return 'رنگ‌ها کنار هم پرسروصدا می‌شوند؛ یک قطعه خنثی مثل شال یا جوراب طوسی/کرم به ست اضافه کنید.';
  }

  function materialScore(products) {
    if (products.length < 2) return { score: null, text: 'برای مقایسه جنس، حداقل دو قطعه انتخاب کنید.' };
    const mats = [...new Set(products.map((p) => (p.materials || [])[0] || ''))].filter(Boolean);
    const flex = mats.includes('نخ دلخواه');
    const known = mats.filter((m) => m !== 'نخ دلخواه');
    if (known.length <= 1) {
      return { score: 96, text: flex ? 'نخ دلخواه را می‌توان با جنس بقیه قطعه‌ها هماهنگ انتخاب کرد؛ ست یکدست می‌شود.' : `همه قطعه‌ها از ${known[0] || 'یک جنس'} هستند؛ بافت و ضخامت ست هماهنگ است.` };
    }
    if (known.every((m) => m === 'پشم مرینو' || m === 'نخ پنبه')) {
      return { score: 90, text: 'همه قطعه‌ها از نخ طبیعی (پشم مرینو و پنبه) هستند؛ برای استفاده روزمره و پوست حساس عالی‌اند.' };
    }
    return { score: 82, text: 'ترکیب نخ طبیعی و پشم–آکریلیک است؛ ست تنوع خوبی دارد. اگر حساسیت پوستی دارید، مرینو را کنار پوست و آکریلیک را برای قطعه‌های رویی انتخاب کنید.' };
  }

  /* ---------- وضعیت ---------- */
  const slotInputs = $$('input[data-set-slot]');
  const state = { items: [] };

  const collect = () => {
    state.items = slotInputs.filter((i) => i.checked).map((i) => BF.productById(i.value)).filter(Boolean);
  };

  function setSelection(ids) {
    slotInputs.forEach((i) => { i.checked = ids.includes(i.value); });
    collect();
    render();
  }

  /* ---------- نمایش ---------- */
  const els = {
    palette: $('#setPalette'),
    picks: $('#setPicks'),
    meters: $('#setMeters'),
    advice: $('#setAdvice'),
    total: $('#setTotal'),
    add: $('#setAdd'),
    wa: $('#setWa'),
    clear: $('#setClear'),
    empty: $('#setEmptyBox'),
  };

  function render() {
    const items = state.items;
    const count = items.length;

    /* پالت */
    if (!count) {
      els.palette.innerHTML = '<span class="palette-empty">با انتخاب قطعه‌ها، پالت رنگ ست اینجا ساخته می‌شود</span>';
    } else {
      els.palette.innerHTML = items.map((p) => `<span style="background:${BF.colorHex((p.colors || [])[0])}" title="${(p.colors || [])[0] || ''}"></span>`).join('');
    }

    /* اقلام */
    els.empty.hidden = count > 0;
    els.picks.innerHTML = items.map((p) => {
      const c = (p.colors || [])[0] || '';
      return `<div class="set-pick-row">
        <img src="${asset(p.img)}" alt="" width="36" height="36" loading="lazy">
        <span>${p.name}</span>
        ${c ? `<span class="dot" style="background:${BF.colorHex(c)}" title="${c}"></span>` : ''}
        <b>${p.fromPrice ? 'از ' : ''}${money(p.price)} تومان</b>
      </div>`;
    }).join('');

    /* هماهنگی رنگ */
    let colorScore = null;
    if (count >= 2) {
      const cols = items.map((p) => hexToHsl(BF.colorHex((p.colors || [])[0])));
      let sum = 0;
      let n = 0;
      for (let i = 0; i < cols.length; i += 1) {
        for (let j = i + 1; j < cols.length; j += 1) { sum += pairColorScore(cols[i], cols[j]); n += 1; }
      }
      colorScore = Math.round(sum / n);
    }
    const mat = materialScore(items);
    const cover = count === 0 ? 0 : [0, 35, 65, 85, 95, 100][Math.min(count, 5)];
    const coverText = count === 0 ? 'هنوز قطعه‌ای انتخاب نشده است.' : count <= 1 ? 'یک قطعه انتخاب شده؛ برای یک ست کامل، قطعه‌های بیشتری اضافه کنید.' : count <= 2 ? 'ست کوچک و سبک است.' : count === 3 ? 'ست متعادلی است.' : 'ست کاملی برای یک روز سرد آماده است.';

    const meters = [
      { label: 'هماهنگی رنگ', value: colorScore, note: colorScore == null ? '—' : `${fa(colorScore)}٪` },
      { label: 'هماهنگی جنس و نخ', value: mat.score, note: mat.score == null ? '—' : `${fa(mat.score)}٪` },
      { label: 'کامل بودن ست', value: cover, note: `${fa(cover)}٪` },
    ];
    els.meters.innerHTML = meters.map((m) => `
      <div class="meter">
        <div class="meter-head"><span>${m.label}</span><b>${m.note}</b></div>
        <div class="meter-bar"><span style="width:${m.value == null ? 0 : m.value}%"></span></div>
      </div>`).join('');

    const advice = [];
    if (count === 0) advice.push('از هر گروه یک قطعه انتخاب کنید تا هماهنگی رنگ و جنس را ببینید.');
    else {
      advice.push(colorAdvice(colorScore, count));
      advice.push(mat.text);
      advice.push(coverText);
      if (count >= 2) {
        const total = items.reduce((s, p) => s + p.price, 0);
        if (total >= (Number(BF.CFG.freeShipping) || 1500000) && !items.every((p) => p.fromPrice)) advice.push('جمع این ست از سقف ارسال رایگان بیشتر است؛ ارسال ست رایگان می‌شود.');
      }
    }
    els.advice.innerHTML = advice.map((t) => `<li><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg><span>${t}</span></li>`).join('');

    const total = items.reduce((s, p) => s + p.price, 0);
    els.total.textContent = `${money(total)} تومان`;
    const active = count > 0;
    els.add.disabled = !active;
    els.clear.disabled = !active;
    els.wa.classList.toggle('is-disabled', !active);
    if (active) {
      const names = items.map((p) => `• ${p.name}${(p.colors || [])[0] ? ` (رنگ ${(p.colors || [])[0]})` : ''} — ${money(p.price)} تومان`).join('\n');
      const text = `سلام بافتینه، این ست را از ست‌ساز سایت انتخاب کردم:\n${names}\n\nجمع ست: ${money(total)} تومان\nهماهنگی رنگ: ${colorScore == null ? '—' : `${fa(colorScore)}٪`}\nلطفاً درباره موجودی، رنگ و ارسال راهنمایی‌ام کنید.`;
      els.wa.href = BF.wa(text);
      els.wa.classList.remove('is-disabled');
    } else {
      els.wa.href = BF.wa('سلام بافتینه، برای انتخاب ست و هماهنگی رنگ راهنمایی می‌خواهم.');
    }
  }

  slotInputs.forEach((i) => i.addEventListener('change', () => {
    /* اگر از یک گروه چیزی انتخاب شد، فقط همان عضو گروه بماند (رادیویی) */
    if (i.checked) {
      slotInputs.filter((x) => x !== i && x.dataset.setSlot === i.dataset.setSlot).forEach((x) => { x.checked = false; });
    }
    collect();
    render();
  }));

  $$('.preset-btn[data-items]').forEach((b) => b.addEventListener('click', () => {
    setSelection((b.dataset.items || '').split(',').filter(Boolean));
    BF.toast(`«${b.textContent.trim()}» انتخاب شد.`);
  }));

  els.clear.addEventListener('click', () => { setSelection([]); BF.toast('ست پاک شد.'); });

  els.add.addEventListener('click', () => {
    if (!state.items.length) return;
    state.items.forEach((p) => BF.cart.add(p.id));
    BF.toast(`${fa(state.items.length)} قطعه از ست به سبد خرید اضافه شد.`);
  });

  collect();
  render();
})();
