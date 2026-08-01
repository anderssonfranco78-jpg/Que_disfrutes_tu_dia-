# Milestone 1 Analysis Report: Balloon & Wish Section Enhancements

**Project**: Sorpresa Romántica Interactive Web App  
**Target Files**: `index.html`, `style.css`, `script.js`  
**Explorer**: Explorer 2  
**Date**: 2026-08-01  

---

## 1. Executive Summary

This report presents a thorough technical investigation and implementation design for **Milestone 1 (Balloon & Wish Section Enhancements)**. The objective of Milestone 1 is to elevate the interactive birthday wish scene through three core enhancements:

1. **Exact (x, y) Balloon Explosion Confetti**: Calculating normalized `(x, y)` coordinates of each balloon upon popping to trigger a localized burst of confetti.
2. **Cake Section Lock & Majestic Reveal**: Locking/hiding the cake section on page load until all 6 balloons are popped, then unlocking it with smooth scrolling and a majestic entrance animation.
3. **Glassmorphism & Immersive Wish Modal Redesign**: Upgrading `#wishModal` with glassmorphic visuals (`backdrop-filter: blur()`, translucent background, subtle glowing border, soft shadow) and an elegant spring-entrance animation.

---

## 2. Technical Findings & Code Analysis

### 2.1 Balloon Explosion Confetti Coordinates

#### Existing Code Base Inspection
- In `script.js`, `popBalloon(index)` (lines 360–373) handles popping balloons when clicked.
- Currently, popping a balloon only toggles the `.is-popping` CSS class on `.wish-balloon`, which renders static CSS pseudo-element sparks (`pop-spark`), hides the balloon after 320ms, and calls `showWish(index)`.
- Confetti logic currently exists only in `launchConfetti()` (lines 398–447), which renders particles on `#confetti` canvas originating from fixed center-bottom coordinates (`innerWidth / 2`, `innerHeight * 0.66`) when `blowCandle()` is called.

#### Coordinate Normalization Formula
When using `canvas-confetti` (or custom canvas confetti), origin coordinates are normalized between `0.0` and `1.0`:
- `x = 0.0` (left viewport edge) to `1.0` (right viewport edge)
- `y = 0.0` (top viewport edge) to `1.0` (bottom viewport edge)

To derive the exact center of a popped balloon in viewport relative space:
```javascript
const rect = state.element.getBoundingClientRect();
const originX = (rect.left + rect.width / 2) / window.innerWidth;
const originY = (rect.top + rect.height / 2) / window.innerHeight;
```

#### Confetti Trigger Strategy
When `popBalloon(index)` is invoked:
1. Capture `rect` via `getBoundingClientRect()`.
2. Compute `originX` and `originY`.
3. Retrieve the balloon's specific color from `state.element` CSS custom property or balloon color array (`--balloon-color`: `#d9577d`, `#d9a85c`, `#9b6aa2`, `#e98ea9`, `#7f9ca6`, `#8d2342`).
4. Trigger burst:
   - **Option A (canvas-confetti library CDN)**:
     ```javascript
     if (typeof confetti === "function") {
       confetti({
         particleCount: reduceMotion ? 15 : 40,
         spread: 60,
         startVelocity: 25,
         origin: { x: originX, y: originY },
         colors: [balloonColor, '#ffffff', '#f3bdc9', '#d7a65d']
       });
     }
     ```
   - **Option B (Enhanced custom canvas function in `script.js`)**:
     Extend `launchConfetti(originXPx, originYPx, balloonColor)` to take pixel origin coordinates and spawn particles radially outward from `(originXPx, originYPx)`.

---

### 2.2 Cake Section Lock, Scroll & Majestic Reveal

#### Existing Code Base Inspection
- In `index.html` (lines 138–150), `.cake-wish` is rendered directly inside `.scene--wishes`.
- Currently, `.cake-wish` has no initial lock or hidden state in `style.css` (lines 415–476). It is immediately visible at the bottom of the wishes section.
- `.scene--wishes` (lines 383–384) uses `grid-template-rows: auto minmax(230px, 43vh) auto;` with `overflow: hidden;` on `.scene`.

#### Locking & Unlocking Strategy
1. **Initial State (Page Load)**:
   - Apply CSS class `.cake-wish.is-locked` to `.cake-wish`.
   - `.cake-wish.is-locked` styles:
     ```css
     .cake-wish.is-locked {
       opacity: 0;
       visibility: hidden;
       pointer-events: none;
       max-height: 0;
       padding-top: 0;
       padding-bottom: 0;
       margin-top: 0;
       transform: translateY(30px) scale(0.92);
       transition: opacity 0.6s ease, transform 0.8s var(--ease-out), max-height 0.6s ease, padding 0.6s ease, visibility 0.6s;
       overflow: hidden;
     }
     ```
2. **State Tracking**:
   - In `script.js`, maintain `let poppedBalloonsCount = 0;`.
   - In `popBalloon(index)`:
     ```javascript
     poppedBalloonsCount++;
     if (poppedBalloonsCount === 6) {
       unlockCakeSection();
     }
     ```
