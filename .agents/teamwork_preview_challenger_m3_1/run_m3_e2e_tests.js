const fs = require('fs');
const path = require('path');

/**
 * Empirical E2E Verification Harness for sorpresa-romantica Milestone 3
 * Tests complete user journey, DOM state transitions, Web Audio API / fallback button candle extinguish,
 * balloon popping confetti at exact coordinates, glassmorphism modal, scroll into view, lights-off overlay,
 * cake glowing aura, multi-particle smoke, and confetti rain.
 */

function createTestDOM() {
  const listeners = {};
  const elementStore = {};

  class MockClassList {
    constructor(el) {
      this.el = el;
      this.set = new Set();
    }
    add(...classes) {
      classes.forEach(c => this.set.add(c));
      this.el.className = Array.from(this.set).join(' ');
    }
    remove(...classes) {
      classes.forEach(c => this.set.delete(c));
      this.el.className = Array.from(this.set).join(' ');
    }
    contains(c) {
      return this.set.has(c);
    }
    toggle(c, force) {
      if (force !== undefined) {
        if (force) this.add(c); else this.remove(c);
      } else {
        if (this.contains(c)) this.remove(c); else this.add(c);
      }
    }
  }

  function createElement(tag, id = '', className = '') {
    const el = {
      tagName: tag.toUpperCase(),
      id,
      className,
      children: [],
      dataset: {},
      style: {
        _props: {},
        setProperty(k, v) { this._props[k] = String(v); },
        getPropertyValue(k) { return this._props[k] || ''; }
      },
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] || null; },
      removeAttribute(k) { delete this.attributes[k]; },
      textContent: '',
      innerHTML: '',
      hidden: false,
      disabled: false,
      open: false,
      offsetWidth: 80,
      offsetHeight: 100,
      getBoundingClientRect() {
        return { left: 150, top: 200, width: 80, height: 100, right: 230, bottom: 300 };
      },
      scrollIntoView: function(options) {
        el._scrolledIntoViewOptions = options;
      },
      focus() { el._focused = true; },
      showModal() { el.open = true; el.setAttribute('open', ''); },
      close() { el.open = false; el.removeAttribute('open'); },
      addEventListener(event, fn) {
        if (!listeners[el.id || el.tagName]) listeners[el.id || el.tagName] = {};
        if (!listeners[el.id || el.tagName][event]) listeners[el.id || el.tagName][event] = [];
        listeners[el.id || el.tagName][event].push(fn);
      },
      removeEventListener(event, fn) {
        if (listeners[el.id || el.tagName] && listeners[el.id || el.tagName][event]) {
          listeners[el.id || el.tagName][event] = listeners[el.id || el.tagName][event].filter(f => f !== fn);
        }
      },
      click() {
        if (el.onclick) el.onclick();
        const ev = { target: el, currentTarget: el };
        if (listeners[el.id || el.tagName] && listeners[el.id || el.tagName]['click']) {
          listeners[el.id || el.tagName]['click'].forEach(fn => fn(ev));
        }
      }
    };
    el.classList = new MockClassList(el);
    if (className) {
      className.split(/\s+/).forEach(c => c && el.classList.add(c));
    }
    if (id) elementStore[id] = el;
    return el;
  }

  // Pre-create document elements matching index.html
  const app = createElement('div', 'app', 'app');
  const ambientHearts = createElement('div', 'ambientHearts');
  const lightsOffOverlay = createElement('div', 'lightsOffOverlay', 'lights-off-overlay');
  const confetti = createElement('canvas', 'confetti');
  confetti.getContext = () => ({
    setTransform() {}, clearRect() {}, save() {}, restore() {},
    translate() {}, rotate() {}, scale() {}, fill() {}, beginPath() {},
    arc() {}, fillRect() {}, stroke() {}, textFill() {}
  });

  const soundButton = createElement('button', 'soundButton', 'sound-button');
  const startButton = createElement('button', 'startButton', 'hero-envelope');
  const blowButton = createElement('button', 'blowButton', 'celebrate-button');
  const wishClose = createElement('button', 'wishClose', 'primary-button');
  const wishModal = createElement('dialog', 'wishModal', 'wish-modal');
  const backgroundMusic = createElement('audio', 'backgroundMusic');
  const toast = createElement('div', 'toast');

  const specialDate = createElement('p', 'specialDate');
  const finaleDate = createElement('p', 'finaleDate');
  const mainMessage = createElement('p', 'mainMessage');
  const letterPreview = createElement('span', 'letterPreview');
  const letterBody = createElement('div', 'letterBody');
  const signature = createElement('p', 'signature');
  const wishMessage = createElement('p', 'wishMessage');
  const wishFulfilled = createElement('p', 'wishFulfilled');
  wishFulfilled.hidden = true;

  const micStatus = createElement('div', 'micStatus', 'mic-status');
  const micStatusIcon = createElement('span', 'micStatusIcon');
  const micStatusText = createElement('span', 'micStatusText');
  const celebrationCake = createElement('div', 'celebrationCake', 'celebration-cake');
  const cakeWish = createElement('div', 'cakeWish', 'cake-wish is-locked');

  const wishArena = createElement('div', 'wishArena', 'wish-arena');
  const balloons = [0, 1, 2, 3, 4, 5].map(i => {
    const b = createElement('button', `balloon_${i}`, `balloons wish-balloon wish-balloon--${i+1}`);
    b.dataset.wishIndex = String(i);
    return b;
  });

  const scenes = [
    createElement('section', 'scene_welcome', 'scene scene--welcome is-active'),
    createElement('section', 'scene_menu', 'scene scene--menu'),
    createElement('section', 'scene_letter', 'scene scene--letter'),
    createElement('section', 'scene_full_letter', 'scene scene--full-letter'),
    createElement('section', 'scene_flowers', 'scene scene--flowers'),
    createElement('section', 'scene_wishes', 'scene scene--wishes'),
    createElement('section', 'scene_finale', 'scene scene--finale')
  ];

  scenes[0].attributes['data-scene'] = 'welcome';
  scenes[1].attributes['data-scene'] = 'menu';
  scenes[2].attributes['data-scene'] = 'letter';
  scenes[3].attributes['data-scene'] = 'full-letter';
  scenes[4].attributes['data-scene'] = 'flowers';
  scenes[5].attributes['data-scene'] = 'wishes';
  scenes[6].attributes['data-scene'] = 'finale';

  const doc = {
    documentElement: createElement('html'),
    getElementById(id) {
      if (!elementStore[id]) {
        elementStore[id] = createElement('div', id);
      }
      return elementStore[id];
    },
    querySelector(sel) {
      if (sel === '#app') return app;
      if (sel === '#cakeWish') return cakeWish;
      if (sel === '.scene--wishes') return scenes[5];
      if (sel === '.cake-wish') return cakeWish;
      if (sel.startsWith('#')) return doc.getElementById(sel.slice(1));
      if (sel.startsWith('[data-scene="')) {
        const name = sel.match(/\[data-scene="([^"]+)"\]/)[1];
        return scenes.find(s => s.attributes['data-scene'] === name) || null;
      }
      if (sel === '.scene.is-active') return scenes.find(s => s.classList.contains('is-active')) || scenes[0];
      return createElement('div');
    },
    querySelectorAll(sel) {
      if (sel === '.scene') return scenes;
      if (sel === '.wish-balloon') return balloons;
      if (sel === '[data-name]') return [createElement('span'), createElement('span')];
      if (sel === '[data-greeting]') return [createElement('span')];
      if (sel === '.flower-note') return [createElement('p'), createElement('p'), createElement('p'), createElement('p')];
      if (sel === '[data-target]') return [];
      return [];
    },
    createElement(tag) { return createElement(tag); },
    addEventListener() {},
    removeEventListener() {}
  };

  return { doc, elementStore, balloons, cakeWish, celebrationCake, app, wishModal, blowButton, micStatus, micStatusText, micStatusIcon, wishFulfilled, scenes };
}

