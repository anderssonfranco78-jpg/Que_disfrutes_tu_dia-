# Milestone 1: Technical Analysis & Implementation Strategy

## Overview
This document provides a detailed code analysis and step-by-step implementation strategy for **Milestone 1 (Balloon & Wish Section Enhancements)** of the *Sorpresa Romántica* project.

---

## 1. Scope Item 1: Balloon Explosion Confetti at Exact (x, y) Coordinates

### Current Codebase State
- **`index.html` (lines 130-137)**: Contains 6 balloon elements `<button class="balloons wish-balloon wish-balloon--1" data-wish-index="0">...` inside `#wishArena`.
- **`script.js` (lines 13, 240-253, 360-373, 398-447, 475-477)**:
  - Line 13: `const wishElements = [...document.querySelectorAll(".wish-balloon")];`
  - Lines 240-253: `createBalloonStates()` tracks array `balloonStates` containing position `x, y`, velocities `vx, vy`, and state `popped`.
  - Lines 360-373: `popBalloon(index)` marks balloon popped, applies CSS class `is-popping`, and triggers `showWish(index)`.
  - Lines 398-447: `launchConfetti()` currently spawns particles from canvas center-bottom (`x: innerWidth / 2`, `y: innerHeight * 0.66`). Calls `cancelAnimationFrame(confettiFrame)` and replaces the single `pieces` array, preventing overlapping confetti bursts.
  - Lines 475-477: Click event listeners on each `.wish-balloon`.

### Exact File & Code Changes Needed
1. **`script.js`**:
   - **Refactor Confetti System**: Convert `pieces` array into a global persistent array `activeConfettiPieces = []` so multiple bursts (balloon popping repeatedly or candle blowing) layer seamlessly without canceling existing active particles.
   - **Update `launchConfetti(originX, originY, options)`**:
     - Accept optional parameter `originX` and `originY` (defaulting to screen center if omitted).
     - Accept custom palette/color override (e.g. popped balloon color `--balloon-color` + gold/white accents).
     - Generate radial burst particles (`vx = (Math.random() - 0.5) * 14`, `vy = (Math.random() - 0.5) * 14 - 3`).
   - **Update `popBalloon(index, event)`**:
     - Calculate center coordinates of popped balloon using `state.element.getBoundingClientRect()`:
       ```javascript
       const rect = state.element.getBoundingClientRect();
       const originX = rect.left + rect.width / 2;
       const originY = rect.top + rect.height / 2;
       ```
     - Extract balloon color: `const balloonColor = getComputedStyle(state.element).getPropertyValue('--balloon-color').trim() || '#d9577d';`
     - Call `launchConfetti(originX, originY, { colors: [balloonColor, '#d7a65d', '#fff3f6'] });` right when popped.

---

## 2. Scope Item 2: Hide/Lock Cake Section until 6 Balloons are Popped + Smooth Scroll & Majestic Entrance Animation

### Current Codebase State
- **`index.html` (lines 138-149)**: Contains `<div class="cake-wish">` with `#celebrationCake` and `.cake-wish__copy`.
- **`style.css` (lines 415-476)**: `.cake-wish` is styled as a flex container visible from page load.
- **`script.js` (lines 360-373)**: `popBalloon(index)` handles popping individual balloons but does not track overall completion (6 balloons popped).

### Exact File & Code Changes Needed
1. **`index.html` (line 138)**:
   - Add initial locked state class: `<div class="cake-wish is-locked" id="cakeWish">`.
2. **`style.css`**:
   - Define `.cake-wish.is-locked`:
     ```css
     .cake-wish.is-locked {
       display: none;
       opacity: 0;
       transform: translateY(40px) scale(0.92);
       pointer-events: none;
     }
     ```
   - Define `.cake-wish.is-unlocked` with a majestic entrance keyframe:
     ```css
     .cake-wish.is-unlocked {
       display: flex;
       animation: cake-majestic-entrance 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
     }
     @keyframes cake-majestic-entrance {
       0% {
         opacity: 0;
         transform: translateY(50px) scale(0.82);
         filter: blur(10px);
         box-shadow: 0 0 0 rgba(215, 166, 93, 0);
       }
       60% {
         opacity: 1;
         transform: translateY(-8px) scale(1.04);
         filter: blur(0);
         box-shadow: 0 0 35px rgba(215, 166, 93, 0.5);
       }
       100% {
         opacity: 1;
         transform: translateY(0) scale(1);
         box-shadow: 0 14px 28px rgba(55,10,29,.22);
       }
     }
     ```
3. **`script.js`**:
   - Track popped count in `popBalloon(index)`:
     ```javascript
     const totalPopped = balloonStates.filter(b => b.popped).length;
     if (totalPopped === 6) {
       unlockCakeSection();
     }
     ```
   - Implementation of `unlockCakeSection()`:
     ```javascript
     function unlockCakeSection() {
       const cakeWish = document.getElementById("cakeWish") || document.querySelector(".cake-wish");
       if (!cakeWish || !cakeWish.classList.contains("is-locked")) return;
       cakeWish.classList.remove("is-locked");
       cakeWish.classList.add("is-unlocked");
       setTimeout(() => {
         cakeWish.scrollIntoView({ behavior: "smooth", block: "center" });
       }, 350);
     }
     ```

