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

import type { Db } from "./domain"
export class PaymentError extends Error {
  status:number
  constructor(status:number,message:string){super(message);this.status=status}
}
function paymentId(value:unknown):string{
  if(typeof value!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw new PaymentError(400,"Ogiltigt id")
  return value
}
const paymentFields="task_id,mode,currency,worker_ore,fee_bps,platform_fee_ore,customer_total_ore,status,updated_at"
const actions=["quote","authorize","capture","cancel","refund","simulate_payout"] as const
type LedgerAction=typeof actions[number]
export async function testPaymentAction(db:Db,actor:string,body:Record<string,unknown>){
  const taskId=paymentId(body.task_id)
  if(typeof body.action!=="string"||!body.action.startsWith("payment_"))throw new PaymentError(400,"Ogiltig testbetalningsåtgärd")
  const action=body.action.slice(8)
  if(action!=="get"&&!actions.includes(action as LedgerAction))throw new PaymentError(400,"Ogiltig testbetalningsåtgärd")
  const requestId=action==="get"?null:paymentId(body.request_id)
  return db.transaction(async trx=>{
    // All operations for a task lock the same row, including completion through marketAction.
    const task=(await trx.raw("SELECT id,owner_id,amount,status FROM wt_market_task WHERE id=? FOR UPDATE",[taskId])).rows[0]
    if(!task)throw new PaymentError(404,"Uppdraget hittades inte")
    if(task.owner_id!==actor)throw new PaymentError(403,"Endast uppdragsägaren har behörighet")
    const read=async()=> (await trx.raw("SELECT "+paymentFields+" FROM wt_test_payment WHERE task_id=?",[taskId])).rows[0]??null
    let payment=await read()
    if(action==="get")return {mode:"simulation",payment}
    const prior=(await trx.raw("SELECT action,resulting_status FROM wt_test_payment_event WHERE task_id=? AND request_id=?",[taskId,requestId])).rows[0]
    if(prior){
      if(prior.action!==action)throw new PaymentError(409,"Åtgärds-ID används redan för en annan åtgärd")
      return {mode:"simulation",payment,event:prior,replayed:true}
    }
    const duplicate=(await trx.raw("SELECT action,resulting_status FROM wt_test_payment_event WHERE task_id=? AND action=?",[taskId,action])).rows[0]
    if(duplicate)throw new PaymentError(409,"Åtgärden har redan genomförts. Uppdatera teststatusen.")
    let status:TestPaymentStatus
    if(action==="quote"){
      if(payment||task.status!=="assigned")throw new PaymentError(409,"Testofferten kan bara skapas för ett tilldelat uppdrag")
      const q=testQuote(task.amount)
      await trx.raw("INSERT INTO wt_test_payment(task_id,worker_ore,fee_bps,platform_fee_ore,customer_total_ore) VALUES (?,?,?,?,?)",[taskId,q.workerOre,q.feeBps,q.platformFeeOre,q.customerTotalOre])
      status="quoted"
    }else{
      if(!payment)throw new PaymentError(409,"Skapa en testoffert först")
      try{status=transitionTestPayment(payment.status as TestPaymentStatus,action as TestPaymentEvent,task.status)}
      catch{throw new PaymentError(409,"Åtgärden är inte tillåten i aktuell teststatus")}
      await trx.raw("UPDATE wt_test_payment SET status=?,updated_at=now() WHERE task_id=?",[status,taskId])
    }
    await trx.raw("INSERT INTO wt_test_payment_event(task_id,request_id,action,resulting_status) VALUES (?,?,?,?)",[taskId,requestId,action,status])
    payment=await read()
    return {mode:"simulation",payment,event:{action,resulting_status:status},replayed:false}
  })
}
