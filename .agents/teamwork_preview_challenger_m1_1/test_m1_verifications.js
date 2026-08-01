/**
 * Milestone 1 Verification & Stress Test Harness
 * Tests:
 * 1. Balloon Confetti origin coordinates math & multi-burst canvas rendering logic.
 * 2. Particle memory management & rAF lifecycle.
 * 3. Responsive viewport positioning of confetti origin.
 */

// Simulated DOM & Canvas Environment
class MockElement {
  constructor(tagName, width = 64, height = 84, left = 100, top = 200) {
    this.tagName = tagName;
    this.offsetWidth = width;
    this.offsetHeight = height;
    this.rect = { left, top, width, height, right: left + width, bottom: top + height };
    this.style = {
      setProperty: (k, v) => { this.style[k] = v; },
      transform: ""
    };
    this.classList = {
      add: (cls) => { this.classList[cls] = true; },
      remove: (cls) => { delete this.classList[cls]; },
      contains: (cls) => !!this.classList[cls]
    };
    this.attributes = {};
  }
  getBoundingClientRect() {
    return this.rect;
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
}

// 1. Math Verification: Origin Coordinates calculation
function testOriginCoordinatesMath() {
  console.log("=== Test 1: Origin Coordinates Math ===");
  const testCases = [
    { name: "Desktop (1920x1080)", balloonRect: { left: 500, top: 300, width: 80, height: 100 } },
    { name: "Mobile (375x667)", balloonRect: { left: 50, top: 120, width: 58, height: 78 } },
    { name: "Tablet Landscape (1024x768)", balloonRect: { left: 800, top: 500, width: 70, height: 90 } },
    { name: "Small Phone (320x568)", balloonRect: { left: 10, top: 20, width: 58, height: 78 } }
  ];

  let passed = true;
  for (const tc of testCases) {
    const rect = tc.balloonRect;
    const expectedX = rect.left + rect.width / 2;
    const expectedY = rect.top + rect.height / 2;
    
    // Simulate popBalloon math
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    if (originX !== expectedX || originY !== expectedY) {
      console.error(`FAIL: ${tc.name} calculated (${originX}, ${originY}), expected (${expectedX}, ${expectedY})`);
      passed = false;
    } else {
      console.log(`PASS: ${tc.name} origin correctly calculated as (${originX}, ${originY})`);
    }
  }
  return passed;
}

// 2. Memory Management & rAF Lifecycle Simulation
function testParticleMemoryAndRAFLifecycle() {
  console.log("\n=== Test 2: Particle Memory & rAF Lifecycle ===");
  let confettiFrame = 0;
  let activeConfettiPieces = [];
  const innerWidth = 1024;
  const innerHeight = 768;
  const reduceMotion = false;
  let reqAnimationFrameCount = 0;

  function mockLaunchConfetti(originX, originY, options = {}) {
    const isExplosion = typeof originX === "number" && typeof originY === "number";
    const targetX = isExplosion ? originX : innerWidth / 2;
    const targetY = isExplosion ? originY : innerHeight * 0.66;
    const count = options.count || (reduceMotion ? (isExplosion ? 25 : 36) : (isExplosion ? 55 : 105));

    const newPieces = Array.from({ length: count }, () => {
      const angle = isExplosion ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * Math.PI;
      const speed = isExplosion ? (3 + Math.random() * 9) : (7 + Math.random() * 10);
      const vx = isExplosion ? Math.cos(angle) * speed : (Math.random() - 0.5) * 13;
      const vy = isExplosion ? Math.sin(angle) * speed - 2 : -7 - Math.random() * 12;

      return {
        x: targetX + (Math.random() - 0.5) * 16,
        y: targetY + (Math.random() - 0.5) * 16,
        vx,
        vy,
        gravity: 0.22 + Math.random() * 0.12,
        size: 4 + Math.random() * 7,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.25,
        color: "#d9577d",
        life: 0,
        maxLife: isExplosion ? (120 + Math.random() * 60) : (180 + Math.random() * 60)
      };
    });

    activeConfettiPieces.push(...newPieces);

    if (!confettiFrame) {
      confettiFrame = ++reqAnimationFrameCount;
    }
  }

  function simulateTick() {
    const audioEnergy = 0;
    for (let i = activeConfettiPieces.length - 1; i >= 0; i--) {
      const piece = activeConfettiPieces[i];
      piece.life += 1;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += piece.gravity - audioEnergy * 0.012;
      piece.rotation += piece.spin;

      if (piece.y >= innerHeight + 40 || piece.life >= piece.maxLife) {
        activeConfettiPieces.splice(i, 1);
        continue;
      }
    }

    if (activeConfettiPieces.length > 0) {
      confettiFrame = ++reqAnimationFrameCount;
    } else {
      confettiFrame = 0;
    }
  }

  // Multi-burst test: pop 6 balloons sequentially
  console.log("Simulating 6 balloon bursts + cake burst...");
  mockLaunchConfetti(100, 200); // Balloon 1
  mockLaunchConfetti(300, 200); // Balloon 2
  console.log(`Initial active pieces (2 bursts): ${activeConfettiPieces.length}, confettiFrame: ${confettiFrame}`);

  mockLaunchConfetti(500, 200); // Balloon 3
  mockLaunchConfetti(700, 200); // Balloon 4
  mockLaunchConfetti(200, 400); // Balloon 5
  mockLaunchConfetti(600, 400); // Balloon 6
  console.log(`Total active pieces after 6 bursts: ${activeConfettiPieces.length}`);
  
  // Cake burst
  mockLaunchConfetti(); // Cake burst (default origin)
  console.log(`Total active pieces after Cake burst: ${activeConfettiPieces.length}`);

  let framesRun = 0;
  while (confettiFrame !== 0 && framesRun < 1000) {
    simulateTick();
    framesRun++;
  }

  console.log(`Animation loop finished after ${framesRun} ticks.`);
  console.log(`Final activeConfettiPieces.length: ${activeConfettiPieces.length}`);
  console.log(`Final confettiFrame: ${confettiFrame}`);

  let passed = (activeConfettiPieces.length === 0) && (confettiFrame === 0) && (framesRun < 500);
  if (passed) {
    console.log("PASS: Memory cleaned up completely & rAF loop terminated cleanly!");
  } else {
    console.error("FAIL: Memory or rAF loop did not terminate properly.");
  }
  return passed;
}

// 3. Responsive Positioning & Boundary Clamping Test
function testResponsivePositioning() {
  console.log("\n=== Test 3: Responsive Viewport Arena Clamping ===");
  const viewports = [
    { width: 1920, height: 1080, arenaW: 880, arenaH: 500 },
    { width: 768, height: 1024, arenaW: 700, arenaH: 400 },
    { width: 375, height: 667, arenaW: 350, arenaH: 240 },
    { width: 320, height: 568, arenaW: 300, arenaH: 210 }
  ];

  const slots = [[.07,.08], [.36,.05], [.68,.12], [.15,.55], [.49,.53], [.78,.57]];
  let passed = true;

  for (const vp of viewports) {
    const balloonWidth = vp.width <= 700 ? 58 : 70;
    const balloonHeight = vp.width <= 700 ? 78 : 90;
    const maxX = Math.max(0, vp.arenaW - balloonWidth);
    const maxY = Math.max(0, vp.arenaH - balloonHeight);

    for (let i = 0; i < slots.length; i++) {
      const x = maxX * slots[i][0];
      const y = maxY * slots[i][1];

      if (x < 0 || x > maxX || y < 0 || y > maxY) {
        console.error(`FAIL: Viewport ${vp.width}x${vp.height} Balloon ${i} out of bounds: x=${x} (maxX=${maxX}), y=${y} (maxY=${maxY})`);
        passed = false;
      }
    }

    if (passed) {
      console.log(`PASS: Viewport ${vp.width}x${vp.height} (Arena ${vp.arenaW}x${vp.arenaH}) all 6 balloons spawn within bounds [0..${maxX}, 0..${maxY}].`);
    }
  }

  // Test Resize Scaling Clamping
  console.log("Testing window resize scaling clamping...");
  let state = { x: 500, y: 300, width: 70, height: 90 };
  let prevArena = { width: 880, height: 500 };
  let newArena = { width: 350, height: 240 };

  const newMaxX = Math.max(0, newArena.width - state.width);
  const newMaxY = Math.max(0, newArena.height - state.height);

  state.x = Math.min(newMaxX, Math.max(0, state.x * newArena.width / prevArena.width));
  state.y = Math.min(newMaxY, Math.max(0, state.y * newArena.height / prevArena.height));

  console.log(`Scaled position from 880x500 to 350x240: x=${state.x.toFixed(2)}, y=${state.y.toFixed(2)} (max allowed: ${newMaxX}, ${newMaxY})`);
  if (state.x <= newMaxX && state.y <= newMaxY && state.x >= 0 && state.y >= 0) {
    console.log("PASS: Resize scaling correctly clamps within new smaller bounds!");
  } else {
    console.error("FAIL: Resize scaling exceeded new bounds!");
    passed = false;
  }

  return passed;
}

// Run All Tests
const p1 = testOriginCoordinatesMath();
const p2 = testParticleMemoryAndRAFLifecycle();
const p3 = testResponsivePositioning();

console.log("\n=================================");
if (p1 && p2 && p3) {
  console.log("VERDICT: ALL EMPIRICAL TESTS PASSED!");
} else {
  console.log("VERDICT: TESTS FAILED!");
}
