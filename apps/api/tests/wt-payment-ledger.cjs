const assert=require('node:assert/strict')
const {testPaymentAction}=require('../src/wt-marketplace/payment-simulation.ts')
const taskId='00000000-0000-4000-8000-000000000001'
const key=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
function mock(){
 const task={id:taskId,owner_id:'owner',amount:500,status:'assigned'};let payment=null;const events=[];const sqls=[]
 const db={transaction:async f=>f(db),raw:async(sql,bind=[])=>{
   sqls.push(sql)
   if(sql.startsWith('SELECT id,owner_id'))return {rows:bind[0]===taskId?[task]:[]}
   if(sql.startsWith('SELECT task_id,mode'))return {rows:payment?[{...payment}]:[]}
   if(sql.startsWith('SELECT action,resulting_status')&&sql.includes('request_id='))return {rows:events.filter(e=>e.request_id===bind[1])}
   if(sql.startsWith('SELECT action,resulting_status')&&sql.includes('action='))return {rows:events.filter(e=>e.action===bind[1])}
   if(sql.startsWith('INSERT INTO wt_test_payment(')){payment={task_id:bind[0],mode:'simulation',currency:'sek',worker_ore:bind[1],fee_bps:bind[2],platform_fee_ore:bind[3],customer_total_ore:bind[4],status:'quoted'};return {rows:[]}}
   if(sql.startsWith('UPDATE wt_test_payment')){payment.status=bind[0];return {rows:[]}}
   if(sql.startsWith('INSERT INTO wt_test_payment_event')){events.push({task_id:bind[0],request_id:bind[1],action:bind[2],resulting_status:bind[3]});return {rows:[]}}
   throw Error('Unexpected SQL '+sql)
 }}
 return {db,task,events,sqls}
}
async function main(){
 const {db,task,events,sqls}=mock()
 const call=(action,n,actor='owner',extra={})=>testPaymentAction(db,actor,{action:'payment_'+action,task_id:taskId,request_id:key(n),...extra})
 assert.equal((await call('get',0)).payment,null)
 await assert.rejects(call('quote',1,'worker'),{status:403})
 await assert.rejects(call('quote',1,'owner',{task_id:'invalid'}),{status:400})
 await assert.rejects(call('capture',2),{status:409})
 const quoted=await call('quote',1,'owner',{amount:1,fee_bps:0})
 assert.equal(quoted.payment.customer_total_ore,57500);assert.equal(quoted.payment.worker_ore,50000)
 assert.equal((await call('quote',1)).replayed,true)
 await assert.rejects(call('quote',7),{status:409})
 await assert.rejects(call('authorize',1),{status:409})
 assert.equal((await call('authorize',2)).payment.status,'authorized')
 await assert.rejects(call('capture',3),{status:409})
 task.status='completed'
 assert.equal((await call('capture',3)).payment.status,'captured')
 await assert.rejects(call('simulate_payout',4,'worker'),{status:403})
 assert.equal((await call('simulate_payout',4)).payment.status,'payout_simulated')
 assert.equal((await call('simulate_payout',4)).replayed,true)
 await assert.rejects(call('refund',5),{status:409})
 assert.equal(events.length,4)
 assert.ok(sqls.some(s=>s.includes('FOR UPDATE')))
 const m=mock()
 const run=(action,n)=>testPaymentAction(m.db,'owner',{action:'payment_'+action,task_id:taskId,request_id:key(n)})
 await run('quote',1);await run('authorize',2);m.task.status='completed';await run('capture',3)
 assert.equal((await run('refund',4)).payment.status,'refunded')
 await assert.rejects(run('simulate_payout',5),{status:409})
 console.log('Payment ledger: owner-only, trusted amount, row lock, idempotency, invalid transitions and refunds passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
