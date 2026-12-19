# Cinema Hero Stage - Animation & Interaction Showcase

تماشاخانه‌ی مخمل با انیمیشن‌های سینمایی و پیشرفته

## 🎬 Hero Section Animations

### Entrance Animations
- **Hero Title**: Fade-in با translateY از پایین (1s delay)
- **Stage Container**: Scale + translateY entrance با 1.2s duration
- **Controls**: Fade + slide با stagger timing

### Atmospheric Effects
- **Background Glow**: Pulsing radial gradient با 8s cycle
- **Hero Overlay**: Scale + opacity animation برای depth

```css
@keyframes hero-title-entrance {
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
}
```

## 🎭 Proscenium & Stage Elements

### 3D Transforms
- **Proscenium Frame**: Perspective transforms با mouse parallax
- **Screen Light**: Flicker effect با box-shadow animation
- **Projector Beam**: Multi-layered flicker + sway animations

### Interactive Depth
- **Hover State**: Enhanced golden border glow
- **Parallax Elements**: Coordinated translate با CSS custom properties

```css
@keyframes screen-flicker {
  0%, 100% { box-shadow: 0 0 60px rgba(231, 194, 122, 0.35); }
  50% { box-shadow: 0 0 80px rgba(231, 194, 122, 0.45); }
}
```

## 🎞️ Reel Controls

### Micro-interactions
- **Button Hover**: Scale(1.03) + translateY + radial gradient reveal
- **Selection**: Pulse animation با scale keyframes
- **Pressed State**: Gold gradient با shine effect

```css
@keyframes button-select {
  0%, 100% { transform: scale(1.05); }
  50% { transform: scale(1.1); }
}
```

## 🎪 Curtains & Decorative Elements

### Ambient Animations
- **Curtains**: Subtle sway با brightness variation (8s cycle)
- **Valance**: Shimmer effect برای fabric realism
- **Projector**: Hum animation با pulsing glow

```css
@keyframes curtain-sway {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.08); }
}
```

## 📽️ Program Section

### Staggered Card Entrance
- **Cards**: Cascade animation با CSS custom property `--stagger`
- **Transform**: rotateX + translateY برای cinematic reveal

### Interactive Cards
- **Hover State**: 
  - Card: translateY(-4px) + scale(1.01)
  - Poster: 3D rotation + lift effect
  - Gradient overlay fade-in

```css
@keyframes card-appear {
  0% { opacity: 0; transform: translateY(20px) rotateX(5deg); }
  100% { opacity: 1; transform: translateY(0) rotateX(0); }
}
```

## 🎫 Chip Buttons

### Advanced Micro-interactions
- **Idle → Hover**: 
  - Diagonal gradient sweep (translateX animation)
  - Scale + translateY lift
  - Border color transition

- **Selection**: 
  - Pulse effect با mid-point scale
  - Box-shadow enhancement
  - Color inverse

```css
.program .chip::before {
  content: "";
  background: linear-gradient(135deg, transparent 0%, rgba(139,31,56,0.08) 50%, transparent 100%);
  transform: translateX(-100%);
  transition: transform 0.5s ease;
}

.program .chip:hover::before {
  transform: translateX(100%);
}
```

## 💺 Seat Selection

### Tactile Feedback
- **Hover**: Radial gradient reveal + scale
- **Selection Pop**: 
  - Peak scale(1.15) در mid-point
  - Golden ring با box-shadow
  - Smooth bounce-back

```css
@keyframes seat-pop {
  0% { transform: scale(1); }
  50% { transform: translateY(-5px) scale(1.15); }
  100% { transform: scale(1); }
}
```

## 📅 Day Selector

### Touch-friendly Animations
- **Idle State**: Subtle gradient overlay on hover
- **Selection**: Scale pulse با visual feedback
- **Active State**: Wine background با shadow depth

```css
@keyframes day-select {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.06); }
}
```

## 🎨 CTA Button

### Premium Button Feel
- **Idle**: 3D button با box-shadow layering
- **Hover**: 
  - Diagonal shine sweep
  - Scale enhancement
  - Shadow expansion
- **Active**: Pressed-down state با reduced shadow

```css
.cta::before {
  content: "";
  background: linear-gradient(135deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%);
  transform: translateX(-100%);
}

.cta:hover::before {
  transform: translateX(100%);
}
```

## ⚡ Performance Considerations

### Optimizations Applied
- ✅ `transform` و `opacity` برای GPU acceleration
- ✅ `will-change` hints برای smooth animations
- ✅ Reduced motion media query support
- ✅ Hardware-accelerated transforms با `translate3d`

### Animation Budget
- Entrance animations: 0.3s - 1.2s
- Hover states: 150ms - 300ms (fast response)
- Ambient loops: 2s - 8s (performance-friendly)

## 🎯 Easing Functions

### Custom Timing
```css
--ease-entrance: cubic-bezier(0.16, 1, 0.3, 1);  /* Smooth elastic feel */
--ease: cubic-bezier(0.4, 0, 0.2, 1);             /* Material motion */
--ease-out: cubic-bezier(0, 0, 0.2, 1);           /* Deceleration */
```

## 🔮 Advanced Techniques

1. **Pseudo-element Overlays**: Gradient sweeps بدون JavaScript
2. **Staggered Timing**: CSS custom properties برای cascade effects
3. **Multi-layer Shadows**: Depth perception با layered box-shadows
4. **Transform Stacking**: Combined transforms برای 3D effects
5. **Clip-path Animations**: Projector beam با polygon shapes

## 📱 Responsive Adaptations

- Mobile: Reduced animation complexity
- Tablet: Full animations با adjusted timings
- Desktop: Enhanced parallax و 3D effects
- Reduced motion: Fade-only fallbacks

---

**طراحی و توسعه**: Cinema Hero Stage Design System
**نسخه**: 2.0 - Advanced Animations Edition
**تاریخ**: آذر ۱۴۰۵
