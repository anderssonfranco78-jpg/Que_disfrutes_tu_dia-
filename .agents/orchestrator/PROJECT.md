# Project: Sorpresa Romántica Interactive WOW Enhancements

## Architecture
HTML/CSS/JavaScript single-page surprise web app featuring:
- `index.html`: DOM layout, section containers (globos, pastel, modal).
- `style.css`: Visual styling, glassmorphism CSS, animations, lighting, dark mode / lights off overlays.
- `script.js`: Interactive logic, canvas confetti, Web Audio API microphone blow detection, smooth scroll, modal popups, step unlocking.
- `config.js`: Configuration parameters for wishes, text, timing.

## Code Layout
- `index.html` — Main HTML document
- `style.css` — Stylesheet
- `script.js` — Client side logic
- `config.js` — User data / config
- `assets/` — Images, audio assets

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | M1: Balloon/Wishes Enhancements | Confetti at (x,y), hidden cake section until 6 popped, smooth scroll + majestic reveal on 6th, glassmorphism modal redesign | none | DONE |
| 2 | M2: Cake/Candle Enhancements | Web Audio API blow detection with mic + fallback button, lights off global darkening, glowing cake, epic confetti rain | M1 | DONE |
| 3 | M3: E2E Verification & Polish | E2E integration verification, fallback testing, responsive styling, final quality check | M1, M2 | DONE |

## Interface Contracts
### Balloon ↔ Cake Section
- Popping balloon fires confetti at exact `(x, y)` coordinates of element bounding box / event coordinates.
- Popping count tracked up to 6.
- Cake section has CSS class / style locking it hidden initially (`display: none` or opacity/pointer-events lock).
- When 6th balloon pops: unlock cake section, trigger majestic entrance animation, `scrollIntoView({ behavior: 'smooth' })`.

### Cake Audio ↔ Visuals
- Web Audio API `navigator.mediaDevices.getUserMedia({ audio: true })` feeds `AudioContext` + `AnalyserNode`.
- Audio level threshold triggers candle extinguish function.
- Discrete fallback button triggers same extinguish function.
- Extinguish function: turns off candle flame animation, adds global dark overlay class (`lights-off`), adds cake glow class, triggers dense canvas confetti burst.
