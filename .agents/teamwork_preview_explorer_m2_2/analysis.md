# Analysis & Technical Design: Milestone 2 — Cake & Candle Lights Off & Glow Visuals

## 1. Executive Summary & Scope

This analysis provides the complete design, HTML/CSS/JS architecture, and step-by-step strategy for **Milestone 2 Visual Effects** (Cake & Candle Lights Off & Glow Visuals).

### Scope Allocation
- **Objective 1**: Extinguishing candle flame animation (flicker/shrink out, ember glow cooldown, multi-particle puff of smoke).
- **Objective 2**: Global "Lights Off" / "Luces fuera" background darkening overlay with smooth transition.
- **Objective 3**: Magical cake lighting / glowing effect (gold box-shadow halo, glowing glaze/frosting shimmer, dark mode ambient highlights, floating sparkles).

---

## 2. Current Code Audit & Gap Analysis

### Current State (`index.html`, `style.css`, `script.js`)

1. **Candle Structure**:
   - `index.html` line 141-142:
     ```html
     <div class="celebration-cake" id="celebrationCake" aria-hidden="true">
       <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
       <i class="candle"></i>
     </div>
     ```
   - Current CSS (`style.css` lines 460-495):
     - Single pseudo-element `.candle::before` for the flame.
     - Single pseudo-element `.candle::after` for smoke (a static single oval border outline scaling upward).
     - No wick, no glowing ember tip, no multi-puff smoke dynamics.

2. **Global Darkness Overlay**:
   - Currently absent in the project. When `blowCandle()` is called, background remains standard `--lilac` grid pattern without room dimming or atmospheric mood shift.

3. **Cake Glow Visuals**:
   - Current CSS (`style.css` line 482):
     ```css
     .celebration-cake.is-blown { transform: scale(1.04); }
     ```
   - Only applies a slight scale change (`1.04`).
   - Missing gold box-shadow halo, missing dark-mode frosting shimmer, missing sparkle particles, missing glowing aura around the cake pedestal.

---

## 3. Component Architecture & Design Specifications

### Component 1: Extinguishing Candle Flame & Realistic Smoke Puff

#### DOM Structure Design (`index.html`)
Replace `<i class="candle"></i>` inside `#celebrationCake` with an enhanced assembly:

```html
<div class="celebration-cake" id="celebrationCake">
  <!-- Glowing Background Aura Pool -->
  <div class="cake-aura" id="cakeAura" aria-hidden="true"></div>
  
  <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
  
  <!-- Enhanced Candle Assembly -->
  <div class="candle-assembly" id="candleAssembly" aria-hidden="true">
    <div class="candle-stem"></div>
    <div class="candle-wick"></div>
    <div class="candle-ember" id="candleEmber"></div>
    <div class="candle-flame" id="candleFlame"></div>
    
    <!-- Multi-particle Smoke Container -->
    <div class="smoke-container" id="smokeContainer">
      <span class="smoke-puff smoke-puff--1"></span>
      <span class="smoke-puff smoke-puff--2"></span>
      <span class="smoke-puff smoke-puff--3"></span>
    </div>
  </div>

  <!-- Sparkles Container -->
  <div class="cake-sparkles" id="cakeSparkles" aria-hidden="true">
    <span class="cake-sparkle cake-sparkle--1">✦</span>
    <span class="cake-sparkle cake-sparkle--2">✨</span>
    <span class="cake-sparkle cake-sparkle--3">✦</span>
    <span class="cake-sparkle cake-sparkle--4">✨</span>
    <span class="cake-sparkle cake-sparkle--5">✦</span>
  </div>
</div>
```

#### Animation Timing & States

1. **Flame Flicker & Shrink Out** (0ms – 400ms):
   - Flame flickers rapidly using `@keyframes flame-flicker-out` (rapid wobble in `transform: scaleX/scaleY`).
   - Flame shrinks to 0 scale and fades opacity to 0.

