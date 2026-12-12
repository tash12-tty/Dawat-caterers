// Requires a local Firestore emulator. This suite uses only the demo project.
const {initializeTestEnvironment, assertSucceeds, assertFails} = require('@firebase/rules-unit-testing');
const {doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp, setLogLevel} = require('firebase/firestore');
const fs = require('node:fs');
setLogLevel('silent');
async function test() {
  const env = await initializeTestEnvironment({
    projectId: 'demo-dawat',
    firestore: {host: '127.0.0.1', port: 8491, rules: fs.readFileSync(__dirname + '/firestore.rules','utf8')}
  });
  try {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'owners/manager'), {role: 'owner'});
      await setDoc(doc(db, 'owners/viewer'), {role: 'viewer'});
    });
    const owner = env.authenticatedContext('manager').firestore();
    const guest = env.unauthenticatedContext().firestore();
    const request = {
      orderId:'DWT-123ABC456D', customerName:"O'Brien & Sons", phone:'0000000000',
      email:'test@example.invalid', eventType:'Wedding', guests:120, date:'2099-01-01',
      time:'18:30', venue:'Test Hall', menuPackage:'Main Course', extras:['Extra Rice: 2 kg'],
      priority:null, status:'Pending', createdAt:serverTimestamp()
    };
    await assertSucceeds(setDoc(doc(guest,'orders/sample'),request));
    for (const db of [guest,env.authenticatedContext('ordinary').firestore(),env.authenticatedContext('viewer').firestore()]) {
      await assertFails(getDoc(doc(db,'orders/sample')));
      await assertFails(getDocs(collection(db,'orders')));
      await assertFails(updateDoc(doc(db,'orders/sample'),{status:'Confirmed'}));
      await assertFails(deleteDoc(doc(db,'orders/sample')));
      await assertFails(setDoc(doc(db,'owners/ordinary'),{role:'owner'}));
      await assertFails(getDocs(collection(db,'owners')));
    }
    for (const change of [{status:'Confirmed'},{guests:9},{guests:10001},{source:'manual'},
      {priority:'High'},{extras:[42]},{extras:Array(8).fill('extra')},{createdAt:0},{menuPackage:'Unknown'}]) {
      await assertFails(setDoc(doc(guest,'orders/invalid'),{...request,...change}));
    }
    await assertSucceeds(getDocs(collection(owner,'orders')));
    await assertSucceeds(setDoc(doc(owner,'orders/manual'),{source:'manual',customerName:'Demo'}));
    await assertSucceeds(updateDoc(doc(owner,'orders/sample'),{status:'Confirmed'}));
    await assertSucceeds(deleteDoc(doc(owner,'orders/manual')));
    await assertFails(setDoc(doc(owner,'owners/other'),{role:'owner'}));
    console.log('33 Firestore emulator checks passed.');
  } finally {
    await env.cleanup();
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
