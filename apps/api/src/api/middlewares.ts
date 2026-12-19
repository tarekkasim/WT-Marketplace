import { defineMiddlewares, authenticate, type MedusaRequest, type MedusaResponse, type MedusaNextFunction } from "@medusajs/framework/http"

const previewOrigin="https://wt-marketplace-preview.onrender.com"
function wtCors(req:MedusaRequest,res:MedusaResponse,next:MedusaNextFunction) {
  res.setHeader("Vary","Origin")
  if(req.headers.origin === previewOrigin){
    res.setHeader("Access-Control-Allow-Origin",previewOrigin)
    res.setHeader("Access-Control-Allow-Headers","Authorization, Content-Type")
    res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS")
  }
  if(req.method==="OPTIONS")return res.status(204).end()
  return next()
}
export default defineMiddlewares({
  routes:[
    {matcher:"/wt-marketplace/*",middlewares:[wtCors]},
    {matcher:"/wt-marketplace/register",middlewares:[authenticate("customer",["bearer"],{allowUnregistered:true})]},
    {matcher:"/wt-marketplace/market",middlewares:[authenticate("customer",["bearer"])]},
    {matcher:"/wt-marketplace/admin",middlewares:[authenticate("user",["bearer"])]},
  ],
})
