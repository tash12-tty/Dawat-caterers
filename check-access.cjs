// Exercise the dashboard module with simulated Firebase events, without touching live orders.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(__dirname + '/caterpro_auth.html', 'utf8');
const source = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {value: '', querySelector: element, reset() {}});
  return elements.get(id);
}
const auth = {currentUser: null};
const user = {getIdToken: async force => assert.equal(force, true)};
let connect, listener, timeout, authError, appError;
const noop = () => {};
const context = {
  document: {getElementById: element, querySelectorAll: () => []}, window: {__renderAll: noop},
  browserSessionPersistence: 'session',
  async setPersistence(instance, mode) {
    assert.equal(instance, auth);
    assert.equal(mode, 'session');
  },
  setTimeout(fn) { timeout = fn; }, clearTimeout() { timeout = null; },
  closeModal: noop, showToast: noop, app: {}, appCheck: {}, getAuth: () => auth,
  initializeFirestore: noop, doc: noop, collection: noop, addDoc: noop,
  updateDoc: noop, deleteDoc: noop, serverTimestamp: noop,
  onAuthStateChanged(_, callback) { connect = callback; },
  async signInWithEmailAndPassword() { throw {code: authError}; },
  async getToken() { if (appError) throw {code: appError}; },
  onSnapshot(_, options, success, fail) {
    listener = {success, fail};
    return noop;
  }
};
vm.runInNewContext(source.replace(/^import .*$/gm, ''), context);
const status = () => element('login-status').textContent;
const snapshot = (fromCache, ids) => ({
  metadata: {fromCache}, docs: ids.map(id => ({id, data: () => ({customerName: 'Test'})}))
});
async function run() {
  await Promise.resolve();
  await connect(null);
  assert.equal(element('button').disabled, false);
  for (authError of ['auth/invalid-credential','auth/network-request-failed','auth/user-disabled',
    'auth/too-many-requests','auth/operation-not-allowed','auth/invalid-email','auth/unknown']) {
    await element('owner-login').onsubmit({preventDefault: noop});
    assert.ok(status().length > 10 && !element('button').disabled && element('app').hidden);
  }
  auth.currentUser = user;
  appError = 'appCheck/fetch-status-error';
  await connect(user);
  assert.match(status(), /App Check/);
  assert.equal(listener, undefined);
  appError = null;
  await element('retry-access').onclick();
  listener.success(snapshot(true, ['cached']));
  assert.equal(element('app').hidden, true);
  timeout();
  assert.equal(element('retry-access').hidden, false);
  for (const code of ['permission-denied','unauthenticated','unavailable','resource-exhausted','deadline-exceeded','unknown']) {
    const stale = listener;
    listener.fail({code});
    if (code === 'permission-denied') assert.match(status(), /UID/);
    assert.ok(element('app').hidden && !element('retry-access').hidden);
    assert.equal(context.window.__orders.length, 0);
    await element('retry-access').onclick();
    stale.success(snapshot(false, ['stale']));
    assert.equal(element('app').hidden, true);
  }
  listener.success(snapshot(false, ['first']));
  assert.equal(element('sync-status').textContent, 'Live');
  listener.success(snapshot(true, ['first']));
  assert.match(element('sync-status').textContent, /Offline/);
  listener.success(snapshot(false, ['first','second']));
  assert.equal(context.window.__orders.length, 2);
  assert.equal(element('app').hidden, false);
  auth.currentUser = null;
  await connect(null);
  listener.success(snapshot(false, ['late']));
  assert.ok(element('app').hidden && context.window.__orders.length === 0);
  console.log('Access tests passed: sign-in errors, App Check, cache, timeout, denied reads, retries, late events, reconnect, new orders and sign-out.');
}
run().catch(error => {console.error(error);process.exitCode = 1;});
