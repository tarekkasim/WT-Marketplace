import { testPaymentAction, PaymentError } from "../../../wt-marketplace/payment-simulation"
import { allowedTestEmail } from "../../../wt-marketplace/test-access"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { ICustomerModuleService } from "@medusajs/framework/types"
import { listMarket, marketAction, MarketError, type Db } from "../../../wt-marketplace/domain"

async function actor(req: AuthenticatedMedusaRequest) {
  const id = req.auth_context?.actor_id
  if(!id) throw new MarketError(401,"Logga in")
  const customer = await req.scope.resolve<ICustomerModuleService>(Modules.CUSTOMER).retrieveCustomer(id)
  if(!customer.has_account || !allowedTestEmail(customer.email)) throw new MarketError(403,"Endast syntetiska WorkTasker-testkonton tillåts")
  return id
}
async function run(req: AuthenticatedMedusaRequest,res: MedusaResponse,write:boolean) {
  res.setHeader("Cache-Control","no-store")
  if(process.env.WT_MARKETPLACE_ACCOUNT_TEST_ENABLED !== "true") return res.status(503).json({error:"Kontotestet är inte aktiverat"})
  try {
    const id=await actor(req)
    const db=req.scope.resolve<Db>(ContainerRegistrationKeys.PG_CONNECTION)
    if(write && (!req.body || typeof req.body !== "object" || Array.isArray(req.body))) throw new MarketError(400,"Ogiltig begäran")
    const body=req.body as Record<string,unknown>
    const paymentAction=write&&typeof body.action==="string"&&body.action.startsWith("payment_")
    const result=write?(paymentAction?await testPaymentAction(db,id,body):await marketAction(db,id,body)):await listMarket(db,id)
    return res.json(result)
  } catch(error) {
    if(error instanceof MarketError || error instanceof PaymentError) return res.status(error.status).json({error:error.message})
    return res.status(503).json({error:"Testtjänsten kunde inte slutföra begäran"})
  }
}
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse){return run(req,res,false)}
export async function POST(req:AuthenticatedMedusaRequest,res:MedusaResponse){return run(req,res,true)}
