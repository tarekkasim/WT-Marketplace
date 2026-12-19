import { allowedTestEmail } from "../../../wt-marketplace/test-access"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows"
export async function POST(req:AuthenticatedMedusaRequest,res:MedusaResponse) {
  res.setHeader("Cache-Control","no-store")
  if(process.env.WT_MARKETPLACE_ACCOUNT_TEST_ENABLED !== "true") return res.status(503).json({error:"Kontotestet är inte aktiverat"})
  const identity=req.auth_context?.auth_identity_id
  if(!identity || req.auth_context?.actor_id) return res.status(403).json({error:"Registreringstoken krävs"})
  const email=(req.body as {email?:unknown}|undefined)?.email
  if(typeof email!=="string" || email.length>100 || !allowedTestEmail(email)) return res.status(400).json({error:"Använd endast wt-test-namn@example.invalid"})
  try {
    const {result}=await createCustomerAccountWorkflow(req.scope).run({input:{authIdentityId:identity,customerData:{email,first_name:"WT",last_name:"Test"}}})
    return res.status(201).json({id:result.id})
  }catch{return res.status(400).json({error:"Kontot kunde inte skapas. Försök logga in."})}
}