2. **Ember Cooldown** (250ms – 1600ms):
   - Candle wick tip `.candle-ember` illuminates bright glowing orange-red (`background: #ff4500; box-shadow: 0 0 10px #ff3300`).
   - Fades out gradually over 1.35 seconds to charcoal grey (`#2a2a2a`).

3. **Realistic Smoke Puffs** (200ms – 2200ms):
   - 3 distinct smoke puff spans with staggered animation delays (`0ms`, `180ms`, `360ms`).
   - Smoke puffs expand, drift upwards with slight horizontal wave (`drift`), blur from 0px to 8px, and fade out.

---

### Component 2: Global "Lights Off" Darkening Overlay

#### Global Overlay Architecture
Add a dark room overlay element inside `.app` (or `.stage`):

```html
<div class="lights-off-overlay" id="lightsOffOverlay" aria-hidden="true"></div>
```

#### CSS Overlay & Atmospheric Dimming
When `app.classList.add("is-lights-off")` is applied:

1. `.lights-off-overlay`:
   - `position: fixed; inset: 0; z-index: 25;`
   - `background: radial-gradient(circle at 50% 55%, rgba(20, 3, 14, 0.88) 0%, rgba(8, 1, 6, 0.96) 100%);`
   - Transitions smoothly via `opacity 1.4s cubic-bezier(0.16, 1, 0.3, 1)`.

2. Focal Elevation:
   - `#cakeWish` elevation: `z-index: 30; position: relative;`
   - Non-cake elements inside `.scene--wishes` (e.g. `.wishes-heading`, `.wish-arena`) dim down to `opacity: 0.25; filter: blur(2px); transition: all 1.4s ease;`.
   - Result: The screen darkens around the user, and the illuminated cake glows magically as the sole center of attention!

---

### Component 3: Magical Cake Glow, Frosting Shimmer & Sparkles

#### Dual Gold & Rose Aura (`.cake-aura` & `.is-glowing`)

1. **Pedestal Base Glow**:
   - `.cake-aura` positioned underneath cake pedestal:
     ```css
     .cake-aura {
       position: absolute;
       inset: 10% -15% -5% -15%;
       border-radius: 50%;
       background: radial-gradient(ellipse at center, rgba(255, 215, 0, 0.5) 0%, rgba(255, 140, 170, 0.3) 45%, transparent 70%);
       opacity: 0;
       transform: scale(0.6);
       transition: opacity 1.2s ease, transform 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
       filter: blur(12px);
       pointer-events: none;
     }
     ```
   - On `.celebration-cake.is-glowing .cake-aura`: `opacity: 1; transform: scale(1.1); animation: aura-pulse 3s ease-in-out infinite alternate;`.

2. **Cake Body Drop-Shadow Halo**:
   - `.celebration-cake.is-glowing .cake__image`:
     ```css
     filter: drop-shadow(0 0 20px rgba(255, 200, 80, 0.85)) drop-shadow(0 0 45px rgba(233, 110, 150, 0.6));
     animation: cake-gold-shimmer 3s ease-in-out infinite alternate;
     ```

3. **Magical Floating Sparkles**:
   - Sparkle elements (`.cake-sparkle`) around cake ascend with rotation, scale pop, and twinkling opacity (`@keyframes sparkle-float-twinkle`).

---

## 4. Proposed Code Diffs for Worker Implementation

### A. HTML Diffs (`index.html`)

