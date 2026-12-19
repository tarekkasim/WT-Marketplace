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
  const published={id:'wt_demo_published_1',title:'Test: Spara',category:'Transport',city:'Uppsala',amount:350,description:'Fördefinierat exempel'};
  let saved=false, failWrite=false, posts=0;
  const fetch=async(url,options={})=>{
    if(url.endsWith('/published-example')){
      if(options.method==='POST'){
        posts++;
        if(failWrite)return {ok:false};
        saved=true;
      }
      return {ok:true,json:async()=>({mode:'synthetic-fixed-example',task:saved?published:null})};
    }
    return {ok:!fail,json:async()=>({mode:'synthetic-read-only',tasks:rows})};
  };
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
  failWrite=true;await el['save-example'].listeners.click();
  assert.match(el['save-example-status'].textContent,/Kunde inte/);
  assert.equal(el.count.textContent,'0 uppdrag');
  failWrite=false;await el['save-example'].listeners.click();
  assert.equal(el.count.textContent,'1 uppdrag');
  assert.match(el.status.textContent,/sparat i databasen/);
  await el['save-example'].listeners.click();
  assert.equal(el.count.textContent,'1 uppdrag');
  assert.equal(posts,3);
  await app.loadCatalogue();
  assert.equal(el.count.textContent,'1 uppdrag');
  assert.equal(el.grid.children[0].children[1].textContent,published.title);
  console.log('Catalogue and synthetic publication preview tests passed');
}
main().catch(error=>{console.error(error);process.exitCode=1});
