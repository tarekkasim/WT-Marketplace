// WorkTasker payment-domain prototype. No gateway, money movement, or production pricing.
export const TEST_FEE_BPS=1500
export type TestPaymentStatus="quoted"|"authorized"|"captured"|"cancelled"|"refunded"|"payout_simulated"
export type TestQuote={mode:"simulation";currency:"sek";workerOre:number;platformFeeOre:number;customerTotalOre:number;feeBps:number}
export function testQuote(workerKronor:unknown):TestQuote{
 if(typeof workerKronor!=="number"||!Number.isInteger(workerKronor)||workerKronor<100||workerKronor>20000)throw new Error("Ogiltig testrekommenderad ersättning")
 const workerOre=workerKronor*100
 const platformFeeOre=Math.round(workerOre*TEST_FEE_BPS/10000)
 return {mode:"simulation",currency:"sek",workerOre,platformFeeOre,customerTotalOre:workerOre+platformFeeOre,feeBps:TEST_FEE_BPS}
}
export type TestPaymentEvent="authorize"|"capture"|"cancel"|"refund"|"simulate_payout"
export function transitionTestPayment(status:TestPaymentStatus,event:TestPaymentEvent,taskStatus:string):TestPaymentStatus{
 // Capture and payout require a completed task. Cancellation and refunds do not transfer money.
 if(status==="quoted"&&event==="authorize"&&taskStatus==="assigned")return "authorized"
 if((status==="quoted"||status==="authorized")&&event==="cancel")return "cancelled"
 if(status==="authorized"&&event==="capture"&&taskStatus==="completed")return "captured"
 if(status==="captured"&&event==="refund")return "refunded"
 if(status==="captured"&&event==="simulate_payout"&&taskStatus==="completed")return "payout_simulated"
 throw new Error("Ogiltig betalningsstatus eller uppdragsstatus")
}