```html
<!-- Line 13: Add global lights-off overlay inside .app -->
+ <div class="lights-off-overlay" id="lightsOffOverlay" aria-hidden="true"></div>

<!-- Replace lines 138-142 inside section.scene--wishes -->
- <div class="celebration-cake" id="celebrationCake" aria-hidden="true">
-   <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
-   <i class="candle"></i>
- </div>
+ <div class="celebration-cake" id="celebrationCake" aria-hidden="true">
+   <div class="cake-aura" id="cakeAura" aria-hidden="true"></div>
+   <img src="assets/images/cake.svg" alt="Pastel de cumpleaños" class="cake__image">
+   
+   <div class="candle-assembly" id="candleAssembly" aria-hidden="true">
+     <div class="candle-stem"></div>
+     <div class="candle-wick"></div>
+     <div class="candle-ember" id="candleEmber"></div>
+     <div class="candle-flame" id="candleFlame"></div>
+     
+     <div class="smoke-container" id="smokeContainer">
+       <span class="smoke-puff smoke-puff--1"></span>
+       <span class="smoke-puff smoke-puff--2"></span>
+       <span class="smoke-puff smoke-puff--3"></span>
+     </div>
+   </div>
+   
+   <div class="cake-sparkles" id="cakeSparkles" aria-hidden="true">
+     <span class="cake-sparkle cake-sparkle--1">✦</span>
+     <span class="cake-sparkle cake-sparkle--2">✨</span>
+     <span class="cake-sparkle cake-sparkle--3">✦</span>
+     <span class="cake-sparkle cake-sparkle--4">✨</span>
+     <span class="cake-sparkle cake-sparkle--5">✦</span>
+   </div>
+ </div>
```

### B. CSS Diffs (`style.css`)

