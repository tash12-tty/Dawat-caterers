const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const dir = __dirname + '/';
const scripts = {};
for (const file of ['index.html','caterpro_auth.html']) {
  const html = fs.readFileSync(dir+file,'utf8');
  for (const [,attrs,code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (attrs.includes('module')) new vm.SourceTextModule(code); else new vm.Script(code);
    
    if (!attrs.includes('module') && code.trim()) scripts[file] = code;
  }
}
new vm.SourceTextModule(fs.readFileSync(dir+'firebase-client.js','utf8'));
const ids = new Map();
function element(id) {
  if (!ids.has(id)) ids.set(id,{value:'',classList:{add(){},remove(){},toggle(){}},closest(){},addEventListener(){},get innerHTML(){return this.textContent}});
  return ids.get(id);
}
const document = {getElementById:element,createElement:()=>element('temp'),querySelectorAll:()=>[],querySelector:()=>element('mock'),addEventListener(){}};
const ctx = {crypto:require('node:crypto').webcrypto,document,console,addEventListener(){},setTimeout(){}};
ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(scripts['index.html'],ctx);
const fields = {name:'Sample & Guest',phone:'9876543210',email:'test@example.invalid',event:'Wedding',guests:'120',date:'2099-12-18',time:'18:30',venue:'Sample hall',menu:'Main Course',special:'One separate serving'};
for(const [k,v] of Object.entries(fields)) element('f-'+k).value=v;
element('ex-rice').checked=true;
element('xrq-v').value='2';
let saved;
Object.assign(ctx,{__fbReady:true,__db:{},__ts:()=>42,__col:(_,name)=>name,__add:async(name,row)=>{assert.equal(name,'orders');saved=row}});
(async()=>{
 await ctx.submitOrder();
 assert.equal(saved.status,'Pending');
 assert.equal(element('m-oid').textContent,saved.orderId);
 const owner={window:null,console,document,setTimeout(){},Date}; owner.window=owner;
 vm.createContext(owner);vm.runInContext(scripts['caterpro_auth.html'],owner);
 const card=owner.orderCardHTML({...saved,__fireId:'test'});
 const punctuation = owner.orderCardHTML({...saved, customerName:"O'Brien & Sons <VIP>", notes:'"Lunch" <Dining Room>', __fireId:"test'1"});
 assert.ok(punctuation.includes('O&#39;Brien &amp; Sons &lt;VIP&gt;'));
 assert.ok(punctuation.includes('&quot;Lunch&quot; &lt;Dining Room&gt;'));
 assert.ok(!punctuation.includes('onclick='));
 for(const value of ['Sample &amp; Guest',saved.phone,saved.email,saved.eventType,'120',saved.time,saved.venue,saved.menuPackage,'Extra Rice: 2 kg','Special: One separate serving',saved.orderId,'Pending']) assert.ok(card.includes(value),value);
 assert.ok(owner.orderCardHTML({name:'Legacy',event_type:'Wedding',event_date:'2099-12-18',__fireId:'legacy'}).includes('Legacy'));
 console.log('Both pages and shared module parse. Customer submit, confirmation ID, owner details and legacy display passed with synthetic data.');
})().catch(err=>{console.error(err);process.exitCode=1});


