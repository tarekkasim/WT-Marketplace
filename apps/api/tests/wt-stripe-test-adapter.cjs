const assert=require('node:assert/strict')
const {stripeTestClient}=require('../src/wt-marketplace/stripe-test-adapter.ts')
const {testQuote}=require('../src/wt-marketplace/payment-simulation.ts')
const id='00000000-0000-4000-8000-000000000001'
async function main(){
 let calls=[]
 const mock=async(url,options)=>{
   calls.push({url,options})
   return {ok:true,json:async()=>({livemode:false,id:'pi_synthetic',status:'requires_payment_method',currency:'sek',amount:57500,capture_method:'manual',transfer_group:'wt_test_'+id,client_secret:'not-to-be-returned'})}
 }
 for(const key of [undefined,'sk_live_fake','rk_live_fake','pk_test_fake','invalid'])assert.throws(()=>stripeTestClient({enabled:true,key},mock))
 assert.throws(()=>stripeTestClient({enabled:false,key:'sk_test_fake'},mock))
 const client=stripeTestClient({enabled:true,key:'sk_test_fake'},mock)
 const result=await client.createIntent(id,testQuote(500))
 assert.equal(result.mode,'stripe_test');assert.equal(result.amount,57500);assert.equal(result.client_secret,undefined)
 assert.equal(calls[0].url,'https://api.stripe.com/v1/payment_intents')
 assert.equal(calls[0].options.body.get('capture_method'),'manual');assert.equal(calls[0].options.body.has('confirm'),false)
 assert.equal(calls[0].options.body.get('transfer_group'),'wt_test_'+id)
 await client.createIntent(id,testQuote(500));assert.equal(calls[0].options.headers['Idempotency-Key'],calls[1].options.headers['Idempotency-Key'])
 await assert.rejects(client.createIntent(id,{...testQuote(500),customerTotalOre:1}))
 const live=stripeTestClient({enabled:true,key:'sk_test_fake'},async()=>({ok:true,json:async()=>({livemode:true})}))
 await assert.rejects(live.createIntent(id,testQuote(500)))
 console.log('Stripe test adapter rejects live keys and responses, uses stable idempotency, never confirms or transfers')
}
main().catch(e=>{console.error(e);process.exitCode=1})
