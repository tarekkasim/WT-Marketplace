const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path")
const html=fs.readFileSync(path.join(__dirname,"../public/wt-account-test.html"),"utf8")
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
class E {
 constructor(){this.value="";this.textContent="";this.hidden=false;this.children=[];this.handlers={}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 addEventListener(event,handler){this.handlers[event]=handler}
 reset(){}
}
const els={}
const document={getElementById:id=>els[id]??=new E(),createElement:()=>new E()}
const requests=[]
const task={id:"00000000-0000-4000-8000-000000000001",title:"Testuppdrag",description:"En syntetisk beskrivning",city:"Uppsala",amount:350,status:"open"}
let fail=false
async function fetch(url,options){
 const body=options.body?JSON.parse(options.body):null
 requests.push({url,method:options.method,body,headers:options.headers})
 if(fail)return {ok:false,status:401,json:async()=>({message:"Unauthorized"})}
 if(body?.action?.startsWith("payment_"))return {ok:true,json:async()=>({mode:"simulation",payment:body.action==="payment_get"?null:{status:"quoted",worker_ore:50000,platform_fee_ore:7500,customer_total_ore:57500,fee_bps:1500}})}
 if(url.includes("/auth/"))return {ok:true,json:async()=>({token:"synthetic-token"})}
 if(url.endsWith("/market")&&options.method==="GET")return {ok:true,json:async()=>({open:[task],own:[],applications:[]})}
 return {ok:true,json:async()=>({})}
}
const app=new Function("document","fetch","AbortSignal","crypto",script+";return {signIn,refresh,action,clearAccount,credentials,perform,paymentPanel};")(document,fetch,{timeout:()=>undefined},require("node:crypto"))
async function main(){
 document.getElementById('email').value="real@example.com";document.getElementById('password').value="not-real-password";assert.throws(()=>app.credentials())
 els.email.value="wt-test-worker@example.invalid";els.password.value="test-password-123"
 await app.signIn(app.credentials())
 assert.equal(els.workspace.hidden,false);assert.equal(els.password.value,"")
 assert.equal(requests[1].headers.Authorization,"Bearer synthetic-token")
 assert.equal(els.open.children.length,1)
 await app.action({action:"apply",task_id:task.id})
 assert.ok(requests.some(r=>r.body?.action==="apply"))
 const panel=new E();await app.paymentPanel({...task,status:"assigned"},panel);assert.equal(panel.children.at(-1).textContent,"Skapa testoffert");
 await app.paymentPanel({...task,status:"assigned"},panel,"quote");assert.ok(panel.children.some(x=>x.textContent.includes("Serviceavgift")||x.textContent.includes("serviceavgift")));const quote=requests.at(-1).body;
 await app.paymentPanel({...task,status:"assigned"},panel,"quote");assert.equal(requests.at(-1).body.request_id,quote.request_id);assert.ok(panel.children.some(x=>x.textContent==="Simulera reservation"));
 fail=true;await app.perform(app.refresh,false);assert.equal(els.workspace.hidden,false);assert.match(els.status.textContent,/Unauthorized/);
 await app.perform(app.refresh);assert.equal(els.workspace.hidden,true);assert.match(els.status.textContent,/Sessionen/)
 app.clearAccount();assert.equal(els.open.children.length,0)
 console.log("Account UI mock login, auth header, application, expiry and logout passed")
}
main().catch(e=>{console.error(e);process.exitCode=1})