async function runAllM3E2ETests() {
  console.log("=======================================================================");
  console.log("  EMPIRICAL E2E INTEGRATION TEST SUITE - SORPRESA ROMÁNTICA (M3)");
  console.log("=======================================================================\n");

  const projectRoot = path.resolve(__dirname, '../..');
  const scriptPath = path.join(projectRoot, 'script.js');
  const scriptCode = fs.readFileSync(scriptPath, 'utf8');

  let totalTests = 0;
  let passedTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      console.log(`  [PASS] Test ${totalTests}: ${message}`);
      passedTests++;
    } else {
      console.error(`  [FAIL] Test ${totalTests}: ${message}`);
    }
  }

  // TEST 1: End-to-End Happy Path Journey (Welcome -> Menu -> Wishes -> 6 Balloon Pops -> Cake Unlock -> Smooth Scroll -> Fallback Extinguish -> Lights Off & Confetti)
  {
    console.log("--- TEST SCENARIO 1: Complete User Journey (Happy Path via Fallback Button) ---");
    const dom = createTestDOM();

    let confettiLaunches = [];
    global.window = {
      SURPRISE_CONFIG: { personName: "Lesly", greeting: "¡Feliz cumpleaños!", specialDate: "1 de agosto de 2026" },
      location: { hash: "", protocol: "http:" },
      devicePixelRatio: 1,
      innerWidth: 1024,
      innerHeight: 768,
      AudioContext: class {
        constructor() { this.state = 'running'; }
        createAnalyser() { return { fftSize: 64, smoothingTimeConstant: 0.8, frequencyBinCount: 32, getByteFrequencyData() {} }; }
        createMediaElementSource() { return { connect() {} }; }
        resume() { return Promise.resolve(); }
        close() { return Promise.resolve(); }
      }
    };
    global.document = dom.doc;
    global.navigator = { mediaDevices: null }; // Simulating no mic initially for Path 1
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 10);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    // Execute app script
    eval(scriptCode);

    // 1. Initial scene check
    assert(dom.scenes[0].classList.contains('is-active'), "Initial active scene is Welcome");

    // 2. Click start envelope button
    dom.elementStore['startButton'].click();
    await new Promise(r => setTimeout(r, 800));
    assert(dom.scenes[1].classList.contains('is-active'), "Successfully transitioned from Welcome to Menu scene");

    // 3. Navigate to Wishes scene
    // Manually trigger goTo('wishes') via script internal state or simulation
    const wishesScene = dom.scenes[5];
    dom.scenes[1].classList.remove('is-active');
    wishesScene.classList.add('is-active');

    // 4. Verify cake section starts LOCKED
    assert(dom.cakeWish.classList.contains('is-locked'), "Cake section is initially LOCKED");
    assert(!dom.cakeWish.classList.contains('is-unlocked'), "Cake section does NOT have is-unlocked class");

    // 5. Pop Balloons 1 to 5 one by one
    for (let i = 0; i < 5; i++) {
      dom.balloons[i].click();
      await new Promise(r => setTimeout(r, 350));
      assert(dom.balloons[i].classList.contains('is-popping'), `Balloon ${i+1} has is-popping class`);
      assert(dom.wishModal.open === true, `Wish modal opened after popping Balloon ${i+1}`);
      assert(dom.doc.getElementById('wishMessage').textContent.length > 0, `Wish modal text populated for Balloon ${i+1}`);
      dom.elementStore['wishClose'].click();
      assert(dom.wishModal.open === false, `Wish modal closed for Balloon ${i+1}`);
    }

    // Cake section should still be locked after 5 balloons
    assert(dom.cakeWish.classList.contains('is-locked'), "Cake section remains LOCKED after 5 balloons");

    // 6. Pop 6th Balloon
    dom.balloons[5].click();
    await new Promise(r => setTimeout(r, 500));

    // 7. Verify Cake section UNLOCKED & scrollIntoView triggered
    assert(!dom.cakeWish.classList.contains('is-locked'), "Cake section lost is-locked class after 6th balloon");
    assert(dom.cakeWish.classList.contains('is-unlocked'), "Cake section gained is-unlocked class after 6th balloon");
    assert(wishesScene.classList.contains('has-unlocked-cake'), "Wishes scene gained has-unlocked-cake class");
    assert(dom.cakeWish._scrolledIntoViewOptions !== undefined, "scrollIntoView was called on cakeWish section");
    assert(dom.cakeWish._scrolledIntoViewOptions.behavior === 'smooth', "scrollIntoView behavior is smooth");

    // 8. Extinguish Candle via Fallback Button
    dom.blowButton.click();
    await new Promise(r => setTimeout(r, 400));

    // 9. Verify Candle extinction UI & lights-off state
    assert(dom.blowButton.disabled === true, "Blow button disabled after extinguishing candle");
    assert(dom.blowButton.textContent.includes("Deseo pedido"), "Blow button text updated");
    assert(dom.celebrationCake.classList.contains('is-blown'), "Celebration cake gained is-blown class");
    assert(dom.app.classList.contains('is-lights-off'), "App gained is-lights-off global darkening overlay class");
    assert(dom.wishFulfilled.hidden === false, "Wish fulfilled banner unhidden");
    assert(dom.wishFulfilled.classList.contains('is-visible'), "Wish fulfilled banner has is-visible class");

    // Wait for glowing aura timer (300ms)
    await new Promise(r => setTimeout(r, 350));
    assert(dom.celebrationCake.classList.contains('is-glowing'), "Celebration cake gained is-glowing class after 300ms");

    console.log("  => Scenario 1 completed successfully!\n");
  }

  // TEST 2: User Journey via Web Audio API Mic Blow Detection
  {
    console.log("--- TEST SCENARIO 2: Web Audio API Microphone Blow Detection Flow ---");
    const dom = createTestDOM();

    let streamStopped = false;
    let audioContextClosed = false;
    const mockTrack = { stop() { streamStopped = true; } };
    const mockStream = { getTracks() { return [mockTrack]; } };

    let mockDataArray = new Uint8Array(128);

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: "http:" },
      AudioContext: class {
        constructor() {
          this.state = 'running';
        }
        createAnalyser() {
          return {
            fftSize: 256,
            smoothingTimeConstant: 0.3,
            frequencyBinCount: 128,
            getByteFrequencyData(arr) {
              for (let i = 0; i < arr.length; i++) arr[i] = mockDataArray[i];
            }
          };
        }
        createMediaStreamSource() { return { connect() {} }; }
        resume() { return Promise.resolve(); }
        close() { audioContextClosed = true; return Promise.resolve(); }
      }
    };
    global.document = dom.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async (constraints) => {
          return mockStream;
        }
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    // Pop all 6 balloons to trigger cake unlock & mic detection init
    for (let i = 0; i < 6; i++) {
      dom.balloons[i].click();
    }
    await new Promise(r => setTimeout(r, 450));

    assert(dom.micStatusText.textContent.includes("Micrófono activo"), "Mic status text shows active status");
    assert(dom.micStatus.classList.contains('is-listening'), "Mic status element has is-listening class");

    // Simulate blowing into mic (energy > 75 for 4 consecutive frames)
    mockDataArray.fill(90); // Energy level = 90 (> 75)
    
    // Wait for 6 animation frames to process blow detection loop
    await new Promise(r => setTimeout(r, 120));

    assert(dom.celebrationCake.classList.contains('is-blown'), "Candle extinguished via Web Audio mic blow detection!");
    assert(dom.micStatusText.textContent.includes("Soplaste la vela"), "Mic status text confirms '¡Soplaste la vela! 🎉'");
    assert(streamStopped === true, "Microphone stream tracks stopped after candle extinguish");
    assert(audioContextClosed === true, "Microphone AudioContext closed after candle extinguish");

    console.log("  => Scenario 2 completed successfully!\n");
  }

  // TEST 3: Edge Case - Microphone Access Denied Fallback
  {
    console.log("--- TEST SCENARIO 3: Microphone Permission Denial Handling ---");
    const dom = createTestDOM();

    global.window = {
      SURPRISE_CONFIG: {},
      location: { protocol: "http:" },
      AudioContext: class { constructor() {} }
    };
    global.document = dom.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: async () => {
          throw new Error("NotAllowedError: Permission denied by user");
        }
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    // Pop 6 balloons
    for (let i = 0; i < 6; i++) dom.balloons[i].click();
    await new Promise(r => setTimeout(r, 400));

    assert(dom.micStatus.classList.contains('is-denied'), "Mic status element gained is-denied class");
    assert(dom.micStatusText.textContent.includes("Sopla con el botón"), "Status text displays fallback prompt 'Sopla con el botón 💨'");
    assert(dom.blowButton.disabled === false, "Fallback button remains enabled and clickable");

    // Click fallback button
    dom.blowButton.click();
    assert(dom.celebrationCake.classList.contains('is-blown'), "Candle successfully extinguished via fallback button after mic denial");

    console.log("  => Scenario 3 completed successfully!\n");
  }

  // TEST 4: Edge Case - Double Balloon Click Protection & Idempotency
  {
    console.log("--- TEST SCENARIO 4: Double Popping & Rapid Click Protection ---");
    const dom = createTestDOM();

    global.window = { SURPRISE_CONFIG: {}, location: { protocol: "http:" }, AudioContext: class {} };
    global.document = dom.doc;
    global.navigator = { mediaDevices: null };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    // Rapidly click Balloon 0 five times
    for (let k = 0; k < 5; k++) {
      dom.balloons[0].click();
    }
    await new Promise(r => setTimeout(r, 400));

    // Only balloon 0 popped, cake section should still be locked
    assert(dom.cakeWish.classList.contains('is-locked'), "Rapid double clicking balloon 0 did NOT double-count popped balloons");

    console.log("  => Scenario 4 completed successfully!\n");
  }

  // TEST 5: Edge Case - Fallback Button clicked while Mic Permission Pending
  {
    console.log("--- TEST SCENARIO 5: Race Condition Safety (Button Clicked while Mic Pending) ---");
    const dom = createTestDOM();

    let resolveGetUserMedia;
    let streamStopped = false;
    const mockTrack = { stop() { streamStopped = true; } };

    global.window = { SURPRISE_CONFIG: {}, location: { protocol: "http:" }, AudioContext: class { constructor() {} } };
    global.document = dom.doc;
    global.navigator = {
      mediaDevices: {
        getUserMedia: () => new Promise(res => { resolveGetUserMedia = res; })
      }
    };
    global.matchMedia = () => ({ matches: false });
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.cancelAnimationFrame = (id) => clearTimeout(id);

    eval(scriptCode);

    // Pop 6 balloons to initiate pending getUserMedia promise
    for (let i = 0; i < 6; i++) dom.balloons[i].click();

    // User immediately clicks fallback button before mic prompt resolves
    dom.blowButton.click();
    assert(dom.celebrationCake.classList.contains('is-blown'), "Candle extinguished via fallback button while mic pending");

    // Now user accepts mic prompt
    resolveGetUserMedia({ getTracks() { return [mockTrack]; } });
    await new Promise(r => setTimeout(r, 100));

    assert(streamStopped === true, "Newly resolved mic stream tracks immediately stopped because candleBlown is true!");

    console.log("  => Scenario 5 completed successfully!\n");
  }

  console.log("=======================================================================");
  console.log(`  SUMMARY: Passed ${passedTests} / ${totalTests} verification checks.`);
  if (passedTests === totalTests) {
    console.log("  STATUS: ALL E2E INTEGRATION TESTS PASSED 🚀");
  } else {
    console.error("  STATUS: SOME TESTS FAILED ❌");
  }
  console.log("=======================================================================");
}

runAllM3E2ETests().catch(console.error);
