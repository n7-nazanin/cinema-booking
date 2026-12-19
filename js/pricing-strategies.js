/* Pricing (Strategy pattern).
 * Contract: { id, label, isEligible(context), seatPrice(seat, context) }
 * context = { showtime: {date, basePrice}, audience: 'general' | 'student' }
 */
(function (root) {
  'use strict';

  const round = (n) => Math.round(n / 1000) * 1000;

  const RegularPricing = {
    id: 'regular',
    label: 'بلیت عادی',
    isEligible: () => true,
    seatPrice: (seat, { showtime }) => showtime.basePrice,
  };

  const TuesdayHalfPricing = {
    id: 'tuesday',
    label: 'سه‌شنبه‌ی نیم‌بها',
    isEligible: ({ showtime }) => new Date(showtime.date + 'T12:00').getDay() === 2,
    seatPrice: (seat, { showtime }) => round(showtime.basePrice * 0.5),
  };

  const StudentPricing = {
    id: 'student',
    label: 'تخفیف دانشجویی (۳۰٪)',
    isEligible: ({ audience }) => audience === 'student',
    seatPrice: (seat, { showtime }) => round(showtime.basePrice * 0.7),
  };

  /* Wraps any strategy and adds the premium-seat surcharge on top of it. */
  const withVipSurcharge = (inner, rate = 1.5) => ({
    ...inner,
    seatPrice: (seat, context) => {
      const price = inner.seatPrice(seat, context);
      return seat.type === 'vip' ? round(price * rate) : price;
    },
  });

  const strategies = [RegularPricing, TuesdayHalfPricing, StudentPricing];

  /* Discounts do not stack: the cheapest eligible strategy wins. */
  function quote(seats, context, available = strategies) {
    const options = available
      .filter((s) => s.isEligible(context))
      .map((strategy) => {
        const priced = withVipSurcharge(strategy);
        const lines = seats.map((seat) => ({ seat, price: priced.seatPrice(seat, context) }));
        const probe = priced.seatPrice({ type: 'standard' }, context);
        return { strategy, lines, probe, total: lines.reduce((sum, l) => sum + l.price, 0) };
      });
    return options.reduce((best, o) => (o.probe < best.probe ? o : best));
  }

  const api = { RegularPricing, TuesdayHalfPricing, StudentPricing, withVipSurcharge, quote };
  root.Cinema = Object.assign(root.Cinema || {}, { pricing: api });
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
