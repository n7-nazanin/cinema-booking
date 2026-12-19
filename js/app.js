/* UI rendering and events. Prices come from pricing strategies, seats from BookingService. */
(function () {
  'use strict';
  const { pricing, booking: domain } = window.Cinema;
  const { BookingService, BookingError, HALLS, MAX_SEATS, seatsOf, toMinutes } = domain;

  let storage = null;
  try { storage = window.localStorage; } catch (e) { /* private mode */ }
  const service = new BookingService(storage);

  const view = document.getElementById('view');
  const ui = { date: service.dates()[0], selected: new Set(), showtimeId: null, tariff: null, film: null, intro: true, paused: false, step: 'seats', until: 0, draft: {}, fail: false };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => n.toLocaleString('fa-IR', { useGrouping: false });
  const money = (n) => `${n.toLocaleString('fa-IR')} تومان`;
  const clock = (t) => t.replace(/\d/g, (d) => num(Number(d)));
  const dateText = (iso, opts = { weekday: 'long', day: 'numeric', month: 'long' }) =>
    new Intl.DateTimeFormat('fa-IR', opts).format(new Date(iso + 'T12:00'));
  const seatName = (id) => { const [, r, c] = id.match(/r(\d+)s(\d+)/); return `ردیف ${num(+r)}، صندلی ${num(+c)}`; };

  let toastTimer;
  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3800);
  }
  function attempt(fn) {
    try { fn(); return true; } catch (e) {
      if (!(e instanceof BookingError)) throw e;
      toast(e.message);
      return false;
    }
  }

  const poster = (film) => `<div class="poster" style="--film:${esc(film.color)}" aria-hidden="true"><span>${esc(film.mark)}</span></div>`;

  /* ---------- Home: hero stage + showtime picker ---------- */
  function dayTabs() {
    return `<div class="days" role="group" aria-label="روز نمایش">${service.dates().map((d) => `
      <button class="day" data-date="${d}" aria-pressed="${d === ui.date}">
        <b>${d === service.today() ? 'امروز' : dateText(d, { weekday: 'long' })}</b>
        <small>${dateText(d, { day: 'numeric', month: 'long' })}</small>
      </button>`).join('')}</div>`;
  }

  const nextShow = (filmId) => service.dates().flatMap((d) => service.showtimesOn(d)).find((s) => s.filmId === filmId && !service.isPast(s));

  function screenContent() {
    const film = service.film(ui.film);
    const show = nextShow(film.id);
    const day = show && (show.date === service.today() ? 'امروز' : dateText(show.date, { weekday: 'long' }));
    return `<h2>${esc(film.title)}</h2>
      <p>${esc(film.genre)}، ${num(film.minutes)} دقیقه</p>
      ${show ? `<p>${day} ساعت ${clock(show.time)}، ${HALLS[show.hallId].name}</p>
        <button class="cta" data-show="${show.id}">انتخاب صندلی</button>`
        : '<p>سانس بازی ندارد.</p>'}`;
  }

  const reel = '<svg class="reel" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/>' +
    [0, 60, 120, 180, 240, 300].map((d) => `<circle class="hole" cx="50" cy="22" r="12" transform="rotate(${d} 50 50)"/>`).join('') +
    '<circle class="hub" cx="50" cy="50" r="8"/></svg>';

  /* Fixed scatter, so re-rendering never reshuffles the dust. */
  const motes = Array.from({ length: 22 }, (_, i) =>
    `<i style="--x:${24 + ((i * 37) % 53)}%;--y:${18 + ((i * 53) % 62)}%;--s:${2 + (i % 3)}px;--t:${7 + (i % 5) * 1.7}s;--d:-${(i * 1.3).toFixed(1)}s"></i>`).join('');

  function renderHome() {
    const films = service.films();
    if (!service.film(ui.film)) ui.film = films[0].id;
    const shows = service.showtimesOn(ui.date);
    view.innerHTML = `
      <section class="hero ${ui.intro ? 'intro' : ''} ${ui.paused ? 'paused' : ''}">
        <h1><span>پیش از خاموشی چراغ‌ها</span> <small>صندلی‌تان را بردارید</small></h1>
        <div class="stage">
          ${reel}${reel}
          <div class="proscenium">
            <div class="beam" aria-hidden="true"></div>
            <div class="seatbacks far" aria-hidden="true"></div>
            <div class="screen-light">
              <div id="spot" aria-live="polite">${screenContent()}</div>
            </div>
            <div class="throw" aria-hidden="true"></div>
            <div class="dust" aria-hidden="true">${motes}</div>
            <div class="projector" aria-hidden="true"></div>
            <div class="seatbacks near" aria-hidden="true"></div>
            <div class="curtain start" aria-hidden="true"></div><div class="curtain end" aria-hidden="true"></div>
            <div class="valance" aria-hidden="true"></div>
          </div>
        </div>
        <div class="reelbar" role="group" aria-label="فیلم روی پرده">${films.map((f) =>
          `<button data-film="${f.id}" aria-pressed="${f.id === ui.film}">${esc(f.title)}</button>`).join('')}</div>
        <div class="hero-tools"><a href="#home" data-jump>همه‌ی سانس‌ها</a>
          <button data-action="motion" aria-pressed="${ui.paused}">${ui.paused ? 'ادامه‌ی حرکت' : 'توقف حرکت'}</button></div>
      </section>
      <section class="program" id="program" tabindex="-1">
        <h2>برنامه‌ی نمایش</h2>
        ${dayTabs()}
        <div id="films" class="films">${films.map((f) => {
          const own = shows.filter((s) => s.filmId === f.id && !service.isPast(s));
          return `<article>${poster(f)}<div>
            <h3>${esc(f.title)}</h3>
            <p class="meta">${esc(f.genre)}، ${num(f.minutes)} دقیقه</p>
            ${f.blurb ? `<p>${esc(f.blurb)}</p>` : ''}
            <div class="times">${own.map((s) => `<button class="chip" data-show="${s.id}">${clock(s.time)}${s.hallId === 'vip' ? ' <small>ویژه</small>' : ''}</button>`).join('') || '<span class="meta">در این روز سانس باز ندارد.</span>'}</div>
          </div></article>`;
        }).join('')}</div>
      </section>
      <footer class="brand-signature" aria-label="تماشاخانه‌ی مخمل">
        <div class="signature-mark" aria-hidden="true">
          ${Cinema.mark('rich', 44)}
        </div>
        <div class="signature-text">
          <p class="signature-latin">VELVET CINEMA</p>
          <p class="signature-fa">تماشاخانه‌ی <b>مخمل</b></p>
          <p class="signature-tag">هر شب، یک پرده‌ی تازه</p>
        </div>
      </footer>`;
    ui.intro = false;
  }

  /* ---------- Booking: seats -> payment -> ticket ---------- */
  const TARIFFS = [['regular', 'عادی', pricing.RegularPricing], ['student', 'دانشجویی', pricing.StudentPricing], ['tuesday', 'سه‌شنبه', pricing.TuesdayHalfPricing]];
  const contextFor = (showtime) => ({ showtime, audience: ui.tariff === 'student' ? 'student' : 'general' });

  function currentQuote(showtime) {
    const context = contextFor(showtime);
    let chosen = TARIFFS.find((t) => t[0] === ui.tariff);
    if (!chosen || !chosen[2].isEligible(context)) {
      chosen = TARIFFS[pricing.TuesdayHalfPricing.isEligible(context) ? 2 : 0];
      ui.tariff = chosen[0];
    }
    const seats = seatsOf(showtime.hallId).filter((s) => ui.selected.has(s.id));
    return pricing.quote(seats, contextFor(showtime), [chosen[2]]);
  }

  function renderBooking() {
    const showtime = service.showtime(ui.showtimeId);
    if (!showtime) { location.hash = '#home'; return; }
    const film = service.film(showtime.filmId);
    const hall = HALLS[showtime.hallId];
    const siblings = service.showtimesOn(showtime.date).filter((s) => s.filmId === film.id && !service.isPast(s));
    view.innerHTML = `
      <div class="booking">
        <section>
          <a class="back" href="#home">بازگشت به برنامه</a>
          <h1>${esc(film.title)}</h1>
          <p class="meta">${dateText(showtime.date)}، ${hall.name}</p>
          <div class="times" role="group" aria-label="سانس">${siblings.map((s) =>
            `<button class="chip" data-show="${s.id}" aria-pressed="${s.id === showtime.id}">${clock(s.time)}</button>`).join('')}</div>
          <div class="hall ${ui.step === 'pay' ? 'locked' : ''}">
            <div class="screen">پرده</div>
            <div id="seats" class="seats" style="--half:${hall.cols / 2}"></div>
            <ul class="legend">
              <li><i></i>خالی</li><li><i class="vip"></i>ویژه (۱٫۵ برابر)</li><li><i class="on"></i>انتخاب شما</li><li><i class="off"></i>گرفته‌شده</li>
            </ul>
          </div>
        </section>
        <aside id="panel" class="panel" aria-label="خلاصه‌ی خرید"></aside>
      </div>`;
    renderSeats();
    renderPanel();
  }

  function renderSeats() {
    const showtime = service.showtime(ui.showtimeId);
    const occupied = service.occupancy(showtime.id);
    const hall = HALLS[showtime.hallId];
    document.getElementById('seats').innerHTML = seatsOf(showtime.hallId).map((s) => {
      const taken = occupied[s.id];
      const afterAisle = s.col === hall.cols / 2 + 1 ? `style="grid-column-start:${s.col + 1}"` : '';
      return `<button class="seat ${s.type}" ${afterAisle} data-seat="${s.id}" ${taken || ui.step === 'pay' ? 'disabled' : ''}
        ${taken ? 'data-taken' : ''} aria-pressed="${ui.selected.has(s.id)}"
        aria-label="${seatName(s.id)}${s.type === 'vip' ? '، ویژه' : ''}${taken ? '، گرفته‌شده' : ''}">${num(s.col)}</button>`;
    }).join('');
  }

  function summaryHTML() {
    const q = currentQuote(service.showtime(ui.showtimeId));
    return `
      <ul class="picked">${ui.selected.size ? q.lines.map((l) => `<li><span>${seatName(l.seat.id)}</span><span>${money(l.price)}</span></li>`).join('')
        : '<li class="meta">از نقشه‌ی سالن صندلی انتخاب کنید.</li>'}</ul>
      <p class="total"><span>جمع</span><strong class="bump">${money(q.total)}</strong></p>`;
  }

  /* Updates only what changed, so the tariff thumb can glide and focus stays put. */
  function updateSummary() {
    document.getElementById('summary').innerHTML = summaryHTML();
    const next = document.querySelector('[data-action="to-pay"]');
    if (next) next.disabled = !ui.selected.size;
  }

  function renderPanel() {
    const panel = document.getElementById('panel');
    const showtime = service.showtime(ui.showtimeId);
    const summary = `<div id="summary">${summaryHTML()}</div>`;

    if (ui.step === 'seats') {
      const at = TARIFFS.findIndex((t) => t[0] === ui.tariff);
      panel.innerHTML = `
        <h2>صندلی‌های شما</h2>
        <fieldset class="tariff" style="--at:${at}"><legend>تعرفه</legend><i aria-hidden="true"></i>${TARIFFS.map(([id, name, strategy]) =>
          `<label><input type="radio" name="tariff" value="${id}" ${id === ui.tariff ? 'checked' : ''} ${strategy.isEligible({ showtime, audience: 'student' }) ? '' : 'disabled'}><span>${name}</span></label>`).join('')}</fieldset>
        <p class="meta">دانشجویی ۳۰٪ تخفیف دارد (کارت لازم است). نیم‌بها فقط سه‌شنبه‌هاست.</p>
        ${summary}
        <button class="primary" data-action="to-pay" ${ui.selected.size ? '' : 'disabled'}>ادامه و پرداخت</button>`;
      return;
    }
    panel.innerHTML = `
      <h2>پرداخت آزمایشی</h2>
      <p class="meta">صندلی‌ها <span id="countdown"></span> برای شما نگه داشته می‌شوند. هیچ پولی جابه‌جا نمی‌شود.</p>
      ${summary}
      <form id="pay" novalidate>
        <label>نام و نام خانوادگی<input name="name" autocomplete="name" value="${esc(ui.draft.name || '')}"></label>
        <label>شماره‌ی موبایل<input name="phone" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="09123456789" value="${esc(ui.draft.phone || '')}"></label>
        <label class="check"><input type="checkbox" name="fail" ${ui.fail ? 'checked' : ''}> پرداخت ناموفق را شبیه‌سازی کن</label>
        <button class="primary">پرداخت</button>
        <button type="button" class="ghost" data-action="to-seats">تغییر صندلی</button>
      </form>`;
    tick();
  }

  function tick() {
    const el = document.getElementById('countdown');
    if (!el) return;
    const left = Math.max(0, Math.ceil((ui.until - Date.now()) / 1000));
    el.textContent = `${num(Math.floor(left / 60))}:${left % 60 < 10 ? num(0) : ''}${num(left % 60)}`;
    if (!left) { leavePayment(); toast('مهلت پرداخت تمام شد. صندلی‌ها آزاد شدند.'); }
  }
  setInterval(tick, 1000);

  function leavePayment() {
    service.release();
    ui.step = 'seats';
    if (document.getElementById('seats')) { renderBooking(); }
  }

  function openShowtime(id) {
    service.release();
    Object.assign(ui, { showtimeId: id, step: 'seats' });
    ui.selected.clear();
    if (location.hash === '#book') {
      renderBooking();
      view.querySelector('.hall').classList.add('enter');
    } else location.hash = '#book';
  }

  function ticket(b) {
    return `<article class="ticket" style="--film:${esc(b.color)}">
      <div class="stub">
        <h3>${esc(b.filmTitle)}</h3>
        <p>${dateText(b.date)}، ساعت ${clock(b.time)}</p>
        <p>${b.hallName}</p>
        <p>${b.seatIds.map(seatName).join(' / ')}</p>
      </div>
      <div class="code">
        <small>کد بلیت</small><strong dir="ltr">${b.code}</strong>
        <span>${esc(b.name)}</span><span>${money(b.total)}</span>
      </div>
    </article>`;
  }

  function renderTickets(fresh) {
    const list = service.bookings();
    view.innerHTML = `<section class="narrow">
      <h1>${fresh ? 'بلیت شما صادر شد' : 'بلیت‌های من'}</h1>
      ${fresh ? '<p class="meta">کد بلیت را هنگام ورود نشان دهید.</p>' : ''}
      <div class="tickets ${fresh ? 'fresh' : ''}">${list.map(ticket).join('') || '<p class="empty">هنوز بلیتی نخریده‌اید. <a href="#home">برنامه‌ی نمایش را ببینید</a></p>'}</div>
    </section>`;
  }

  /* ---------- Admin ---------- */
  function renderAdmin() {
    const s = service.summary();
    const films = service.films();
    const shows = service.showtimesOn(ui.date);
    view.innerHTML = `<section class="narrow admin">
      <h1>مدیریت</h1>
      <p class="meta">نسخه‌ی نمایشی: ورود و رمز ندارد و داده‌ها فقط در همین مرورگر می‌مانند.</p>
      <dl class="stats"><div><dt>فروش</dt><dd>${money(s.revenue)}</dd></div><div><dt>بلیت</dt><dd>${num(s.tickets)}</dd></div><div><dt>سفارش</dt><dd>${num(s.orders)}</dd></div></dl>
      ${s.byFilm.length ? `<table><thead><tr><th>فیلم</th><th>بلیت</th><th>فروش</th></tr></thead><tbody>${s.byFilm.map(([t, r]) =>
        `<tr><td>${esc(t)}</td><td>${num(r.tickets)}</td><td>${money(r.revenue)}</td></tr>`).join('')}</tbody></table>` : '<p class="meta">هنوز فروشی ثبت نشده است.</p>'}

      <h2>افزودن فیلم</h2>
      <form id="add-film" novalidate>
        <label>نام فیلم<input name="title" maxlength="50"></label>
        <label>ژانر<input name="genre" maxlength="30"></label>
        <label>مدت (دقیقه)<input name="minutes" type="number" min="30" max="240" value="100"></label>
        <label>رنگ پوستر<input name="color" type="color" value="#7a1a2c"></label>
        <button class="primary">افزودن فیلم</button>
      </form>

      <h2>افزودن سانس</h2>
      <form id="add-show" novalidate>
        <label>فیلم<select name="filmId">${films.map((f) => `<option value="${f.id}">${esc(f.title)}</option>`).join('')}</select></label>
        <label>سالن<select name="hallId">${Object.entries(HALLS).map(([id, h]) => `<option value="${id}">${h.name}</option>`).join('')}</select></label>
        <label>تاریخ (میلادی)<input name="date" type="date" value="${ui.date}" min="${service.today()}"></label>
        <label>ساعت<input name="time" type="time" value="23:00"></label>
        <label>قیمت پایه (تومان)<input name="basePrice" type="number" step="5000" value="120000"></label>
        <button class="primary">افزودن سانس</button>
      </form>

      <h2>سانس‌ها</h2>
      ${dayTabs()}
      <ul class="showlist">${shows.map((x) => `<li><span><b>${clock(x.time)}</b> ${esc(service.film(x.filmId).title)}، ${HALLS[x.hallId].name}</span>
        <button class="ghost" data-remove="${x.id}">حذف</button></li>`).join('') || '<li class="meta">سانسی نیست.</li>'}</ul>
      <button class="ghost danger" data-action="reset">بازنشانی داده‌های نمایشی</button>
    </section>`;
  }

  /* ---------- Depth: the stage leans toward the mouse ---------- */
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function tilt(x, y) {
    const stage = view.querySelector('.stage');
    if (!stage) return;
    stage.style.setProperty('--px', x.toFixed(3));
    stage.style.setProperty('--py', y.toFixed(3));
  }
  view.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || ui.paused || still.matches) return;
    const hero = e.target.closest('.hero');
    if (!hero) return tilt(0, 0);
    const box = hero.getBoundingClientRect();
    tilt(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  });
  view.addEventListener('pointerleave', () => tilt(0, 0));

  /* ---------- Routing and events ---------- */
  function route() {
    const hash = location.hash.slice(1) || 'home';
    if (hash !== 'book' && ui.step === 'pay') { service.release(); ui.step = 'seats'; }
    if (!service.dates().includes(ui.date)) ui.date = service.dates()[0];
    ({ tickets: () => renderTickets(false), admin: renderAdmin, book: renderBooking, issued: () => renderTickets(true) }[hash] || renderHome)();
    document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (hash === 'issued' ? 'tickets' : hash)));
    view.className = 'enter';
    window.scrollTo(0, 0);
  }

  view.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const { date, show, seat, action, remove, film } = el.dataset;

    if (date) {
      ui.date = date;
      // Only update the film list, don't re-render entire page
      if (location.hash === '#admin') {
        const y = window.scrollY;
        renderAdmin();
        window.scrollTo(0, y);
      } else {
        const films = service.films();
        const shows = service.showtimesOn(ui.date);
        const board = document.getElementById('films');
        if (board) {
          board.innerHTML = films.map((f) => {
            const own = shows.filter((s) => s.filmId === f.id && !service.isPast(s));
            return `<article>${poster(f)}<div>
              <h3>${esc(f.title)}</h3>
              <p class="meta">${esc(f.genre)}، ${num(f.minutes)} دقیقه</p>
              ${f.blurb ? `<p>${esc(f.blurb)}</p>` : ''}
              <div class="times">${own.map((s) => `<button class="chip" data-show="${s.id}">${clock(s.time)}${s.hallId === 'vip' ? ' <small>ویژه</small>' : ''}</button>`).join('') || '<span class="meta">در این روز سانس باز ندارد.</span>'}</div>
            </div></article>`;
          }).join('');
          board.classList.add('enter');
        }
        // Update day buttons pressed state
        view.querySelectorAll('[data-date]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.date === date));
      }
      view.querySelector(`[data-date="${date}"]`).focus({ preventScroll: true });
    } else if (film) {
      ui.film = film;
      view.querySelectorAll('[data-film]').forEach((b) => b.setAttribute('aria-pressed', b === el));
      const spot = document.getElementById('spot');
      spot.getAnimations().forEach((x) => x.cancel());
      spot.innerHTML = screenContent();
      spot.animate(still.matches ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: 'perspective(600px) rotateX(-22deg) translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    } else if (action === 'motion') {
      ui.paused = !ui.paused;
      view.querySelector('.hero').classList.toggle('paused', ui.paused);
      el.setAttribute('aria-pressed', ui.paused);
      el.textContent = ui.paused ? 'ادامه‌ی حرکت' : 'توقف حرکت';
      if (ui.paused) tilt(0, 0);
    } else if (show) {
      openShowtime(show);
    } else if (seat) {
      if (ui.selected.has(seat)) ui.selected.delete(seat);
      else if (ui.selected.size >= MAX_SEATS) return toast('در هر خرید حداکثر ۶ صندلی می‌توان گرفت.');
      else ui.selected.add(seat);
      // Update in place so focus and the press transition survive.
      el.setAttribute('aria-pressed', ui.selected.has(seat));
      updateSummary();
    } else if (action === 'to-pay') {
      if (attempt(() => { ui.until = service.hold(ui.showtimeId, [...ui.selected]); })) {
        ui.step = 'pay';
        renderBooking();
        document.querySelector('#pay input').focus({ preventScroll: true });
        document.getElementById('panel').scrollIntoView({ block: 'nearest' });
      } else { ui.selected.clear(); renderBooking(); }
    } else if (action === 'to-seats') {
      leavePayment();
    } else if (remove) {
      if (attempt(() => service.removeShowtime(remove))) { renderAdmin(); toast('سانس حذف شد.'); }
    } else if (action === 'reset') {
      if (!confirm('همه‌ی بلیت‌ها، فیلم‌ها و سانس‌های اضافه‌شده پاک شوند؟')) return;
      service.reset();
      ui.selected.clear();
      ui.date = service.dates()[0];
      renderAdmin();
      toast('داده‌ها بازنشانی شد.');
    }
  });

  view.addEventListener('change', (e) => {
    if (e.target.name !== 'tariff') return;
    ui.tariff = e.target.value;
    e.target.closest('fieldset').style.setProperty('--at', TARIFFS.findIndex((t) => t[0] === ui.tariff));
    updateSummary();
  });

  /* "All showtimes" scrolls instead of changing the route. */
  view.addEventListener('click', (e) => {
    if (!e.target.closest('[data-jump]')) return;
    e.preventDefault();
    const program = document.getElementById('program');
    program.focus({ preventScroll: true });
    program.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  view.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    if (form.id === 'add-film') {
      if (attempt(() => service.addFilm(data))) { renderAdmin(); toast('فیلم اضافه شد. حالا برایش سانس بسازید.'); }
    } else if (form.id === 'add-show') {
      if (attempt(() => service.addShowtime(data))) { ui.date = data.date; renderAdmin(); toast('سانس اضافه شد.'); }
    } else if (form.id === 'pay') {
      pay(form, data);
    }
  });

  function pay(form, data) {
    const latin = (s) => s.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const name = data.name.trim();
    const phone = latin(data.phone).replace(/\s/g, '');
    ui.draft = { name, phone };
    ui.fail = 'fail' in data;
    if (name.length < 3) return toast('نام و نام خانوادگی را کامل بنویسید.');
    if (!/^09\d{9}$/.test(phone)) return toast('شماره‌ی موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.');

    const button = form.querySelector('.primary');
    button.disabled = true;
    button.textContent = 'در حال پرداخت…';
    const request = { showtimeId: ui.showtimeId, seatIds: [...ui.selected] };

    setTimeout(() => {
      // Ignore the result if the customer navigated away while "paying".
      if (!form.isConnected || ui.step !== 'pay') return;
      if (ui.fail) {
        button.disabled = false;
        button.textContent = 'پرداخت';
        return toast('پرداخت ناموفق بود. صندلی‌ها هنوز برای شماست؛ دوباره تلاش کنید.');
      }
      const q = currentQuote(service.showtime(request.showtimeId));
      if (attempt(() => service.confirm({ ...request, name, phone, total: q.total, pricingLabel: q.strategy.label }))) {
        ui.selected.clear();
        ui.step = 'seats';
        location.hash = '#issued';
      } else {
        ui.selected.clear();
        leavePayment();
      }
    }, 900);
  }

  /* Another tab sold or held seats: drop any of ours that are gone. */
  window.addEventListener('storage', (e) => {
    if (e.key !== domain.KEY || location.hash !== '#book' || ui.step !== 'seats') return;
    if (!service.showtime(ui.showtimeId)) return route();
    const occupied = service.occupancy(ui.showtimeId);
    let lost = false;
    for (const id of ui.selected) if (occupied[id]) { ui.selected.delete(id); lost = true; }
    renderSeats();
    updateSummary();
    if (lost) toast('یکی از صندلی‌های انتخابی شما همین حالا گرفته شد.');
  });

  window.addEventListener('pagehide', () => service.release());
  window.addEventListener('hashchange', route);
  route();
})();
