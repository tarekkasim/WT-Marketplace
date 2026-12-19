const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/wt-admin-test.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class E{constructor(){this.value='';this.textContent='';this.hidden=false;this.children=[];this.handlers={};this.style={}}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}addEventListener(e,h){this.handlers[e]=h}}
const els={},document={getElementById:id=>els[id]??=new E(),createElement:()=>new E()};
for(const id of ['email','password','dashboard','metrics','distribution','message','updated','login','submit'])document.getElementById(id);
let requests=[],failure=0;
async function fetch(url,opts){requests.push({url,opts});if(failure)return {ok:false,status:failure};return {ok:true,json:async()=>url.includes('/auth/')?{token:'synthetic-admin-token'}:{tasks:[{status:'open',count:3},{status:'completed',count:1}],applications:2,payments:[{status:'quoted',count:1}]}}}
const app=new Function('document','fetch','AbortSignal',script+';return {login,refresh,clear,run,counts};')(document,fetch,{timeout:()=>undefined});
(async()=>{
 assert.deepEqual(app.counts({tasks:[],applications:0}),{open:0,assigned:0,completed:0,cancelled:0,total:0,applications:0});
 assert.throws(()=>app.counts({tasks:[{status:'open',count:-1}],applications:0}));
 assert.throws(()=>app.counts({tasks:[{status:'open',count:1},{status:'open',count:2}],applications:0}));
 els.email.value='wrong@example.invalid';els.password.value='synthetic-password';await app.run(app.login);assert.equal(requests.length,0);assert.equal(els.password.value,'');
 els.email.value='wt-test-admin@example.invalid';els.password.value='synthetic-password';await app.run(app.login);
 assert.equal(els.dashboard.hidden,false);assert.equal(els.metrics.children.length,6);assert.equal(els['payment-summary'].hidden,false);assert.equal(els['payment-metrics'].children.length,6);assert.equal(els.password.value,'');
 assert.equal(requests[1].opts.headers.Authorization,'Bearer synthetic-admin-token');assert.equal(requests[1].opts.cache,'no-store');
 await app.run(app.refresh);assert.equal(requests.length,3);
 failure=401;await app.run(app.refresh);assert.equal(els.dashboard.hidden,true);assert.equal(els.metrics.children.length,0);assert.equal(els['payment-summary'].hidden,true);assert.equal(els['payment-metrics'].children.length,0);
 assert.match(els.message.textContent,/Administratörsbehörighet/);failure=0;
 els.password.value='synthetic-password';await app.run(app.login);app.clear();assert.equal(els.dashboard.hidden,true);assert.equal(els.distribution.children.length,0);
 console.log('WorkTasker admin: validated statistics, authorized login mock, expiry, logout, no persistent credentials');
})().catch(e=>{console.error(e);process.exitCode=1});
