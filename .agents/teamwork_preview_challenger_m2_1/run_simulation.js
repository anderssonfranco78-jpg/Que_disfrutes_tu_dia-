/**
 * In-Memory DOM & Web Audio API Simulator for script.js Verification
 */

const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../../');
const jsCode = fs.readFileSync(path.join(projectRoot, 'script.js'), 'utf8');
const htmlCode = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');

console.log("=========================================================");
console.log("  SIMULATION HARNESS: EXECUTING SCRIPT.JS DOM LIFECYCLE  ");
console.log("=========================================================\n");

// Simple Mock DOM Element
class MockElement {
  constructor(tagName, id = '', className = '') {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.className = className;
    this.classList = {
      _classes: new Set(className ? className.split(/\s+/) : []),
      add: (...cls) => cls.forEach(c => this.classList._classes.add(c)),
      remove: (...cls) => cls.forEach(c => this.classList._classes.delete(c)),
      contains: (c) => this.classList._classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (this.classList._classes.has(c)) this.classList._classes.delete(c);
          else this.classList._classes.add(c);
        } else if (force) this.classList._classes.add(c);
        else this.classList._classes.delete(c);
      }
    };
    this.style = {
      _props: {},
      setProperty: (k, v) => { this.style._props[k] = v; },
      getPropertyValue: (k) => this.style._props[k] || ''
    };
    this.children = [];
    this.attributes = {};
    this.textContent = '';
    this.innerHTML = '';
    this.hidden = false;
    this.disabled = false;
    this.listeners = {};
    this.dataset = {};
  }

  addEventListener(event, handler, options) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(handler);
  }

  removeEventListener(event, handler) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(h => h !== handler);
  }

  dispatchEvent(event) {
    const handlers = this.listeners[event.type] || [];
    handlers.forEach(h => h(event));
  }

  click() {
    this.dispatchEvent({ type: 'click', target: this, currentTarget: this });
  }

  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] || null; }
  removeAttribute(k) { delete this.attributes[k]; }
  querySelector(sel) { return elementsRegistry.find(e => matchesSelector(e, sel)) || null; }
  querySelectorAll(sel) { return elementsRegistry.filter(e => matchesSelector(e, sel)); }
  appendChild(child) { this.children.push(child); return child; }
  removeChild(child) { this.children = this.children.filter(c => c !== child); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  scrollIntoView() {}
}

function matchesSelector(el, sel) {
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
  if (sel.startsWith('[data-scene=')) {
    const val = sel.match(/\[data-scene="?([^"\]]+)"?\]/)[1];
    return el.dataset.scene === val;
  }
  if (sel.startsWith('[data-target=')) {
    const val = sel.match(/\[data-target="?([^"\]]+)"?\]/)[1];
    return el.dataset.target === val;
  }
  return el.tagName.toLowerCase() === sel.toLowerCase();
}

const elementsRegistry = [];
function createEl(tag, id = '', className = '') {
  const el = new MockElement(tag, id, className);
  elementsRegistry.push(el);
  return el;
}

// Build standard DOM structure based on index.html
const documentMock = {
  documentElement: createEl('html'),
  getElementById: (id) => elementsRegistry.find(e => e.id === id) || null,
  querySelector: (sel) => elementsRegistry.find(e => matchesSelector(e, sel)) || null,
  querySelectorAll: (sel) => elementsRegistry.filter(e => matchesSelector(e, sel)),
  createElement: (tag) => createEl(tag),
  addEventListener: (evt, h, opt) => windowMock.addEventListener(evt, h, opt),
  removeEventListener: (evt, h) => windowMock.removeEventListener(evt, h),
  hidden: false
};