```css
/* ==========================================================================
   MILESTONE 2: LIGHTS OFF & MAGICAL CAKE GLOW STYLES
   ========================================================================== */

/* Lights Off Global Overlay */
.lights-off-overlay {
  position: fixed;
  inset: 0;
  z-index: 25;
  background: radial-gradient(circle at 50% 60%, rgba(26, 4, 18, 0.88) 0%, rgba(8, 1, 6, 0.96) 100%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 1.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.is-lights-off .lights-off-overlay {
  opacity: 1;
}

.is-lights-off .scene--wishes .wishes-heading,
.is-lights-off .scene--wishes .wish-arena,
.is-lights-off .back-button {
  opacity: 0.28;
  filter: blur(1.5px);
  transition: opacity 1.4s ease, filter 1.4s ease;
}

.is-lights-off .cake-wish {
  position: relative;
  z-index: 30;
  background: rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.6), 0 0 25px rgba(255, 215, 0, 0.25) !important;
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.25);
  transition: all 1.2s ease;
}

.is-lights-off .cake-wish__copy h3,
.is-lights-off .cake-wish__copy .eyebrow,
.is-lights-off .wish-fulfilled {
  color: #fff !important;
  text-shadow: 0 2px 10px rgba(255, 215, 0, 0.4);
}

/* Enhanced Candle Assembly */
.candle-assembly {
  position: absolute;
  z-index: 4;
  left: 50%;
  top: 13.5%;
  width: 14px;
  height: 45px;
  transform: translateX(-50%);
  pointer-events: none;
}

.candle-stem {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 8px;
  height: 26px;
  transform: translateX(-50%);
  border-radius: 2px;
  background: linear-gradient(90deg, #fff0b8, #f5c258, #b88319);
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.candle-wick {
  position: absolute;
  bottom: 25px;
  left: 50%;
  width: 2px;
  height: 7px;
  transform: translateX(-50%);
  background: #333;
  border-radius: 1px;
}

.candle-ember {
  position: absolute;
  bottom: 30px;
  left: 50%;
  width: 4px;
  height: 4px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: #ff4500;
  box-shadow: 0 0 8px #ff3300, 0 0 14px #ff6600;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.candle-flame {
  position: absolute;
  bottom: 30px;
  left: 50%;
  width: 14px;
  height: 22px;
  transform: translateX(-50%);
  border-radius: 70% 30% 60% 40%;
  background: radial-gradient(circle at 50% 80%, #ffffff 0%, #ffea00 35%, #ff9900 70%, #ff3300 100%);
  box-shadow: 0 0 22px #ffcb6e, 0 0 10px #ff9900;
  animation: flame 1.1s ease-in-out infinite alternate;
  transform-origin: 50% 90%;
}

/* Flame Extinguish Animation */
.celebration-cake.is-blown .candle-flame {
  animation: flame-extinguish 0.4s ease-out forwards;
}

.celebration-cake.is-blown .candle-ember {
  animation: ember-cooldown 1.6s ease-out forwards;
}

@keyframes flame-extinguish {
  0% { transform: translateX(-50%) scale(1); opacity: 1; }
  35% { transform: translateX(-50%) scale(1.3, 0.7) rotate(-8deg); opacity: 0.9; }
  70% { transform: translateX(-50%) scale(0.4, 1.4) rotate(12deg); opacity: 0.5; }
  100% { transform: translateX(-50%) scale(0) translateY(-10px); opacity: 0; }
}

@keyframes ember-cooldown {
  0% { opacity: 0; }
  15% { opacity: 1; background: #ff5500; box-shadow: 0 0 10px #ff3300, 0 0 16px #ff7700; }
  40% { opacity: 0.9; background: #cc2200; box-shadow: 0 0 6px #aa1100; }
  100% { opacity: 0; background: #222222; box-shadow: none; }
}

/* Multi-particle Smoke Puffs */
.smoke-container {
  position: absolute;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 40px;
  pointer-events: none;
}

.smoke-puff {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(200, 190, 200, 0.7) 0%, rgba(120, 110, 120, 0.2) 60%, transparent 100%);
  opacity: 0;
  transform: translateX(-50%) scale(0.3);
  filter: blur(2px);
}

.celebration-cake.is-blown .smoke-puff--1 {
  animation: smoke-puff-rise 1.6s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards;
}
.celebration-cake.is-blown .smoke-puff--2 {
  animation: smoke-puff-rise 1.8s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards;
}
.celebration-cake.is-blown .smoke-puff--3 {
  animation: smoke-puff-rise 2.0s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards;
}

@keyframes smoke-puff-rise {
  0% { opacity: 0; transform: translateX(-50%) scale(0.3) translateY(0); filter: blur(1px); }
  20% { opacity: 0.75; }
  50% { transform: translateX(calc(-50% + 12px)) scale(1.4) translateY(-25px); filter: blur(4px); }
  100% { opacity: 0; transform: translateX(calc(-50% - 16px)) scale(2.6) translateY(-60px); filter: blur(8px); }
}

/* Cake Glow Aura & Sparkles */
.cake-aura {
  position: absolute;
  inset: -10% -20% -15% -20%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 215, 0, 0.45) 0%, rgba(244, 191, 208, 0.25) 45%, transparent 70%);
  opacity: 0;
  transform: scale(0.7);
  transition: opacity 1.4s ease, transform 1.4s var(--ease-out);
  filter: blur(16px);
  pointer-events: none;
}

.celebration-cake.is-glowing .cake-aura {
  opacity: 1;
  transform: scale(1.08);
  animation: aura-pulse 3.2s ease-in-out infinite alternate;
}

.celebration-cake.is-glowing .cake__image {
  filter: drop-shadow(0 0 22px rgba(255, 215, 0, 0.85)) drop-shadow(0 0 45px rgba(244, 191, 208, 0.6));
  animation: cake-shimmer 3s ease-in-out infinite alternate;
}

@keyframes aura-pulse {
  0% { opacity: 0.85; transform: scale(1.04); filter: blur(14px); }
  100% { opacity: 1; transform: scale(1.15); filter: blur(20px); }
}

@keyframes cake-shimmer {
  0% { filter: drop-shadow(0 0 20px rgba(255, 215, 0, 0.8)) drop-shadow(0 0 40px rgba(244, 191, 208, 0.5)); }
  100% { filter: drop-shadow(0 0 32px rgba(255, 230, 120, 0.95)) drop-shadow(0 0 60px rgba(244, 191, 208, 0.8)); }
}

/* Sparkles Animation */
.cake-sparkles {
  position: absolute;
  inset: -30px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.8s ease 0.3s;
}

.celebration-cake.is-glowing .cake-sparkles {
  opacity: 1;
}

.cake-sparkle {
  position: absolute;
  color: #ffd700;
  font-size: 1.2rem;
  text-shadow: 0 0 8px #fff0b8;
  opacity: 0;
}

.cake-sparkle--1 { top: 10%; left: 15%; animation: sparkle-float 2.4s ease-in-out infinite 0.1s; }
.cake-sparkle--2 { top: 25%; right: 12%; animation: sparkle-float 2.8s ease-in-out infinite 0.4s; }
.cake-sparkle--3 { bottom: 20%; left: 10%; animation: sparkle-float 2.2s ease-in-out infinite 0.7s; }
.cake-sparkle--4 { bottom: 15%; right: 18%; animation: sparkle-float 2.6s ease-in-out infinite 0.2s; }
.cake-sparkle--5 { top: 5%; right: 35%; animation: sparkle-float 3.0s ease-in-out infinite 0.9s; }

@keyframes sparkle-float {
  0% { opacity: 0; transform: translateY(0) scale(0.5) rotate(0deg); }
  50% { opacity: 1; transform: translateY(-12px) scale(1.2) rotate(180deg); }
  100% { opacity: 0; transform: translateY(-24px) scale(0.5) rotate(360deg); }
}
```

