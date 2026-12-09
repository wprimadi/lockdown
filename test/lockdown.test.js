const test = require('node:test');
const assert = require('node:assert');

const handlers = {};
const on = (target) => (type, fn) => { handlers[target + ':' + type] = fn; };
const warnings = [];
let tick;
global.window = { addEventListener: on('window'), outerWidth: 1200, innerWidth: 1200, outerHeight: 800, innerHeight: 700, location: {} };
global.document = { addEventListener: on('document') };
global.setInterval = (fn) => { tick = fn; };
console.warn = (m) => warnings.push(m);

const lockdown = require('../lockdown.js');
lockdown.init({ disableShorcuts: true }); // legacy option name still works
lockdown.init(); // second call must not stack listeners

function fire(name, props) {
  let prevented = false;
  handlers[name]({ ...props, preventDefault() { prevented = true; } });
  return prevented;
}

test('blocks devtools shortcuts', () => {
  const key = (props) => fire('window:keydown', props);
  assert.ok(key({ key: 'F12', code: 'F12' }));
  assert.ok(key({ key: 'I', code: 'KeyI', ctrlKey: true, shiftKey: true }));
  assert.ok(key({ key: 'u', code: 'KeyU', ctrlKey: true }));
  assert.ok(key({ key: 'ˆ', code: 'KeyI', metaKey: true, altKey: true })); // macOS Option glyph
  assert.ok(!key({ key: 'c', code: 'KeyC', ctrlKey: true })); // plain copy shortcut is left to the copy handler
  assert.ok(!key({ code: '' })); // autofill keydown has no key
});

test('blocks copy, cut, context menu everywhere', () => {
  for (const t of ['copy', 'cut', 'contextmenu']) assert.ok(fire('document:' + t, { target: {} }));
});

test('selection and mousedown allowed in form fields only', () => {
  const field = { closest: () => ({}) };
  const plain = { closest: () => null };
  for (const t of ['selectstart', 'mousedown']) {
    assert.ok(!fire('document:' + t, { target: field }));
    assert.ok(fire('document:' + t, { target: plain }));
  }
});

test('devtools warning fires once per open', () => {
  window.outerWidth = 1600;
  tick(); tick();
  assert.strictEqual(warnings.length, 1);
  window.outerWidth = 1200; tick();
  window.outerWidth = 1600; tick();
  assert.strictEqual(warnings.length, 2);
});