// Populate known elements in registry
createEl('div', 'app', 'app');
createEl('div', 'ambientHearts');
createEl('div', 'lightsOffOverlay');
createEl('canvas', 'confetti');
createEl('button', 'soundButton', 'sound-button');
createEl('div', 'specialDate');
createEl('div', 'finaleDate');
createEl('h1', 'welcomeTitle');
createEl('p', 'mainMessage');
createEl('button', 'startButton', 'hero-envelope');
createEl('section', '', 'scene scene--welcome is-active').dataset.scene = 'welcome';
createEl('section', '', 'scene scene--menu').dataset.scene = 'menu';
createEl('section', '', 'scene scene--letter').dataset.scene = 'letter';
createEl('section', '', 'scene scene--full-letter').dataset.scene = 'full-letter';
createEl('section', '', 'scene scene--flowers').dataset.scene = 'flowers';
const wishesScene = createEl('section', '', 'scene scene--wishes');
wishesScene.dataset.scene = 'wishes';

createEl('div', 'wishArena');
createEl('div', 'letterEnvelope');
createEl('button', 'readFullButton');
createEl('div', 'letterHint');
createEl('div', 'letterPreview');
createEl('div', 'letterBody');
createEl('div', 'signature');
createEl('div', 'flowerNote1');
createEl('div', 'flowerNote2');
createEl('div', 'flowerNote3');
createEl('div', 'flowerNote4');

const cakeWish = createEl('div', 'cakeWish', 'cake-wish is-locked');
const celebrationCake = createEl('div', 'celebrationCake', 'celebration-cake');
const micStatus = createEl('div', 'micStatus', 'mic-status');
const micStatusIcon = createEl('span', 'micStatusIcon', 'mic-status__icon');
const micStatusText = createEl('span', 'micStatusText', 'mic-status__text');
const blowButton = createEl('button', 'blowButton', 'celebrate-button');
const wishFulfilled = createEl('p', 'wishFulfilled', 'wish-fulfilled');
wishFulfilled.hidden = true;

const balloons = [];
for (let i = 0; i < 6; i++) {
  const b = createEl('button', `balloon_${i}`, 'wish-balloon');
  b.dataset.wishIndex = String(i);
  balloons.push(b);
}

const wishModal = createEl('dialog', 'wishModal');
wishModal.showModal = function() { this.open = true; };
wishModal.close = function() { this.open = false; };
createEl('div', 'wishMessage');
createEl('button', 'wishClose');
const audioEl = createEl('audio', 'backgroundMusic');
createEl('p', 'toast');

// Mock Window & Web Audio API
class MockAnalyserNode {
  constructor() {
    this.fftSize = 256;
    this.frequencyBinCount = 128;
    this.smoothingTimeConstant = 0.8;
    this.mockData = new Uint8Array(128);
  }
  getByteFrequencyData(arr) {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = this.mockData[i] || 0;
    }
  }
}

