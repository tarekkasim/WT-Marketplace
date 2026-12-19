import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WT_TEST_TASK_MODULE } from "../../../modules/wt-test-task"
import type WtTestTaskService from "../../../modules/wt-test-task/service"
import { GET as listTasks } from "../tasks/route"

// Lightweight readiness check for Render. The real catalogue is separately
// tested against Neon; avoid polling Postgres every few seconds on the free tier.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  try {
    const service = req.scope.resolve<WtTestTaskService>(WT_TEST_TASK_MODULE)
    if (typeof listTasks !== "function" || typeof service.listWtTestTasks !== "function") {
      return res.status(503).json({ ready: false })
    }
    return res.status(200).json({ ready: true, mode: "synthetic-read-only" })
  } catch {
    return res.status(503).json({ ready: false })
  }
}
