# Micro-Interactions Guide

راهنمای جامع تعاملات ریز و ظریف در تماشاخانه‌ی مخمل

## 🎯 Philosophy

هر تعامل باید احساس **سینمایی، لوکس و پاسخگو** داشته باشد. انیمیشن‌ها باید:
- ✨ **Discoverable**: قابل کشف بدون راهنما
- ⚡ **Fast**: پاسخ فوری (< 300ms)
- 🎭 **Theatrical**: درام و جلوه‌ی سینمایی
- ♿ **Accessible**: با reduced-motion support

---

## 🎬 Interactive Elements

### 1. Buttons & Controls

#### Reel Selector Buttons
```
Idle → Hover → Active → Selected

States:
├─ Idle: Transparent با golden border
├─ Hover: Radial glow reveal + scale(1.03) + lift
├─ Active: Momentary press feedback
└─ Selected: Gold fill + pulse animation
```

**Visual Cues:**
- Border color transition: `rgba(231,194,122,0.45)` → `var(--gold)`
- Background: Radial gradient fade-in
- Transform: `translateY(-2px) scale(1.03)`
- Shadow: Expanding depth

**Code Reference:**
```css
.reelbar button:hover::before {
  opacity: 1;  /* Radial gradient reveal */
}
```

---

### 2. Program Cards

#### Article Hover Sequence
```
Rest → Pre-hover → Hover → Active

Timeline:
0ms    : Rest state
50ms   : Shadow begins expanding
150ms  : Card lifts (translateY)
200ms  : Poster rotates (3D)
300ms  : Gradient overlay fades in
```

**Transform Stack:**
```css
transform: translateY(-4px) scale(1.01);
```

**Poster 3D Effect:**
```css
transform: rotateY(14deg) translateY(-4px) scale(1.02);
```

---

### 3. Chip Buttons (Time Slots)

#### Shine Sweep Effect
```
Idle → Hover → Sweep → Rest

Animation:
├─ 0ms:   Gradient positioned at -100%
├─ 50ms:  Border color transitions
├─ 500ms: Gradient sweeps to +100%
└─ Scale + lift applies simultaneously
```

**Implementation:**
```css
.chip::before {
  transform: translateX(-100%);  /* Start position */
}

.chip:hover::before {
  transform: translateX(100%);   /* End position */
  transition: transform 0.5s ease;
}
```

---

### 4. Seat Selection

#### Pop Animation
```
Unselected → Click → Peak → Settle → Selected

Keyframe Breakdown:
0%   : scale(1)
50%  : translateY(-5px) scale(1.15)  ← Peak
100% : scale(1) + golden ring
```

**Feel:** Spring-loaded button press
**Duration:** 300ms
**Easing:** `var(--ease)`

**Visual Feedback:**
- Golden ring: `box-shadow: 0 0 0 3px var(--gold)`
- Depth shadow: Enhanced during peak
- Color: Inverse on selection

---

### 5. Day Selector

#### Touch-friendly Pulse
```
Tap → Pulse out → Pulse in → Selected

Scale progression:
1.0 → 1.06 → 1.0
```

**Mobile Optimization:**
- Larger tap target (6.5rem min)
- No hover state on touch
- Immediate visual feedback

---

## 🎨 Gradient Techniques

### Diagonal Sweep (Chips & CTA)
```css
linear-gradient(135deg, 
  transparent 0%, 
  rgba(255,255,255,0.15) 50%, 
  transparent 100%
)
```

**Effect:** Lustrous shine که از corner به corner حرکت می‌کند

### Radial Reveal (Buttons)
```css
radial-gradient(circle at center, 
  rgba(232,196,116,0.2), 
  transparent 70%
)
```

**Effect:** Spotlight glow از مرکز

---

## 🔄 State Transitions

### Color Transitions
```
Duration: 150ms (fast)
Property: border-color, background, color
Easing: var(--ease)
```

### Transform Transitions
```
Duration: 300ms (normal)
Property: transform, box-shadow
Easing: var(--ease)
```

### Gradient Sweeps
```
Duration: 500-600ms (smooth)
Property: transform (of pseudo-element)
Easing: ease
```

---

## ⚙️ Implementation Patterns

### Pattern 1: Pseudo-element Overlay
```css
.element {
  position: relative;
  overflow: hidden;
}

.element::before {
  content: "";
  position: absolute;
  inset: 0;
  background: /* gradient */;
  opacity: 0;
  transition: opacity var(--duration-fast);
}

.element:hover::before {
  opacity: 1;
}
```

### Pattern 2: Stacked Transforms
```css
/* Combine multiple transforms */
transform: 
  translateY(-4px)    /* Lift */
  scale(1.02)         /* Subtle zoom */
  rotateY(5deg);      /* 3D tilt */
```

### Pattern 3: Keyframe Pulses
```css
@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}

.element[aria-pressed="true"] {
  animation: pulse 0.3s var(--ease);
}
```

---

## 🎭 Theatrical Effects

### 1. Card Entrance (Stagger)
```css
.program article {
  animation: card-appear 0.6s backwards;
  animation-delay: calc(var(--stagger, 0) * 0.1s);
}
```

**Result:** Cards "تئاتری" وارد می‌شوند یکی پس از دیگری

### 2. Projector Beam Flicker
```css
animation: flicker 3s steps(6) infinite;
```

**Result:** Old film projector authenticity

### 3. Curtain Sway
```css
animation: curtain-sway 8s ease-in-out infinite alternate;
```

**Result:** Subtle fabric movement برای زنده بودن صحنه

---

## 🏎️ Performance Tips

### GPU Acceleration
```css
/* Good - GPU accelerated */
transform: translateY(-4px);
opacity: 0.5;

/* Avoid - CPU intensive */
top: -4px;
filter: blur(5px);  /* Use sparingly */
```

### Will-change Hints
```css
.interactive-element {
  will-change: transform, opacity;
}

/* Remove after animation */
.element:hover {
  will-change: auto;
}
```

### Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  .animated {
    animation: none;
    transition: opacity 0.2s ease;
  }
}
```

---

## 📊 Timing Reference

| Interaction | Duration | Easing | Feel |
|-------------|----------|--------|------|
| Button hover | 150ms | ease | Snappy |
| Card lift | 300ms | ease | Smooth |
| Sweep effect | 500ms | ease | Lustrous |
| Pulse select | 300ms | entrance | Spring |
| Entrance | 600-1200ms | entrance | Cinematic |
| Ambient loop | 4-8s | ease-in-out | Subtle |

---

## 🎯 UX Principles

1. **Immediate Feedback**: هر click باید فوری پاسخ داشته باشد
2. **Visual Continuity**: انیمیشن‌ها باید منطقی و پیوسته باشند
3. **Reversibility**: هر state باید قابل برگشت باشد
4. **Consistency**: تمام elements مشابه باید رفتار یکسانی داشته باشند
5. **Delight**: هر interaction باید لذت‌بخش باشد نه آزاردهنده

---

## 🔧 Debugging Animations

### Chrome DevTools
```
1. Elements → Computed → Filter: animation
2. Performance → Record interaction
3. Rendering → Paint flashing
4. Rendering → FPS meter
```

### CSS Animation Inspector
- Pause/play animations
- Adjust playback speed
- Inspect timing functions

---

**Last Updated**: دسامبر ۲۰۲۶
**Version**: 2.0 Advanced Interactions
