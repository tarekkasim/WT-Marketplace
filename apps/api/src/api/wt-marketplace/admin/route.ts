import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { Db } from "../../../wt-marketplace/domain"
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse) {
  res.setHeader("Cache-Control","no-store")
  if(process.env.WT_MARKETPLACE_ACCOUNT_TEST_ENABLED !== "true") return res.status(503).json({error:"Kontotestet är inte aktiverat"})
  if(!req.auth_context?.actor_id) return res.status(401).json({error:"Administratörsinloggning krävs"})
  const db=req.scope.resolve<Db>(ContainerRegistrationKeys.PG_CONNECTION)
  const tasks=await db.raw("SELECT status,count(*)::int AS count FROM wt_market_task GROUP BY status ORDER BY status")
  const applications=await db.raw("SELECT count(*)::int AS count FROM wt_market_application")
  const payments=await db.raw("SELECT status,count(*)::int AS count FROM wt_test_payment WHERE mode=\'simulation\' GROUP BY status ORDER BY status")
  return res.json({tasks:tasks.rows,applications:applications.rows[0].count,payments:payments.rows})
}
