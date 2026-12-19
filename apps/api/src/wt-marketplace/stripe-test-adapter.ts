// WorkTasker Stripe Connect sandbox adapter. Not wired to an HTTP route.
// This adapter never accepts a live key, never confirms a card, and never creates a transfer.
import type {TestQuote} from "./payment-simulation"
type Fetcher=(url:string,options:RequestInit)=>Promise<Response>
export type StripeTestConfig={enabled:boolean;key:string|undefined}
export function stripeTestClient(config:StripeTestConfig,fetcher:Fetcher=fetch){
 if(!config.enabled||typeof config.key!=="string"||! /^(sk|rk)_test_[a-zA-Z0-9_]+$/.test(config.key))throw new Error("Stripe sandbox is disabled or test key is invalid")
 const key=config.key
 return {
  async createIntent(taskId:string,quote:TestQuote){
   if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(taskId)||quote.mode!=="simulation"||quote.currency!=="sek"||
    !Number.isSafeInteger(quote.customerTotalOre)||!Number.isSafeInteger(quote.workerOre)||!Number.isSafeInteger(quote.platformFeeOre)||
    quote.workerOre<10000||quote.workerOre>2000000||quote.platformFeeOre<0||!Number.isInteger(quote.feeBps)||quote.feeBps<0||quote.feeBps>10000||quote.platformFeeOre!==Math.round(quote.workerOre*quote.feeBps/10000)||quote.customerTotalOre!==quote.workerOre+quote.platformFeeOre)throw new Error("Invalid sandbox quote")
   const body=new URLSearchParams({amount:String(quote.customerTotalOre),currency:"sek",capture_method:"manual",transfer_group:"wt_test_"+taskId,"payment_method_types[]":"card","metadata[worktasker_test_task]":taskId})
   const response=await fetcher("https://api.stripe.com/v1/payment_intents",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"wt-test-intent-"+taskId},body,redirect:"error",signal:AbortSignal.timeout(20000)})
   if(!response.ok)throw new Error("Stripe sandbox request failed")
   const result=await response.json()
   if(result.livemode!==false||typeof result.id!=="string"||!/^pi_[a-zA-Z0-9]+$/.test(result.id)||result.currency!=="sek"||result.amount!==quote.customerTotalOre||result.capture_method!=="manual"||result.transfer_group!=="wt_test_"+taskId)throw new Error("Unexpected sandbox response")
   // No client secret, card details, raw response or API key returned by this unconnected adapter.
   return {id:result.id,mode:"stripe_test" as const,status:String(result.status),amount:result.amount,currency:"sek" as const}
  }
 }
}
