/* Garage 1 — interactions. Vanilla JS, no dependencies. */
(() => {
  'use strict';
  const doc = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RU = doc.lang === 'ru';
  const tr = (uk, ru) => (RU ? ru : uk);
  const track = (name, params = {}) => {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
      (window.dataLayer = window.dataLayer || []).push({ event: name, ...params });
    } catch {}
  };

  /* ---------- Header: scrolled / hide on scroll down ---------- */
  const header = $('.header');
  const progress = $('.progress');
  const mbar = $('.mbar');
  const supportsScrollTimeline = CSS.supports('animation-timeline: scroll()');
  let lastY = scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 12);
      const menuOpen = doc.classList.contains('menu-open');
      if (!menuOpen && y > 420 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 420) header.classList.remove('is-hidden');
    }
    if (progress && !supportsScrollTimeline) {
      const max = doc.scrollHeight - innerHeight;
      progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    }
    if (mbar) mbar.classList.toggle('is-visible', y > 480 && !mbar.dataset.hide);
    lastY = y;
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const mnav = $('#mnav');
  const burger = $('.burger');
  const setMenu = (open) => {
    if (!mnav) return;
    mnav.classList.toggle('is-open', open);
    mnav.setAttribute('aria-hidden', String(!open));
    mnav.inert = !open;
    burger?.setAttribute('aria-expanded', String(open));
    doc.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('.mnav__close', mnav)?.focus();
    else burger?.focus({ preventScroll: true });
  };
  if (mnav) mnav.inert = true;
  burger?.addEventListener('click', () => setMenu(true));
  $('.mnav__close')?.addEventListener('click', () => setMenu(false));
  mnav?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && doc.classList.contains('menu-open')) setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('[data-reveal], .process, [data-count]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add('is-in');
        if (en.target.hasAttribute('data-count')) countUp(en.target);
        io.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach((el) => {
      if (el.hasAttribute('data-count') && el.getBoundingClientRect().top > innerHeight) el.textContent = '0';
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => { el.classList.add('is-in'); if (el.hasAttribute('data-count')) countUp(el, true); });
  }

  /* ---------- Counters ---------- */
  function countUp(el, instant = false) {
    const target = Number(el.dataset.count) || 0;
    const fmt = (n) => String(Math.round(n));
    if (instant || reduceMotion) { el.textContent = fmt(target); return; }
    const dur = 1800;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(2, -10 * k);
      el.textContent = fmt(target * (k === 1 ? 1 : eased));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Card spotlight + magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest?.('.card');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
    }, { passive: true });

    $$('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- Hero scanner ---------- */
  const scanner = $('.scanner');
  if (scanner) {
    $$('.draw', scanner).forEach((p) => {
      try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); } catch {}
    });
    const frame = $('.scanner__frame', scanner);
    const hero = $('.hero');
    if (finePointer && !reduceMotion && hero && frame) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        frame.style.setProperty('--ry', `${(px * 8).toFixed(2)}deg`);
        frame.style.setProperty('--rx', `${(-py * 6).toFixed(2)}deg`);
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { frame.style.setProperty('--ry', '0deg'); frame.style.setProperty('--rx', '0deg'); });
    }

    const spots = $$('.hotspot', scanner);
    const nameEl = $('[data-readout-name]', scanner);
    const stateEl = $('[data-readout-state]', scanner);
    const countEl = $('[data-readout-count]', scanner);
    const bar = $('.readout__bar i', scanner);
    let idx = -1;
    let timer = null;
    let paused = false;
    const activate = (i, manual = false) => {
      idx = (i + spots.length) % spots.length;
      spots.forEach((s, k) => s.classList.toggle('is-active', k === idx));
      const label = spots[idx].dataset.label || '';
      if (nameEl) nameEl.textContent = label;
      if (stateEl) { stateEl.textContent = tr('перевірка…', 'проверка…'); stateEl.style.color = ''; }
      if (bar) bar.style.setProperty('--w', `${((idx + 1) / spots.length) * 100}%`);
      if (countEl) countEl.textContent = `${idx + 1} / ${spots.length}`;
      clearTimeout(activate.t);
      activate.t = setTimeout(() => {
        if (stateEl) { stateEl.textContent = manual ? tr('детальніше →', 'подробнее →') : 'OK ✓'; stateEl.style.color = manual ? 'var(--brand)' : 'var(--ok)'; }
      }, manual ? 250 : 1100);
    };
    const loop = () => {
      clearInterval(timer);
      if (reduceMotion) return;
      timer = setInterval(() => { if (!paused && !document.hidden) activate(idx + 1); }, 2600);
    };
    spots.forEach((s, i) => {
      s.addEventListener('pointerenter', () => { paused = true; activate(i, true); });
      s.addEventListener('focus', () => { paused = true; activate(i, true); });
      s.addEventListener('pointerleave', () => { paused = false; });
      s.addEventListener('blur', () => { paused = false; });
    });
    if (spots.length) {
      setTimeout(() => { activate(0); loop(); }, reduceMotion ? 0 : 1600);
    }
  }

  /* ---------- Open / closed status (Kyiv time) ---------- */
  const hours = (() => { try { return JSON.parse(document.body.dataset.hours || '[]'); } catch { return []; } })();
  const dayAcc = RU
    ? ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу']
    : ['у неділю', 'в понеділок', 'у вівторок', 'в середу', 'в четвер', "в п'ятницю", 'в суботу'];
  const kyivNow = () => {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: Number(get('hour')) * 60 + Number(get('minute')) };
  };
  const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const ruleFor = (d) => hours.find((h) => h.days.includes(d));
  function computeStatus() {
    if (!hours.length) return null;
    const { day, min } = kyivNow();
    const today = ruleFor(day);
    if (today?.open && min >= toMin(today.open) && min < toMin(today.close)) {
      return { open: true, text: `${tr('Відчинено', 'Открыто')} · до ${today.close}`, day };
    }
    for (let k = 0; k < 8; k++) {
      const d = (day + k) % 7;
      const r = ruleFor(d);
      if (!r?.open) continue;
      if (k === 0 && min >= toMin(r.open)) continue;
      const when = k === 0 ? tr('сьогодні', 'сегодня') : k === 1 ? 'завтра' : dayAcc[d];
      return { open: false, text: tr(`Зачинено · відчинимося ${when} о ${r.open}`, `Закрыто · откроемся ${when} в ${r.open}`), day };
    }
    return { open: false, text: tr('Зачинено', 'Закрыто'), day };
  }
  const st = computeStatus();
  if (st) {
    $$('[data-status]').forEach((el) => {
      el.dataset.open = String(st.open);
      const t = $('[data-status-text]', el);
      if (t) t.textContent = st.text;
    });
    $$('[data-hours-day]').forEach((row) => {
      const days = row.dataset.hoursDay.split(',').map(Number);
      row.classList.toggle('is-today', days.includes(st.day));
    });
  }

  /* ---------- Phone mask ---------- */
  const fmtPhone = (v) => {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('380')) d = d.slice(2);
    else if (d.startsWith('38') && d.length > 10) d = d.slice(2);
    else if (d.startsWith('80') && d.length === 11) d = d.slice(1);
    if (d && d[0] !== '0') d = '0' + d;
    d = d.slice(0, 10);
    if (!d) return '';
    let out = '+38 (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  };
  const phoneDigits = (v) => { let d = v.replace(/\D/g, ''); if (d.startsWith('38')) d = d.slice(2); return d; };
  $$('input[type="tel"]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      if (e.inputType && e.inputType.startsWith('delete')) return;
      inp.value = fmtPhone(inp.value);
    });
    inp.addEventListener('blur', () => { inp.value = fmtPhone(inp.value); });
  });

  /* ---------- Lead form ---------- */
  $$('form[data-lead]').forEach((form) => {
    const card = form.closest('.form-card');
    const msg = $('.form__msg', form);
    const btn = $('button[type="submit"]', form);
    const setErr = (name, on) => {
      const el = form.elements[name];
      if (!el) return;
      el.closest('.field')?.classList.toggle('has-error', on);
      if (on) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    };
    form.addEventListener('input', (e) => { e.target.closest('.field')?.classList.remove('has-error'); e.target.removeAttribute('aria-invalid'); });
    let started = false;
    form.addEventListener('focusin', () => { if (!started) { started = true; track('form_start', { form: form.id || 'lead' }); } });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      let ok = true;
      const nameOk = (data.name || '').trim().length >= 2;
      setErr('name', !nameOk); ok = ok && nameOk;
      const pd = phoneDigits(data.phone || '');
      const phoneOk = /^0\d{9}$/.test(pd);
      setErr('phone', !phoneOk); ok = ok && phoneOk;
      if (!ok) {
        msg.textContent = tr('Перевірте, будь ласка, виділені поля.', 'Проверьте, пожалуйста, выделенные поля.');
        msg.classList.add('is-error');
        form.querySelector('.has-error input')?.focus();
        return;
      }
      msg.textContent = '';
      msg.classList.remove('is-error');
      btn.classList.add('is-loading');
      btn.disabled = true;
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...data, page: location.pathname }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) throw new Error(json.message || tr('Не вдалося надіслати заявку', 'Не удалось отправить заявку'));
        card?.classList.add('is-sent');
        card?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        track('generate_lead', { service: data.service || '' });
        form.reset();
      } catch (err) {
        const a = document.createElement('a');
        a.href = `tel:${form.dataset.phone}`;
        a.textContent = form.dataset.phoneDisplay;
        msg.replaceChildren(`${String(err.message).replace(/\.$/, '')}. ${tr('Зателефонуйте нам:', 'Позвоните нам:')} `, a);
        msg.classList.add('is-error');
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });
  });
  $$('[data-form-again]').forEach((b) => b.addEventListener('click', () => b.closest('.form-card')?.classList.remove('is-sent')));

  // Preselect service from ?posluha= or data-service links
  const pre = new URLSearchParams(location.search).get('posluha');
  if (pre) $$('select[name="service"]').forEach((s) => { const o = $$('option', s).find((o) => o.dataset.slug === pre); if (o) s.value = o.value; });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-service]');
    if (a) $$('select[name="service"]').forEach((s) => { const o = $$('option', s).find((o) => o.dataset.slug === a.dataset.service); if (o) s.value = o.value; });
    if (e.target.closest('a[href^="tel:"]')) track('click_call');
    if (e.target.closest('a[href^="viber:"], a[href*="t.me/"]')) track('click_messenger');
    if (e.target.closest('a[href*="google.com/maps/dir"]')) track('click_route');
    const lg = e.target.closest('[data-lang]');
    if (lg) {
      try { localStorage.setItem('g1-lang', lg.dataset.lang); } catch (_) { /* storage blocked */ }
      track('switch_lang', { lang: lg.dataset.lang });
    }
  });

  /* ---------- Hide mobile bar when booking form is on screen ---------- */
  const booking = $('#zapys');
  if (booking && mbar && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { mbar.dataset.hide = '1'; mbar.classList.remove('is-visible'); }
      else { delete mbar.dataset.hide; onScroll(); }
    }, { threshold: 0.15 }).observe(booking);
  }
})();
