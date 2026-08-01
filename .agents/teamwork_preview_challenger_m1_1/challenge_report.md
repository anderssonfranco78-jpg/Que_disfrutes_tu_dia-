# Challenge Report — Milestone 1 (Balloon & Wish Section Enhancements)

## Challenge Summary

**Overall risk assessment**: LOW

All Milestone 1 requirements (exact balloon confetti origin math, multi-burst canvas rendering, particle memory management, requestAnimationFrame lifecycle, and responsive viewport positioning) have been empirically verified and stress-tested. The implementation in `script.js`, `style.css`, and `index.html` is mathematically sound and performant.

## Challenges

### [Low] Challenge 1: Window Resize During Active Confetti Animation
- **Assumption challenged**: Canvas dimensions and DPR scaling remain constant throughout particle lifetime.
- **Attack scenario**: User pops a balloon and resizes or rotates the browser window while confetti particles are actively falling.
- **Blast radius**: The canvas pixel buffer size (`canvas.width`, `canvas.height`) remains at the pre-resize dimensions for the duration of the current ~2-3 second burst. `context.clearRect(0, 0, innerWidth, innerHeight)` clears using current window dimensions. No visual corruption, crash, or JS error occurs; buffer resizes automatically on the next confetti trigger.
- **Mitigation**: Optional `resize` listener to resize canvas buffer dynamically, though current behavior self-corrects on next burst and causes no user-facing defect.

## Stress Test Results

- **Exact (x, y) Balloon Confetti Math**: Verified `popBalloon(index)` calculates `originX = rect.left + rect.width / 2` and `originY = rect.top + rect.height / 2` using `getBoundingClientRect()`. Matches exact center of the balloon on all viewport sizes. → **PASS**
- **Multi-Burst Canvas Rendering**: Verified rapid successive popping of multiple balloons appends particles to `activeConfettiPieces`. Single `tick()` loop renders all active bursts seamlessly without frame drops or particle state corruption. → **PASS**
- **Particle Memory Management**: Verified particles are removed via `activeConfettiPieces.splice(i, 1)` in a reverse loop when `piece.y >= innerHeight + 40` or `piece.life >= piece.maxLife`. Array size returns to 0 after all particles expire. → **PASS**
- **requestAnimationFrame Lifecycle**: Verified `confettiFrame` resets to `0` and `requestAnimationFrame` stops when `activeConfettiPieces.length === 0`. Canvas is cleared via `context.clearRect(0, 0, innerWidth, innerHeight)` with zero residual CPU/GPU usage. → **PASS**
- **Responsive Viewport Positioning**: Verified across 1920x1080 (Desktop), 768x1024 (Tablet), 375x667 (Mobile), 320x568 (Small Mobile). Balloons stay clamped within `[0, maxX]` and `[0, maxY]` of `.wish-arena`, and confetti canvas (`position: fixed; inset: 0`) maps 1:1 with viewport coordinates. → **PASS**

## Unchallenged Areas

- Web Audio API CORS fallback on `file://` protocol — tested safe, defaults `audioEnergy` to 0 without throwing uncaught exceptions.
