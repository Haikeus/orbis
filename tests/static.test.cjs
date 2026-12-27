const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m => m[1]);
const styles = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m => m[1]);
const run = (context, code) => vm.runInContext(code, context, {timeout: 20000});

test('GitHub Pages assets are relative, present and parse as classic scripts', () => {
  assert.ok(fs.existsSync(path.join(root, '.nojekyll')));
  assert.ok(scripts.length > 1);
  assert.ok(styles.length);
  assert.equal(new Set(scripts).size, scripts.length);
  assert.equal((html.match(/<script\b/g) || []).length, scripts.length);
  for (const asset of [...scripts, ...styles]) {
    assert.match(asset, /^\.\/[\w./-]+$/);
    assert.ok(fs.statSync(path.resolve(root, asset)).isFile(), asset);
  }
  for (const script of scripts) {
    new vm.Script(fs.readFileSync(path.resolve(root, script), 'utf8'), {filename: script});
  }
});

// This tests classic scripts sharing one global browser-like realm.
// DOM and animation are stubs; it does not replace real browser testing.
function makeBrowser() {
  const elements = new Map();
  const listeners = new Map();
  const data = new Map();
  const scheduled = [];
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase();
      this.nodeType = 1;
      this.children = [];
      this.dataset = {};
      this.style = {};
      this.attributes = new Map();
      this.textContent = '';
      this.value = '';
      this.checked = false;
      const classes = new Set();
      this.classList = {
        add: (...xs) => xs.forEach(x => classes.add(x)),
        remove: (...xs) => xs.forEach(x => classes.delete(x)),
        contains: x => classes.has(x),
        toggle: (x, force = !classes.has(x)) => { if (force) classes.add(x); else classes.delete(x); return force; }
      };
    }
    set id(value) { this._id = value; elements.set(value, this); }
    get id() { return this._id || ''; }
    set innerHTML(value) { this._html = String(value); this.children = []; }
    get innerHTML() { return this._html || ''; }
    get childNodes() { return this.children; }
    get firstChild() { return this.children[0] || null; }
    appendChild(el) { el.parentNode = this; this.children.push(el); return el; }
    insertBefore(el, before) {
      el.parentNode = this;
      const index = this.children.indexOf(before);
      if (index < 0) this.children.push(el); else this.children.splice(index, 0, el);
      return el;
    }
    removeChild(el) { this.children = this.children.filter(item => item !== el); }
    remove() { this.parentNode?.removeChild(this); }
    setAttribute(key, value) { this.attributes.set(key, String(value)); }
    getAttribute(key) { return this.attributes.get(key) ?? null; }
    hasAttribute(key) { return this.attributes.has(key); }
    removeAttribute(key) { this.attributes.delete(key); }
    addEventListener() {}
    querySelectorAll() { return []; }
    querySelector() { return null; }
    getBoundingClientRect() { return {width: 1024, height: 700, left: 0, top: 0}; }
  }
  for (const match of html.matchAll(/<([\w-]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const el = new Element(match[1]);
    el.id = match[2];
    el.checked = /\bchecked\b/.test(match[0]);
  }
  for (const [id, value] of Object.entries({mapSel:'world',scenarioSel:'2026',diffSel:'1',langSel:'en'})) {
    elements.get(id).value = value;
  }
  const modeButtons = ['solo', 'hotseat', 'online'].map(mode => {
    const el = new Element('button'); el.dataset.mode = mode; return el;
  });
  const body = new Element('body');
  const document = {
    readyState: 'loading',
    body,
    documentElement: new Element('html'),
    title: '',
    getElementById: id => elements.get(id) || null,
    createElement: tag => new Element(tag),
    createElementNS: (_ns, tag) => new Element(tag),
    querySelectorAll: selector => selector === '#modeTabs button' ? modeButtons : [],
    querySelector: () => null,
    addEventListener: (name, handler) => {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(handler);
    },
  };
  const ctx = vm.createContext({
    document, console, Element,
    performance: {now: () => 0},
    localStorage: {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: key => data.delete(key),
    },
    navigator: {},
    location: {hash: '', reload() {}},
    addEventListener() {}, dispatchEvent() {},
    matchMedia: () => ({matches: false}),
    setTimeout: (fn, delay) => { scheduled.push({fn, delay}); return scheduled.length; },
    clearTimeout() {}, setInterval() {}, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    MutationObserver: class {observe(){} disconnect(){}},
    alert() {}, prompt: () => null, confirm: () => false,
    btoa: str => Buffer.from(str, 'binary').toString('base64'),
    atob: str => Buffer.from(str, 'base64').toString('binary'),
  });
  ctx.window = ctx;
  return { ctx, elements, data, document, listeners, scheduled };
}

test('modules load in order; world and Europe initialize, solo state can be saved/restored', () => {
  const {ctx, elements, data, document, listeners} = makeBrowser();
  for (const name of scripts) {
    new vm.Script(fs.readFileSync(path.resolve(root, name), 'utf8'), {filename: name})
      .runInContext(ctx, {timeout: 20000});
  }
  document.readyState = 'interactive';
  for (const handler of listeners.get('DOMContentLoaded') || []) handler();
  assert.equal(run(ctx,'mapMode'), 'world');
  assert.equal(run(ctx,'COUNTRIES.length'), 234);
  assert.equal(run(ctx,'REGIONS.length'), 1178);
  assert.equal(run(ctx,'SETTLEMENTS.length'), 3395);
  assert.equal(run(ctx,'C[player()].code'), 'UKR');
  assert.equal(elements.get('mapG').children.length, 1178);
  assert.equal(run(ctx,'typeof NET.connectBroker'), 'function');
  assert.equal(run(ctx,'typeof RAIL31.computeSupply'), 'function');

  // Start a game using the actual menu handler, with audio disabled by default.
  elements.get('btnStart').onclick();
  assert.equal(run(ctx,'started'), true);
  assert.equal(elements.get('startOverlay').style.display, 'none');
  assert.ok(data.has('europeFrontSave'));
  const snap = JSON.parse(data.get('europeFrontSave'));
  assert.equal(snap.mapMode, 'world');
  assert.equal(snap.sOwner.length, 3395);
  assert.equal(snap.v, 5);
  assert.equal(snap.humans.length, 1);
  run(ctx, 'restore(JSON.parse(localStorage.getItem("europeFrontSave")))');
  assert.equal(run(ctx,'C[player()].code'), 'UKR');
  assert.equal(run(ctx,'S.length'), 3395);

  // Switch datasets with the actual map selector handler.
  elements.get('mapSel').value = 'europe';
  elements.get('mapSel').onchange();
  assert.equal(run(ctx,'mapMode'), 'europe');
  assert.equal(run(ctx,'COUNTRIES.length'), 46);
  assert.equal(run(ctx,'REGIONS.length'), 650);
  assert.equal(run(ctx,'SETTLEMENTS.length'), 1453);
  assert.equal(elements.get('mapG').children.length, 650);
  assert.equal(run(ctx,'C[player()].code'), 'UKR');
});
