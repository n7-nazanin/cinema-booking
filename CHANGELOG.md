# تغییرات نسخه ۲.۱

## 🐛 رفع باگ‌ها
- **رفع مشکل refresh صفحه**: وقتی روی دکمه‌های روز کلیک می‌شد، کل صفحه دوباره render می‌شد و scroll position از دست می‌رفت. حالا فقط لیست فیلم‌ها به‌روزرسانی می‌شود و scroll position حفظ می‌ماند.

## ✨ قابلیت‌های جدید
- **اضافه شدن لوگوی برند**: لوگوی تماشاخانه‌ی مخمل در header اضافه شد
- **انیمیشن لوگو**: hover effect با scale animation برای لوگو
- **بهبود typography**: استفاده از فونت Lalezar برای brand text

## 🎨 بهبودهای طراحی
- **Brand section redesign**: 
  - لوگو + متن در کنار هم
  - فاصله‌گذاری بهتر (gap: var(--spacing-3))
  - انیمیشن scale برای لوگو در حالت hover
  - رنگ طلایی برای قسمت "مخمل"
  - تغییر رنگ کل brand به طلایی در hover

## 📦 محتویات بسته
این نسخه شامل موارد زیر است:
- ✅ تمام فایل‌های HTML, CSS, JS
- ✅ لوگوهای برند (logo-brand.webp, logo-typography.webp)
- ✅ سیستم طراحی کامل (tokens, animations, micro-interactions)
- ✅ مستندات جامع (ANIMATION_SHOWCASE, MICRO_INTERACTIONS, RELEASE_NOTES)
- ✅ فونت‌های فارسی (Vazirmatn, Lalezar)

## 🔧 تغییرات تکنیکال

### js/app.js (خط ۳۲۹-۳۴۰)
```javascript
// قبل: کل صفحه render می‌شد
(location.hash === '#admin' ? renderAdmin : renderHome)();

// بعد: فقط لیست فیلم‌ها update می‌شود
if (location.hash === '#admin') {
  const y = window.scrollY;
  renderAdmin();
  window.scrollTo(0, y);
} else {
  // فقط محتوای films board را update کن
  const films = service.films();
  const shows = service.showtimesOn(ui.date);
  const board = document.getElementById('films');
  if (board) {
    board.innerHTML = films.map(...).join('');
    board.classList.add('enter');
  }
  // وضعیت pressed دکمه‌های روز را update کن
  view.querySelectorAll('[data-date]').forEach((b) => 
    b.setAttribute('aria-pressed', b.dataset.date === date)
  );
}
```

### index.html
```html
<!-- قبل -->
<a class="brand" href="#home">
  <span>تماشاخانه‌ی</span> <b>مخمل</b>
</a>

<!-- بعد -->
<a class="brand" href="#home">
  <img src="logo-brand.webp" alt="" class="brand-logo">
  <span class="brand-text">
    <span>تماشاخانه‌ی</span> <b>مخمل</b>
  </span>
</a>
```

### styles/main.css
```css
.brand-logo {
  height: 2.5rem;
  width: auto;
  transition: transform var(--duration-fast) var(--ease-out);
}

.brand:hover .brand-logo {
  transform: scale(1.08);
}

.brand-text {
  font-family: var(--font-display);
  color: var(--color-cream);
}

.brand-text b {
  font-weight: 700;
  color: var(--color-gold);
}

.brand:hover .brand-text {
  color: var(--color-gold);
}
```

## 📊 اطلاعات فایل
- **نام فایل**: cinema-hero-stage-final.zip
- **حجم**: ۵۳۷ کیلوبایت
- **تعداد فایل‌ها**: ۱۹ فایل
- **سازگاری**: تمام مرورگرهای مدرن (Chrome, Firefox, Safari, Edge)
- **پشتیبانی RTL**: کامل

## 🚀 نحوه استفاده
1. فایل zip را extract کنید
2. فایل index.html را در مرورگر باز کنید
3. یا روی یک web server قرار دهید

## 🎯 تست شده
- ✅ Bug refresh صفحه برطرف شد
- ✅ لوگو در header نمایش داده می‌شود
- ✅ انیمیشن‌ها smooth هستند
- ✅ Responsive در موبایل
- ✅ RTL layout صحیح است