### C. JS Logic Integration Diffs (`script.js`)

Modify `blowCandle()` to execute the unified visual sequence:

```javascript
function blowCandle() {
  const button = document.getElementById("blowButton");
  if (button && button.disabled) return;
  if (button) {
    button.disabled = true;
    button.textContent = "Listo ♥";
  }

  const celebrationCake = document.getElementById("celebrationCake");
  const app = document.getElementById("app");

  // 1. Trigger candle flame extinguish & ember/smoke sequence
  if (celebrationCake) {
    celebrationCake.classList.add("is-blown");
  }

  // 2. Global Lights Off darkening overlay transition
  if (app) {
    app.classList.add("is-lights-off");
  }

  // 3. Activate magical cake glow & sparkles after short delay
  setTimeout(() => {
    if (celebrationCake) {
      celebrationCake.classList.add("is-glowing");
    }
  }, 350);

  // 4. Reveal wish fulfilled text banner
  const fulfilledMessage = document.getElementById("wishFulfilled");
  if (fulfilledMessage) {
    fulfilledMessage.hidden = false;
    requestAnimationFrame(() => fulfilledMessage.classList.add("is-visible"));
  }

  // 5. Trigger confetti rain (coordinated with Explorer 3)
  if (typeof launchConfetti === "function") {
    launchConfetti();
  }
}
```

---

## 5. Verification & Test Plan

1. **Candle Extinguish Verification**:
   - Confirm flame shrinks and disappears over ~400ms.
   - Confirm wick ember glows bright orange and fades out over ~1.6s.
   - Confirm 3 smoke puffs rise, drift laterally, blur, and disperse smoothly.

2. **Lights Off Overlay Verification**:
   - Confirm `.lights-off-overlay` fades in smoothly over 1.4s when candle is blown.
   - Confirm background dims to deep romantic midnight tone (`#1a0412`).
   - Confirm cake card `#cakeWish` stays elevated (`z-index: 30`) and sharply visible while background UI dims down.

3. **Magical Cake Glow Verification**:
   - Confirm gold and rose radial aura (`.cake-aura`) expands behind pedestal.
   - Confirm drop-shadow shimmer surrounds cake body.
   - Confirm 5 floating sparkle stars twinkle and float upwards around the cake.

4. **Reduced Motion Verification**:
   - Test with `prefers-reduced-motion: reduce` enabled.
   - Confirm animations transition instantly or with minimal motion without visual glitches.
