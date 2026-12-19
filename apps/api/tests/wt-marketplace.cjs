const assert=require('node:assert/strict')
async function main(){
 const {taskFields,assertOwner,assertCanApply,assertTransition,validId,marketAction}=await import('../src/wt-marketplace/domain.ts')
 const {allowedTestEmail}=await import('../src/wt-marketplace/test-access.ts')
 const task={title:'Testuppdrag',description:'En syntetisk beskrivning',category:'Transport',city:'Uppsala',amount:350}
 assert.deepEqual(taskFields(task),task)
 for(const amount of [-1,0,99,20001,100.5,'350'])assert.throws(()=>taskFields({...task,amount}),{status:400})
 assert.throws(()=>taskFields({...task,city:'Ogiltig'}),{status:400})
 assert.throws(()=>taskFields({...task,title:'ab'}),{status:400})
 assert.throws(()=>validId('x'),{status:400})
 assert.throws(()=>assertOwner({owner_id:'one'},'two'),{status:403})
 assert.throws(()=>assertCanApply({owner_id:'one',status:'open'},'one'),{status:403})
 assert.throws(()=>assertCanApply({owner_id:'one',status:'assigned'},'two'),{status:409})
 assert.throws(()=>assertTransition('assigned','assign'),{status:409})
 assert.throws(()=>assertTransition('open','complete'),{status:409})
 assert.doesNotThrow(()=>assertTransition('open','assign'))
 assert.doesNotThrow(()=>assertTransition('assigned','complete'))
 process.env.WT_MARKETPLACE_ACCOUNT_TEST_EMAILS='wt-test-owner@example.invalid,wt-test-worker@example.invalid'
 assert.equal(allowedTestEmail('wt-test-owner@example.invalid'),true)
 assert.equal(allowedTestEmail('wt-test-other@example.invalid'),false)
 assert.equal(allowedTestEmail('real@example.com'),false)
 const id='00000000-0000-4000-8000-000000000001',app='00000000-0000-4000-8000-000000000002'
 const state={owner_id:'owner',status:'open',assigned_application_id:null}
 const statements=[]
 const db={transaction:async f=>f(db),raw:async(sql,bindings=[])=>{
   statements.push([sql,bindings]);
   if(sql.startsWith('SELECT id,owner_id'))return {rows:[state]}
   if(sql.startsWith('SELECT owner_id'))return {rows:[state]}
   if(sql.startsWith('SELECT id FROM wt_market_application'))return {rows:[{id:app}]}
   if(sql.startsWith('UPDATE wt_market_task'))state.status=sql.includes("status='assigned'")?'assigned':bindings[0]
   return {rows:[]}
 }}
 await assert.rejects(marketAction(db,'stranger',{action:'assign',task_id:id,application_id:app}),{status:403})
 await assert.rejects(marketAction(db,'stranger',{action:'applicants',task_id:id}),{status:403})
 await assert.rejects(marketAction(db,'owner',{action:'apply',task_id:id}),{status:403})
 assert.equal((await marketAction(db,'worker',{action:'apply',task_id:id})).application_id,app)
 assert.ok(statements.some(([s])=>s.includes('ON CONFLICT(task_id,worker_id) DO NOTHING')))
 assert.equal((await marketAction(db,'owner',{action:'assign',task_id:id,application_id:app})).status,'assigned')
 await assert.rejects(marketAction(db,'owner',{action:'assign',task_id:id,application_id:app}),{status:409})
 await assert.rejects(marketAction(db,'worker',{action:'complete',task_id:id}),{status:403})
 assert.equal((await marketAction(db,'owner',{action:'complete',task_id:id})).status,'completed')
 console.log('Marketplace: validation, test allowlist, ownership, application and state tests passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