---

## 3. Scope Item 3: Redesign `wish-modal` with Glassmorphism & Immersive Entrance Animation

### Current Codebase State
- **`index.html` (lines 162-167)**:
  ```html
  <dialog class="wish-modal" id="wishModal">
    <div class="wish-modal__spark" aria-hidden="true">✦</div>
    <p class="eyebrow">Un deseo para <span data-name></span></p>
    <p class="wish-modal__message" id="wishMessage"></p>
    <button class="primary-button" id="wishClose" type="button">Guardar este deseo</button>
  </dialog>
  ```
- **`style.css` (lines 482-486, 500)**:
  - Opaque solid gradient background: `background: linear-gradient(145deg, #fff, var(--blush))`.
  - Simple backdrop blur (`backdrop-filter: blur(5px)`).
  - Basic entrance animation `modal-in` (translateY 18px).

### Exact File & Code Changes Needed
1. **`style.css`**:
   - Redesign `.wish-modal` with true Glassmorphism:
     ```css
     .wish-modal {
       width: min(520px, 90vw);
       padding: clamp(32px, 7vw, 52px);
       border: 1px solid rgba(255, 255, 255, 0.45);
       border-radius: 32px;
       color: #ffffff;
       background: linear-gradient(135deg, rgba(116, 26, 50, 0.68), rgba(75, 14, 34, 0.82));
       box-shadow: 0 25px 60px rgba(32, 2, 14, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.4);
       backdrop-filter: blur(18px) saturate(180%);
       -webkit-backdrop-filter: blur(18px) saturate(180%);
       text-align: center;
       overflow: hidden;
     }
     .wish-modal::backdrop {
       background: rgba(20, 2, 10, 0.68);
       backdrop-filter: blur(8px);
       -webkit-backdrop-filter: blur(8px);
     }
     .wish-modal .eyebrow {
       color: var(--rose);
       text-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
     }
     .wish-modal__message {
       color: #fffaf8;
       text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
     }
     .wish-modal__spark {
       color: var(--gold);
       font-size: 2.8rem;
       animation: spark-shine 2s infinite ease-in-out;
     }
     @keyframes spark-shine {
       0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.9; }
       50% { transform: scale(1.2) rotate(15deg); opacity: 1; filter: drop-shadow(0 0 8px #d7a65d); }
     }
     ```
   - Upgrade entrance animation:
     ```css
     .wish-modal[open] {
       animation: glass-modal-entrance 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
     }
     @keyframes glass-modal-entrance {
       0% {
         opacity: 0;
         transform: scale(0.78) translateY(35px) rotate(-2deg);
         filter: blur(12px);
       }
       100% {
         opacity: 1;
         transform: scale(1) translateY(0) rotate(0deg);
         filter: blur(0);
       }
     }
     ```

---

## 4. Step-by-Step Implementation Strategy for Worker

1. **Step 1: HTML Class Setup (`index.html`)**
   - Update line 138: add class `is-locked` to `<div class="cake-wish">`.

2. **Step 2: CSS Enhancements (`style.css`)**
   - Add `.cake-wish.is-locked` and `.cake-wish.is-unlocked` styling with `@keyframes cake-majestic-entrance`.
   - Update `.wish-modal`, `.wish-modal::backdrop`, `.wish-modal__spark`, `.wish-modal .eyebrow`, `.wish-modal__message`, and `@keyframes glass-modal-entrance`.

3. **Step 3: Confetti Refactoring & Balloon (x,y) Explosions (`script.js`)**
   - Refactor `launchConfetti()` to support persistent particle queue `activeConfettiPieces` and optional `(originX, originY)` coordinates + color options.
   - Update `popBalloon(index)` to extract `getBoundingClientRect()` of balloon element and call `launchConfetti(originX, originY, { colors: [balloonColor, ... ] })`.

4. **Step 4: Cake Reveal & Smooth Scroll (`script.js`)**
   - Add completion check (`balloonStates.filter(b => b.popped).length === 6`) inside `popBalloon(index)`.
   - Add `unlockCakeSection()` function to remove `.is-locked`, add `.is-unlocked`, and perform `scrollIntoView({ behavior: 'smooth', block: 'center' })`.

5. **Step 5: Verification & Quality Check**
   - Verify confetti spawns directly at popped balloon coordinates.
   - Verify cake section remains hidden until balloon 6 pops.
   - Verify 6th balloon popping unlocks cake section and triggers smooth scroll + majestic reveal animation.
   - Verify modal appearance features glassmorphic blur, translucent contrast, and spring entrance animation.
