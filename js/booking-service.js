/* Domain state: films, showtimes, seat occupancy, holds, bookings. No DOM here.
 * A seat is occupied per showtime, keyed by `${showtimeId}|${seatId}`.
 */
(function (root) {
  'use strict';

  const KEY = 'cinema-hero-stage:v1';
  const HOLD_MS = 5 * 60 * 1000;
  const MAX_SEATS = 6;

  const HALLS = {
    main: { name: 'سالن نیلوفر', rows: 8, cols: 10, vipRows: [4, 5] },
    vip: { name: 'سالن ویژه', rows: 5, cols: 8, vipRows: [1, 2, 3, 4, 5] },
  };

  const FILMS = [
    { id: 'f1', title: 'نیمه‌شب در ایستگاه', genre: 'معمایی', minutes: 105, color: '#7a1a2c', mark: 'ایستگاه', blurb: 'آخرین قطار رفته و سه مسافر هنوز روی سکو منتظرند. هیچ‌کدام نمی‌گوید منتظر چه کسی است.' },
    { id: 'f2', title: 'باغِ پشت دیوار', genre: 'خانوادگی', minutes: 112, color: '#1f5247', mark: 'باغ', blurb: 'خواهر و برادری برای فروش خانه‌ی پدری برمی‌گردند و می‌بینند کسی هنوز به باغچه آب می‌دهد.' },
    { id: 'f3', title: 'دونده‌ی کویر', genre: 'ماجراجویی', minutes: 96, color: '#8a4b16', mark: 'کویر', blurb: 'پیکی جوان باید پیش از طوفان شن، دارو را به روستایی در آن سوی کویر برساند.' },
    { id: 'f4', title: 'صدای دوم', genre: 'درام موسیقایی', minutes: 128, color: '#233a5e', mark: 'صدا', blurb: 'خواننده‌ای که سال‌ها پشتِ صدای دیگری مانده، یک شب فرصت تک‌خوانی پیدا می‌کند.' },
  ];

  const SCHEDULE = [
    ['f1', 'main', '10:30'], ['f2', 'main', '13:00'], ['f3', 'main', '15:30'], ['f1', 'main', '18:00'], ['f2', 'main', '21:00'],
    ['f4', 'vip', '11:00'], ['f3', 'vip', '13:40'], ['f4', 'vip', '17:00'], ['f1', 'vip', '20:30'],
  ];
  const BASE_PRICE = { main: 120000, vip: 180000 };

  class BookingError extends Error {}

  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

  function seatsOf(hallId) {
    const hall = HALLS[hallId];
    const seats = [];
    for (let row = 1; row <= hall.rows; row++) {
      for (let col = 1; col <= hall.cols; col++) {
        seats.push({ id: `r${row}s${col}`, row, col, type: hall.vipRows.includes(row) ? 'vip' : 'standard' });
      }
    }
    return seats;
  }

  /* Deterministic "already sold" seats so a fresh demo looks lived-in. */
  function sampleSeats(showtimeId, hallId) {
    let h = 0;
    for (const c of showtimeId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return seatsOf(hallId).filter((s, i) => ((h ^ (i * 2654435761)) >>> 0) % 100 < 17).map((s) => s.id);
  }

  class BookingService {
    constructor(storage, now = () => new Date()) {
      this.storage = storage;
      this.now = now;
      this.session = Math.random().toString(36).slice(2);
      this.memory = null;
      this.ensureSchedule();
    }

    /* Always re-read before mutating, so another open tab's sales are respected. */
    load() {
      try {
        const raw = this.storage && this.storage.getItem(KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) { /* storage blocked or corrupt: fall back to memory */ }
      return this.memory || { films: [...FILMS], showtimes: [], taken: {}, holds: {}, bookings: [], seededDates: [] };
    }

    save(state) {
      this.memory = state;
      try { this.storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* memory only */ }
    }

    ensureSchedule() {
      const state = this.load();
      for (let offset = 0; offset < 7; offset++) {
        const d = this.now();
        d.setDate(d.getDate() + offset);
        const date = isoDate(d);
        if (state.seededDates.includes(date)) continue;
        state.seededDates.push(date);
        for (const [filmId, hallId, time] of SCHEDULE) {
          const id = `${date}-${hallId}-${time.replace(':', '')}`;
          const clash = this.findClash(state, { date, hallId, time, filmId });
          if (clash) continue;
          state.showtimes.push({ id, filmId, hallId, date, time, basePrice: BASE_PRICE[hallId] });
          for (const seatId of sampleSeats(id, hallId)) state.taken[`${id}|${seatId}`] = 'sample';
        }
      }
      this.save(state);
    }

    films() { return this.load().films; }
    film(id) { return this.films().find((f) => f.id === id); }
    showtime(id) { return this.load().showtimes.find((s) => s.id === id); }
    bookings() { return this.load().bookings; }
    today() { return isoDate(this.now()); }
    isPast(showtime) { return new Date(`${showtime.date}T${showtime.time}`) <= this.now(); }

    dates() {
      const today = this.today();
      return [...new Set(this.load().showtimes.map((s) => s.date))].filter((d) => d >= today).sort();
    }

    showtimesOn(date) {
      return this.load().showtimes.filter((s) => s.date === date).sort((a, b) => a.time.localeCompare(b.time));
    }

    /* seatId -> 'booked' | 'held' (by someone else) */
    occupancy(showtimeId) {
      const state = this.load();
      const result = {};
      const prefix = `${showtimeId}|`;
      for (const key in state.taken) if (key.startsWith(prefix)) result[key.slice(prefix.length)] = 'booked';
      for (const key in state.holds) {
        const hold = state.holds[key];
        if (key.startsWith(prefix) && hold.session !== this.session && hold.until > this.now().getTime()) {
          result[key.slice(prefix.length)] = 'held';
        }
      }
      return result;
    }

    assertBookable(showtimeId, seatIds) {
      const showtime = this.showtime(showtimeId);
      if (!showtime) throw new BookingError('این سانس دیگر وجود ندارد.');
      if (this.isPast(showtime)) throw new BookingError('این سانس شروع شده و فروش آن بسته است.');
      if (!seatIds.length) throw new BookingError('دست‌کم یک صندلی انتخاب کنید.');
      if (seatIds.length > MAX_SEATS) throw new BookingError('در هر خرید حداکثر ۶ صندلی می‌توان گرفت.');
      const valid = new Set(seatsOf(showtime.hallId).map((s) => s.id));
      if (new Set(seatIds).size !== seatIds.length || !seatIds.every((id) => valid.has(id))) {
        throw new BookingError('شماره‌ی صندلی نامعتبر است.');
      }
      const occupied = this.occupancy(showtimeId);
      if (seatIds.some((id) => occupied[id])) {
        throw new BookingError('یکی از صندلی‌ها همین حالا گرفته شد. صندلی دیگری انتخاب کنید.');
      }
      return showtime;
    }

    /* Reserve seats for this tab while the customer pays. */
    hold(showtimeId, seatIds) {
      this.assertBookable(showtimeId, seatIds);
      this.release();
      const state = this.load();
      const until = this.now().getTime() + HOLD_MS;
      for (const id of seatIds) state.holds[`${showtimeId}|${id}`] = { session: this.session, until };
      this.save(state);
      return until;
    }

    release() {
      const state = this.load();
      for (const key in state.holds) {
        const hold = state.holds[key];
        if (hold.session === this.session || hold.until <= this.now().getTime()) delete state.holds[key];
      }
      this.save(state);
    }

    confirm({ showtimeId, seatIds, name, phone, total, pricingLabel }) {
      const showtime = this.assertBookable(showtimeId, seatIds);
      const state = this.load();
      const held = seatIds.every((id) => {
        const h = state.holds[`${showtimeId}|${id}`];
        return h && h.session === this.session && h.until > this.now().getTime();
      });
      if (!held) throw new BookingError('مهلت نگه‌داشتن صندلی تمام شد. دوباره انتخاب کنید.');

      const film = state.films.find((f) => f.id === showtime.filmId);
      let code;
      do { code = 'CN-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }
      while (state.bookings.some((b) => b.code === code));

      const booking = {
        code, showtimeId, seatIds: [...seatIds], name, phone, total, pricingLabel,
        filmTitle: film.title, color: film.color, hallName: HALLS[showtime.hallId].name,
        date: showtime.date, time: showtime.time, createdAt: this.now().toISOString(),
      };
      for (const id of seatIds) {
        state.taken[`${showtimeId}|${id}`] = code;
        delete state.holds[`${showtimeId}|${id}`];
      }
      state.bookings.unshift(booking);
      this.save(state);
      return booking;
    }

    addFilm({ title, genre, minutes, color }) {
      title = String(title || '').trim();
      minutes = Number(minutes);
      if (!title) throw new BookingError('نام فیلم را بنویسید.');
      if (!(minutes >= 30 && minutes <= 240)) throw new BookingError('مدت فیلم باید بین ۳۰ تا ۲۴۰ دقیقه باشد.');
      const state = this.load();
      state.films.push({
        id: 'f' + this.now().getTime().toString(36), title, minutes, color,
        genre: String(genre || '').trim() || 'سایر', mark: title.split(/\s+/)[0], blurb: '',
      });
      this.save(state);
    }

    findClash(state, { date, hallId, time, filmId }) {
      const length = (id) => state.films.find((f) => f.id === id).minutes;
      const start = toMinutes(time);
      const end = start + length(filmId);
      return state.showtimes.find((s) => s.date === date && s.hallId === hallId &&
        start < toMinutes(s.time) + length(s.filmId) && toMinutes(s.time) < end);
    }

    addShowtime({ filmId, hallId, date, time, basePrice }) {
      const state = this.load();
      basePrice = Number(basePrice);
      if (!state.films.some((f) => f.id === filmId) || !HALLS[hallId]) throw new BookingError('فیلم و سالن را انتخاب کنید.');
      if (!date || !time) throw new BookingError('تاریخ و ساعت را وارد کنید.');
      if (this.isPast({ date, time })) throw new BookingError('این زمان گذشته است.');
      if (time < '10:00') throw new BookingError('سینما از ساعت ۱۰ باز است.');
      if (!(basePrice >= 10000)) throw new BookingError('قیمت پایه دست‌کم ۱۰٬۰۰۰ تومان است.');
      if (this.findClash(state, { date, hallId, time, filmId })) throw new BookingError('در این ساعت فیلم دیگری در همین سالن نمایش دارد.');
      state.showtimes.push({ id: `${date}-${hallId}-${time.replace(':', '')}-${this.now().getTime().toString(36)}`, filmId, hallId, date, time, basePrice });
      this.save(state);
    }

    removeShowtime(id) {
      const state = this.load();
      if (state.bookings.some((b) => b.showtimeId === id)) throw new BookingError('برای این سانس بلیت فروخته شده و حذف نمی‌شود.');
      state.showtimes = state.showtimes.filter((s) => s.id !== id);
      this.save(state);
    }

    summary() {
      const { bookings } = this.load();
      const byFilm = {};
      for (const b of bookings) {
        const row = (byFilm[b.filmTitle] ||= { tickets: 0, revenue: 0 });
        row.tickets += b.seatIds.length;
        row.revenue += b.total;
      }
      return {
        orders: bookings.length,
        tickets: bookings.reduce((n, b) => n + b.seatIds.length, 0),
        revenue: bookings.reduce((n, b) => n + b.total, 0),
        byFilm: Object.entries(byFilm).sort((a, b) => b[1].revenue - a[1].revenue),
      };
    }

    reset() {
      this.memory = null;
      try { this.storage.removeItem(KEY); } catch (e) { /* memory only */ }
      this.ensureSchedule();
    }
  }

  const api = { BookingService, BookingError, HALLS, MAX_SEATS, seatsOf, toMinutes, isoDate, KEY };
  root.Cinema = Object.assign(root.Cinema || {}, { booking: api });
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
