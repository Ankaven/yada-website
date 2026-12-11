/* Behaviour test for assets/js/main.js using a minimal fake DOM.

Verifies the three interactive pieces without a browser:
  1. mobile navigation toggles open/closed and updates aria-expanded
  2. cookie notice shows once, stores the choice, and loads the map on demand
  3. the enquiry form validates and builds a mailto: link

Run:  node tools/test_main.js
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'main.js'), 'utf8');

let failures = 0;
function check(name, condition) {
  if (condition) {
    console.log('  PASS  ' + name);
  } else {
    failures += 1;
    console.log('  FAIL  ' + name);
  }
}

/* ---------- tiny DOM ---------- */
function makeEl(tag, attrs) {
  const el = {
    tagName: tag,
    attrs: Object.assign({}, attrs || {}),
    listeners: {},
    children: [],
    textContent: '',
    innerHTML: '',
    value: '',
    style: {},
    _query: {},
    _closest: null,
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
    dispatch(type, event) {
      (this.listeners[type] || []).forEach((fn) => fn(event || { target: el, preventDefault() {} }));
    },
    closest(selector) { return this._closest ? this._closest(selector) : null; },
    querySelector(sel) { return this._query[sel] || null; },
    appendChild(child) { this.children.push(child); return child; },
    focus() { doc.activeElement = el; },
    reset() { this._reset = true; }
  };
  const set = new Set();
  el.classList = {
    add(c) { set.add(c); },
    remove(c) { set.delete(c); },
    contains(c) { return set.has(c); },
    toggle(c) {
      if (set.has(c)) { set.delete(c); return false; }
      set.add(c); return true;
    }
  };
  return el;
}

const store = {};
const doc = {
  activeElement: null,
  elements: {},
  _query: {},
  querySelector(sel) { return doc._query[sel] || null; },
  getElementById(id) { return doc.elements[id] || null; },
  createElement(tag) { return makeEl(tag); },
  addEventListener() {}
};

const win = {
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  },
  location: { href: '' }
};

/* ---------- build the page skeleton ---------- */
const toggle = makeEl('button', { 'data-nav-toggle': '' });
const nav = makeEl('nav', { id: 'primary-nav' });
doc._query['[data-nav-toggle]'] = toggle;
doc.elements['primary-nav'] = nav;

const banner = makeEl('div', { 'data-cookie': '' });
doc._query['[data-cookie]'] = banner;

const mapBox = makeEl('div', { 'data-map': '', 'data-map-src': 'https://example.com/map' });
const loadBtn = makeEl('button', { 'data-map-load': '' });
mapBox._query['[data-map-load]'] = loadBtn;
doc._query['[data-map]'] = mapBox;

const fieldNames = ['name', 'company', 'email', 'country', 'product', 'volume', 'message'];
const fields = {};
fieldNames.forEach((n) => {
  const input = makeEl(n === 'message' ? 'textarea' : 'input');
  const wrap = makeEl('div');
  const err = makeEl('span');
  wrap._query['.err'] = err;
  input._closest = () => wrap;
  input._err = err;
  fields[n] = input;
});
const form = makeEl('form');
form.elements = fields;
const status = makeEl('div');
form._query['[data-form-status]'] = status;
doc._query['[data-enquiry-form]'] = form;

const sandbox = { window: win, document: doc, console };
sandbox.window.document = doc;
vm.createContext(sandbox);
vm.runInContext(SRC, sandbox);

/* ---------- 1. navigation ---------- */
console.log('Navigation');
toggle.dispatch('click');
check('menu opens on first click', nav.classList.contains('is-open'));
check('aria-expanded becomes true', toggle.getAttribute('aria-expanded') === 'true');
toggle.dispatch('click');
check('menu closes on second click', !nav.classList.contains('is-open'));
check('aria-expanded becomes false', toggle.getAttribute('aria-expanded') === 'false');

/* ---------- 2. cookie notice + map ---------- */
console.log('Cookie notice and map');
check('notice is visible on a first visit', banner.classList.contains('is-visible'));
check('map is not loaded before consent', mapBox.children.length === 0);

loadBtn.dispatch('click');
check('clicking "Load Google Map" injects the iframe', mapBox.children.length === 1);
check('iframe uses the configured src', mapBox.children[0].src === 'https://example.com/map');
check('map is marked as loaded', mapBox.getAttribute('data-loaded') === '1');
loadBtn.dispatch('click');
check('second click does not duplicate the iframe', mapBox.children.length === 1);

const acceptBtn = makeEl('button', { 'data-cookie-choice': 'accepted' });
banner.dispatch('click', { target: { closest: () => acceptBtn }, preventDefault() {} });
check('accepting hides the notice', !banner.classList.contains('is-visible'));
check('choice is stored', store.yada_cookie_choice === 'accepted');

/* ---------- 3. enquiry form ---------- */
console.log('Enquiry form');
form.dispatch('submit');
check('empty form is rejected', status.className === 'form-status is-err');
check('name error message is shown', fields.name._err.textContent.length > 0);
check('email error message is shown', fields.email._err.textContent.length > 0);
check('no mailto link generated', win.location.href === '');

fields.name.value = 'Alex Buyer';
fields.company.value = 'Northwind Retail';
fields.email.value = 'alex@northwind.example';
fields.country.value = 'United Kingdom';
fields.product.value = 'Dental floss';
fields.volume.value = '20,000 pcs';
fields.message.value = 'Looking for 50m mint waxed nylon floss in a folding carton.';

form.dispatch('submit');
check('valid form is accepted', status.className === 'form-status is-ok');
check('mailto link is generated', win.location.href.indexOf('mailto:wendy@jyyada.com') === 0);
check('subject contains the company name', decodeURIComponent(win.location.href).indexOf('Northwind Retail') > -1);
check('body contains the enquiry', decodeURIComponent(win.location.href).indexOf('50m mint waxed nylon floss') > -1);

console.log('\n' + (failures === 0 ? 'All behaviour checks passed.' : failures + ' check(s) failed.'));
process.exit(failures === 0 ? 0 : 1);