class MockAudioContext {
  constructor() {
    this.state = 'suspended'; // Standard browser behavior
  }
  createAnalyser() { return new MockAnalyserNode(); }
  createMediaElementSource() { return { connect: () => {} }; }
  createMediaStreamSource() { return { connect: () => {} }; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}

class MockMediaTrack {
  constructor() { this.stopped = false; }
  stop() { this.stopped = true; }
}

class MockMediaStream {
  constructor() {
    this.tracks = [new MockMediaTrack()];
  }
  getTracks() { return this.tracks; }
}

let getUserMediaPromiseResolve = null;
let getUserMediaPromiseReject = null;

const windowMock = {
  SURPRISE_CONFIG: { personName: "Empirical Tester" },
  document: documentMock,
  documentElement: documentMock.documentElement,
  location: { protocol: 'http:', hash: '' },
  AudioContext: MockAudioContext,
  webkitAudioContext: MockAudioContext,
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: (cb) => setTimeout(cb, 16),
  cancelAnimationFrame: (id) => clearTimeout(id),
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  history: { replaceState: () => {} },
  innerWidth: 1024,
  innerHeight: 768,
  devicePixelRatio: 1,
  navigator: {
    mediaDevices: {
      getUserMedia: (constraints) => new Promise((resolve, reject) => {
        getUserMediaPromiseResolve = resolve;
        getUserMediaPromiseReject = reject;
      })
    }
  },
  listeners: {},
  addEventListener: (evt, h) => {
    if (!windowMock.listeners[evt]) windowMock.listeners[evt] = [];
    windowMock.listeners[evt].push(h);
  },
  removeEventListener: () => {}
};

global.window = windowMock;
global.document = documentMock;
global.navigator = windowMock.navigator;
global.matchMedia = windowMock.matchMedia;
global.requestAnimationFrame = windowMock.requestAnimationFrame;
global.cancelAnimationFrame = windowMock.cancelAnimationFrame;
global.setTimeout = windowMock.setTimeout;
global.clearTimeout = windowMock.clearTimeout;
global.history = windowMock.history;
global.innerWidth = windowMock.innerWidth;
global.innerHeight = windowMock.innerHeight;
global.devicePixelRatio = windowMock.devicePixelRatio;

// Execute script.js in mock environment
try {
  eval(jsCode);
  console.log("[INIT] script.js evaluated successfully.");
} catch (err) {
  console.error("[FATAL] Error evaluating script.js:", err);
  process.exit(1);
}

// SIMULATION TEST SCENARIO 1: Unlocking Cake & Checking Suspended AudioContext State
console.log("\n--- SIMULATION SCENARIO 1: Mic Initialization & AudioContext State ---");
// Pop 6 balloons to unlock cake
balloons.forEach((b, idx) => {
  b.click();
});

// Wait for balloon pop timers (320ms each)
setTimeout(() => {
  console.log(`Cake Wish Locked Class: ${cakeWish.classList.contains('is-locked')}`);
  console.log(`Cake Wish Unlocked Class: ${cakeWish.classList.contains('is-unlocked')}`);

  // Resolve getUserMedia stream
  const mockStream = new MockMediaStream();
  if (getUserMediaPromiseResolve) getUserMediaPromiseResolve(mockStream);

  setTimeout(() => {
    console.log(`Mic Status Class: ${[...micStatus.classList._classes].join(' ')}`);
    console.log(`Mic Status Icon: "${micStatusIcon.textContent}"`);
    console.log(`Mic Status Text: "${micStatusText.textContent}"`);

    // SIMULATION TEST SCENARIO 2: Async Race Condition - Extinguish via Button while getUserMedia is pending!
    console.log("\n--- SIMULATION SCENARIO 2: Async Race Condition Simulation ---");
    
    // Reset states
    cakeWish.className = 'cake-wish is-unlocked';
    micStatus.className = 'mic-status';
    micStatusText.textContent = 'Sopla al micrófono o presiona el botón';
    micStatusIcon.textContent = '🎙️';
    
    // Trigger unlock again with pending getUserMedia promise
    let deferredResolve;
    windowMock.navigator.mediaDevices.getUserMedia = () => new Promise(res => { deferredResolve = res; });
    
    // Call blow button click BEFORE getUserMedia resolves
    blowButton.click();
    console.log(`[After Blow Button Click] blowButton disabled: ${blowButton.disabled}`);
    console.log(`[After Blow Button Click] Status Icon: "${micStatusIcon.textContent}"`);
    console.log(`[After Blow Button Click] Status Text: "${micStatusText.textContent}"`);
    
    // Now getUserMedia resolves!
    deferredResolve(new MockMediaStream());
    
    setTimeout(() => {
      console.log(`[After Late getUserMedia Resolve] Status Icon: "${micStatusIcon.textContent}"`);
      console.log(`[After Late getUserMedia Resolve] Status Text: "${micStatusText.textContent}"`);
      
      const raceConditionOccurred = micStatusText.textContent.includes('¡Micrófono activo!');
      console.log(`\n===> RACE CONDITION RESULT: ${raceConditionOccurred ? 'CONFIRMED BUG (Text was overwritten after candle was blown!)' : 'SAFE'}`);
      
      console.log("\nSimulation finished.");
    }, 50);

  }, 50);

}, 500);
