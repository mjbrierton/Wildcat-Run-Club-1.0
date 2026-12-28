const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function run(firebase) {
  const context = vm.createContext({ firebase, console: { info() {} } });
  vm.runInContext(`const APP_CHECK_SITE_KEY = 'site-key';\n${slice('    function startAppCheck(', '    function initializeFirebaseSync(')}`, context);
  return vm.runInContext('startAppCheck()', context);
}

test('App Check starts with the reCAPTCHA Enterprise key and keeps its check fresh', () => {
  const calls = [];
  const appCheck = () => ({ activate: (provider, refresh) => calls.push([provider.key, refresh]) });
  appCheck.ReCaptchaEnterpriseProvider = function (key) { this.key = key; };
  assert.equal(run({ appCheck }), true);
  assert.deepEqual(calls, [['site-key', true]]);
});

test('if App Check is blocked or breaks, the app carries on', () => {
  assert.equal(run({}), false); // its script never loaded
  const broken = () => { throw new Error('reCAPTCHA blocked'); };
  broken.ReCaptchaEnterpriseProvider = function () {};
  assert.equal(run({ appCheck: broken }), false);
});

test('it starts right after Firebase, before any database call, with the SDK version the app already uses', () => {
  const init = slice('    function initializeFirebaseSync(', '    function getRoundById(');
  assert.ok(init.indexOf('startAppCheck()') > init.indexOf('firebase.initializeApp(FIREBASE_CONFIG)'));
  assert.ok(init.indexOf('startAppCheck()') < init.indexOf('firebase.database()'));
  assert.match(source, /firebasejs\/10\.12\.2\/firebase-app-check-compat\.js/);
  assert.match(source, /const APP_CHECK_SITE_KEY = '6L[\w-]+';/);
});
