import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WT_TEST_TASK_MODULE } from "../../../modules/wt-test-task"
import type WtTestTaskService from "../../../modules/wt-test-task/service"

// Public, strictly synthetic, read-only catalogue. Never use for real user data.
// No credentials are sent from the preview, and no mutation API is exposed here.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Access-Control-Allow-Origin", "https://wt-marketplace-preview.onrender.com")
  res.setHeader("Cache-Control", "public, max-age=60")
  const service = req.scope.resolve<WtTestTaskService>(WT_TEST_TASK_MODULE)
  const rows = await service.listWtTestTasks(
    { id: ["wt_demo_1", "wt_demo_2", "wt_demo_3", "wt_demo_4", "wt_demo_5"] },
    { take: 5, order: { id: "ASC" } }
  )
  res.json({ tasks: rows.map(({ id, title, category, city, amount, description }) =>
    ({ id, title, category, city, amount, description })), mode: "synthetic-read-only" })
}
