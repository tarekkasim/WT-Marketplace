// Run with: node apps/storefront/tests/wt-preview-catalogue.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../public/wt-preview.html'), 'utf8');
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
class Element {
  constructor(){this.children=[];this.value='';this.listeners={};this.textContent='';this.hidden=false;this.attrs={}}
  append(...els){this.children.push(...els)}
  replaceChildren(){this.children=[]}
  addEventListener(event, fn){this.listeners[event]=fn}
  setAttribute(key,value){this.attrs[key]=value}
  removeAttribute(key){delete this.attrs[key]}
  showModal(){} close(){} reset(){}
}
async function main(){
  const el={};
  const document={getElementById:id=>el[id]??=new Element(),createElement:()=>new Element()};
  let fail=false;
  let rows=[{id:'wt_demo_1',title:'Testuppdrag',category:'Transport',city:'Uppsala',amount:300,description:'Påhittat uppdrag'}];
  const fetch=async()=>({ok:!fail,json:async()=>({mode:'synthetic-read-only',tasks:rows})});
  const app=new Function('document','fetch','AbortSignal',script+';return {loadCatalogue,render,chooseMode};')(document,fetch,{timeout:()=>undefined});
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(el.connection.textContent,/Ansluten/);
  assert.equal(el.count.textContent,'1 uppdrag');
  assert.equal(el.grid.children[0].children[1].textContent,'Testuppdrag');
  el.search.value='finns inte';app.render();
  assert.match(el.grid.children[0].textContent,/Inga uppdrag/);
  el.search.value='';rows=[];await app.loadCatalogue();
  assert.equal(el.count.textContent,'0 uppdrag');
  fail=true;await app.loadCatalogue();
  assert.match(el.connection.textContent,/Kunde inte hämta/);
  assert.equal(el.retry.hidden,false);
  fail=false;await app.loadCatalogue();
  assert.equal(el.retry.hidden,true);
  assert.match(el.connection.textContent,/Ansluten/);
  console.log('Catalogue preview tests passed');
}
main().catch(error=>{console.error(error);process.exitCode=1});
