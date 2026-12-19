import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WT_TEST_TASK_MODULE } from "../../../modules/wt-test-task"
import type WtTestTaskService from "../../../modules/wt-test-task/service"

// Public demo only: not a customer publishing endpoint. Never accept user content.
// At most one immutable synthetic record can be created, even with repeated clicks.
const origin = "https://wt-marketplace-preview.onrender.com"
const example = {
  id: "wt_demo_published_1",
  title: "Test: Hjälp att flytta en fåtölj",
  category: "Transport",
  city: "Uppsala",
  amount: 350,
  description: "Fördefinierat exempel – ingen riktig beställning eller betalning.",
}
function headers(res: MedusaResponse) {
  res.setHeader("Access-Control-Allow-Origin", origin)
  res.setHeader("Cache-Control", "no-store")
  res.setHeader("Vary", "Origin")
}
async function find(service: WtTestTaskService) {
  const rows = await service.listWtTestTasks({ id: [example.id] }, { take: 1 })
  const row = rows[0]
  if (!row) return null
  const { id, title, category, city, amount, description } = row
  return { id, title, category, city, amount, description }
}
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  headers(res)
  const service = req.scope.resolve<WtTestTaskService>(WT_TEST_TASK_MODULE)
  return res.json({ mode: "synthetic-fixed-example", task: await find(service) })
}
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  headers(res)
  if (req.headers.origin !== origin) {
    return res.status(403).json({ error: "Preview origin required" })
  }
  if (req.body != null && (typeof req.body !== "object" || Object.keys(req.body).length !== 0)) {
    return res.status(400).json({ error: "Custom content is not accepted" })
  }
  const service = req.scope.resolve<WtTestTaskService>(WT_TEST_TASK_MODULE)
  const existing = await find(service)
  if (existing) return res.status(200).json({ mode: "synthetic-fixed-example", task: existing, created: false })
  try {
    await service.createWtTestTasks(example)
  } catch (error) {
    // A concurrent request may have already created the same primary key.
    const concurrent = await find(service)
    if (!concurrent) throw error
    return res.status(200).json({ mode: "synthetic-fixed-example", task: concurrent, created: false })
  }
  const task = await find(service)
  if (!task) return res.status(503).json({ error: "Could not verify saved example" })
  return res.status(201).json({ mode: "synthetic-fixed-example", task, created: true })
}
