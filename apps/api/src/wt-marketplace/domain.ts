import { randomUUID } from "node:crypto"

export class MarketError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status=status }
}
export const cities = ["Uppsala", "Stockholm", "Västerås"]
export const categories = ["Transport", "Flytthjälp", "Montering", "Trädgård", "Städning", "Övrigt"]
export function validId(value: unknown): string {
  if(typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new MarketError(400,"Ogiltigt id")
  return value
}
export function taskFields(body: Record<string, unknown>) {
  const title = typeof body.title === "string" ? body.title.trim() : ""
  const description = typeof body.description === "string" ? body.description.trim() : ""
  const category = body.category
  const city = body.city
  const amount = body.amount
  if(title.length < 5 || title.length > 70 || description.length < 10 || description.length > 400 ||
    typeof category !== "string" || !categories.includes(category) ||
    typeof city !== "string" || !cities.includes(city) ||
    typeof amount !== "number" || !Number.isInteger(amount) || amount < 100 || amount > 20000)
    throw new MarketError(400,"Kontrollera titel, beskrivning, kategori, ort och ersättning")
  return {title, description, category, city, amount}
}
export function assertOwner(task: {owner_id: string}, actor: string) {
  if(task.owner_id !== actor) throw new MarketError(403,"Endast uppdragsägaren har behörighet")
}
export function assertCanApply(task: {owner_id: string,status: string}, actor: string) {
  if(task.owner_id === actor) throw new MarketError(403,"Du kan inte ansöka om ditt eget uppdrag")
  if(task.status !== "open") throw new MarketError(409,"Uppdraget är inte längre öppet")
}
export function assertTransition(status: string, action: string) {
  if(!((status === "open" && ["assign","cancel"].includes(action)) || (status === "assigned" && action === "complete"))) throw new MarketError(409,"Ogiltig statusövergång")
}
export type Db = {
  raw(sql: string, bindings?: unknown[]): Promise<{rows: Record<string, any>[]}>
  transaction<T>(handler: (trx: Db) => Promise<T>): Promise<T>
}
const fields = "id,title,description,category,city,amount,status,created_at"
export async function listMarket(db: Db, actor: string) {
  const open = await db.raw("SELECT "+fields+" FROM wt_market_task WHERE status='open' ORDER BY created_at DESC LIMIT 100")
  const own = await db.raw("SELECT "+fields+",assigned_application_id FROM wt_market_task WHERE owner_id=? ORDER BY created_at DESC LIMIT 100",[actor])
  const applications = await db.raw("SELECT a.id AS application_id,t.id,t.title,t.city,t.amount,t.status,(t.assigned_application_id=a.id) AS selected FROM wt_market_application a JOIN wt_market_task t ON t.id=a.task_id WHERE a.worker_id=? ORDER BY a.created_at DESC LIMIT 100",[actor])
  return {open:open.rows,own:own.rows,applications:applications.rows}
}
export async function marketAction(db: Db, actor: string, body: Record<string, unknown>) {
  if(body.action === "publish") {
    const data=taskFields(body)
    return db.transaction(async trx=>{
    await trx.raw("SELECT pg_advisory_xact_lock(hashtext(?))",[actor])
    const count=await trx.raw("SELECT count(*)::int AS count FROM wt_market_task WHERE owner_id=?",[actor])
    if(count.rows[0].count>=20)throw new MarketError(429,"Testkontot har nått uppdragsgränsen")
    const result=await trx.raw("INSERT INTO wt_market_task (id,owner_id,title,description,category,city,amount) VALUES (?,?,?,?,?,?,?) RETURNING "+fields,[randomUUID(),actor,data.title,data.description,data.category,data.city,data.amount])
    return {task:result.rows[0]}
    })
  }
  const taskId=validId(body.task_id)
  if(body.action === "applicants") {
    const owned=await db.raw("SELECT owner_id FROM wt_market_task WHERE id=?",[taskId])
    if(!owned.rows.length)throw new MarketError(404,"Uppdraget hittades inte")
    assertOwner(owned.rows[0] as {owner_id:string},actor)
    const rows=await db.raw("SELECT a.id,a.created_at FROM wt_market_application a JOIN wt_market_task t ON t.id=a.task_id WHERE t.id=? AND t.owner_id=? ORDER BY a.created_at LIMIT 100",[taskId,actor])
    return {applicants:rows.rows}
  }
  return db.transaction(async trx=>{
    const found=await trx.raw("SELECT id,owner_id,status,assigned_application_id FROM wt_market_task WHERE id=? FOR UPDATE",[taskId])
    const task=found.rows[0] as {owner_id:string,status:string,assigned_application_id:string|null}|undefined
    if(!task) throw new MarketError(404,"Uppdraget hittades inte")
    if(body.action === "apply") {
      assertCanApply(task,actor)
      await trx.raw("INSERT INTO wt_market_application(id,task_id,worker_id) VALUES (?,?,?) ON CONFLICT(task_id,worker_id) DO NOTHING",[randomUUID(),taskId,actor])
      const row=await trx.raw("SELECT id FROM wt_market_application WHERE task_id=? AND worker_id=?",[taskId,actor])
      return {application_id:row.rows[0].id}
    }
    assertOwner(task,actor)
    const action=String(body.action)
    assertTransition(task.status,action)
    if(action==="assign"){
      const application=validId(body.application_id)
      const found=await trx.raw("SELECT id FROM wt_market_application WHERE task_id=? AND id=?",[taskId,application])
      if(!found.rows.length) throw new MarketError(404,"Ansökan hittades inte")
      await trx.raw("UPDATE wt_market_task SET status='assigned',assigned_application_id=? WHERE id=? AND owner_id=? AND status='open'",[application,taskId,actor])
      return {status:"assigned"}
    }
    const status=action==="complete"?"completed":"cancelled"
    await trx.raw("UPDATE wt_market_task SET status=? WHERE id=? AND owner_id=?",[status,taskId,actor])
    return {status}
  })
}