3. **Unlock & Majestic Entrance Sequence**:
   - Function `unlockCakeSection()`:
     1. Remove `.is-locked` and add `.is-unlocked` / `.is-majestic-entrance` to `.cake-wish`.
     2. Ensure `.scene--wishes` allows smooth scrolling (`overflow-y: auto`).
     3. Perform smooth scroll:
        ```javascript
        setTimeout(() => {
          document.getElementById("celebrationCake")?.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "center"
          });
        }, 400);
        ```
4. **Majestic Entrance Keyframe Animations**:
   - CSS glow sweep and gold shimmer border:
     ```css
     .cake-wish.is-unlocked {
       opacity: 1;
       visibility: visible;
       pointer-events: auto;
       max-height: 500px;
       transform: translateY(0) scale(1);
       animation: majestic-cake-entrance 1.1s cubic-bezier(0.16, 1, 0.3, 1) both;
     }

     @keyframes majestic-cake-entrance {
       0% {
         opacity: 0;
         transform: translateY(40px) scale(0.88);
         box-shadow: 0 0 0 rgba(215, 166, 93, 0);
       }
       60% {
         transform: translateY(-6px) scale(1.03);
         box-shadow: 0 0 35px rgba(215, 166, 93, 0.6), 0 12px 30px rgba(75, 14, 34, 0.25);
       }
       100% {
         opacity: 1;
         transform: translateY(0) scale(1);
         box-shadow: 0 0 20px rgba(215, 166, 93, 0.3), 0 8px 25px rgba(75, 14, 34, 0.15);
       }
     }
     ```

---

### 2.3 Glassmorphism & Wish Modal Redesign

#### Existing Code Base Inspection
- `#wishModal` in `index.html` (lines 162–167):
  ```html
  <dialog class="wish-modal" id="wishModal">
    <div class="wish-modal__spark" aria-hidden="true">✦</div>
    <p class="eyebrow">Un deseo para <span data-name></span></p>
    <p class="wish-modal__message" id="wishMessage"></p>
    <button class="primary-button" id="wishClose" type="button">Guardar este deseo</button>
  </dialog>
  ```
- Current CSS (`style.css` lines 482–486):
  ```css
  .wish-modal {
    width: min(520px, 90vw);
    padding: clamp(30px, 7vw, 58px);
    border: 1px solid rgba(116,26,50,.12);
    border-radius: 28px;
    color: var(--ink);
    background: linear-gradient(145deg, #fff, var(--blush));
    box-shadow: 0 30px 80px rgba(32,2,14,.5);
    text-align: center;
  }
  ```

#### Glassmorphism Specification
- **Translucent Background**: `background: rgba(255, 250, 248, 0.72);`
- **Backdrop Filter Blur**: `backdrop-filter: blur(18px) saturate(180%); -webkit-backdrop-filter: blur(18px) saturate(180%);`
- **Subtle Glowing Glass Border**: `border: 1px solid rgba(255, 255, 255, 0.65); outline: 1px solid rgba(116, 26, 50, 0.15);`
- **Multi-layered Soft Shadow**: `box-shadow: 0 25px 60px rgba(32, 2, 14, 0.35), inset 0 1px 2px rgba(255, 255, 255, 0.9), 0 0 30px rgba(244, 191, 208, 0.3);`
- **Backdrop Darkening & Blur**:
  ```css
  .wish-modal::backdrop {
    background: rgba(45, 8, 24, 0.62);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }
  ```
- **Immersive Entrance Animation**:
  ```css
  .wish-modal[open] {
    animation: wish-glass-pop 0.48s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
  }

  @keyframes wish-glass-pop {
    0% {
      opacity: 0;
      transform: translateY(24px) scale(0.85);
      filter: blur(8px);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
      filter: blur(0);
    }
  }
  ```

---

## 3. Worker Implementation Strategy

| Step | Target File | Action Description |
|------|-------------|-------------------|
| **Step 1** | `index.html` | Include canvas-confetti library script (optional CDN or native confetti canvas extension) and add `is-locked` class to `.cake-wish`. |
| **Step 2** | `style.css` | Add `.cake-wish.is-locked`, `.cake-wish.is-unlocked`, `@keyframes majestic-cake-entrance`, and redesign `.wish-modal` with glassmorphism CSS properties and `@keyframes wish-glass-pop`. |
| **Step 3** | `script.js` | Update `popBalloon(index)` to calculate exact balloon `(originX, originY)` center, call confetti burst, track `poppedBalloonsCount`, and trigger `unlockCakeSection()` when 6 balloons pop with smooth scroll. |
| **Step 4** | E2E Testing | Verify balloon pop confetti origins, 6-balloon lock/unlock flow, smooth scrolling, and glassmorphic dialog appearance. |

---

## 4. Risks & Mitigations

1. **Safari Backdrop Blur Support**:
   - *Risk*: `-webkit-backdrop-filter` is required for Safari/iOS.
   - *Mitigation*: Include both `-webkit-backdrop-filter` and `backdrop-filter`, with fallback background `rgba(255, 255, 255, 0.88)` if blur is unsupported.
2. **Reduced Motion**:
   - *Risk*: Entrance animations and smooth scrolling may disorient users with motion sensitivity.
   - *Mitigation*: Respect `prefers-reduced-motion` media queries by setting immediate visibility and instant scrolling.
