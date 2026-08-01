# Changes Summary — Milestone 1 (Balloon & Wish Section Enhancements)

## 1. Modified Files Overview

| File Path | Description of Changes |
|-----------|------------------------|
| `index.html` | Added `.is-locked` class and `id="cakeWish"` to `<div class="cake-wish">` so the cake section is initially hidden on page load until all 6 balloons are popped. |
| `style.css` | Defined `.cake-wish.is-locked` and `.cake-wish.is-unlocked`, `@keyframes majestic-cake-entrance` with glowing aura, gentle scale bounce, and shimmer effect; redesigned `#wishModal` and `.wish-modal` with glassmorphic styles (`backdrop-filter: blur(20px) saturate(180%)`, `-webkit-backdrop-filter`, translucent background `rgba(255, 240, 245, 0.78)`, border, multi-layer shadow, `border-radius: 24px`); added entrance keyframes `@keyframes wish-glass-pop` applied to `#wishModal[open]`. |
| `script.js` | Refactored confetti engine to use shared particle array (`activeConfettiPieces`) supporting concurrent multi-burst emissions without clearing active particles; implemented exact balloon center `(originX, originY)` coordinate extraction via `getBoundingClientRect()` with accent-matched color palettes; implemented balloon popping count tracking, unlocking `.cake-wish` upon popping all 6 balloons, applying `.is-unlocked`, triggering `scrollIntoView({ behavior: 'smooth', block: 'center' })`, and launching a celebration burst. |

---

## 2. Detailed Technical Modification Record

### 2.1 `index.html`
- **Line 138**: Updated `<div class="cake-wish">` to `<div class="cake-wish is-locked" id="cakeWish">`.

### 2.2 `style.css`
- **`.cake-wish.is-locked`**: Set `display: none; opacity: 0; pointer-events: none; visibility: hidden; transition: all 0.8s ease;`.
- **`.cake-wish.is-unlocked`**: Set `display: flex; opacity: 1; pointer-events: auto; visibility: visible; animation: majestic-cake-entrance 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;`.
- **`@keyframes majestic-cake-entrance`**: Added keyframes with initial scale-down (`scale(0.85)`), blur (`8px`), upward bounce (`scale(1.04)`), glowing aura (`box-shadow`), and clean final scale (`scale(1)`).
- **`.scene--wishes.has-unlocked-cake`**: Added `overflow-y: auto; align-content: start;` to allow seamless smooth scrolling when the cake unlocks.
- **`#wishModal, .wish-modal`**:
  - `backdrop-filter: blur(20px) saturate(180%);`
  - `-webkit-backdrop-filter: blur(20px) saturate(180%);`
  - `background: rgba(255, 240, 245, 0.78);`
  - `border: 1px solid rgba(255, 255, 255, 0.65);`
  - `box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15), inset 0 0 15px rgba(255, 255, 255, 0.4);`
  - `border-radius: 24px;`
- **`@keyframes wish-glass-pop`**: Added fluid spring scaling (`scale(0.82) -> scale(1)`), blur reduction (`10px -> 0`), and fade-in applied to `#wishModal[open]`.

### 2.3 `script.js`
- **Global particle array**: Added `activeConfettiPieces = []` to hold all in-flight confetti particles across multiple balloon pops and celebration triggers.
- **`launchConfetti(originX, originY, options)`**:
  - Refactored to accept optional pixel coordinates `originX`, `originY` and custom color array `options.colors`.
  - Appends new radial burst particles into `activeConfettiPieces` without clearing existing active particles.
  - Maintains single requestAnimationFrame loop that cleans up expired particles when `activeConfettiPieces.length === 0`.
- **`popBalloon(index)`**:
  - Calculated exact balloon center coordinates: `const rect = state.element.getBoundingClientRect(); const originX = rect.left + rect.width / 2; const originY = rect.top + rect.height / 2;`.
  - Extracted `--balloon-color` and passed it as primary confetti color to `launchConfetti`.
  - Tracked popped balloons count (`totalPopped === 6`) and invoked `unlockCakeSection()`.
- **`unlockCakeSection()`**:
  - Removes `.is-locked` and adds `.is-unlocked` to `#cakeWish`.
  - Adds `.has-unlocked-cake` to `.scene--wishes`.
  - Triggers `scrollIntoView({ behavior: 'smooth', block: 'center' })` and fires a celebration confetti burst.
