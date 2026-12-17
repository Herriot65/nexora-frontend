import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import {chromium} from './support/browser.mjs';
import {journal,rows} from './chart-reference-fixtures.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4263,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true});await mkdir('artifacts/recent-trade-labels',{recursive:true});
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900}});const details=[],errors=[];
  await context.addInitScript(()=>{
   localStorage.setItem('access','recent-label-test');localStorage.setItem('nexora_language','en-US');
   localStorage.setItem('nexora_option_appearance:1:1:trade-status',JSON.stringify({WIN:{label:'TP'},LOSS:{label:'SL'}}));
   localStorage.setItem('nexora_option_appearance:1:1:trade-side',JSON.stringify({'BUY LIMIT':{label:'Buy at support'}}));
  });
  await context.route(url=>url.pathname.startsWith('/api/'),route=>{
   const url=new URL(route.request().url()),p=url.pathname,match=p.match(/\/trades\/(\d+)\/$/);let data=[];
   if(p==='/api/auth/me/')data={id:1,email:'review@example.test',timezone:'UTC'};
   else if(p==='/api/journals/')data=[journal];else if(p==='/api/journals/1/')data=journal;
   else if(p.endsWith('/custom-fields/'))data=[{id:91,label:'BUY side labels',field_type:'select',options:['BUY LIMIT']}];
   else if(match){details.push(Number(match[1]));data={...rows.find(row=>row.id===Number(match[1])),custom_fields:{'91':'BUY LIMIT'}};}
   else if(p.endsWith('/trades/'))data={results:rows,count:rows.length,next:null,previous:null};
   return route.fulfill({json:data});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4263/dashboard?journal=1');
  const table=page.getByRole('table',{name:'Recent trades in the selected period',exact:true});await table.waitFor();
  for(const label of ['Date','Asset','Side','Status','Net result'])await table.getByRole('columnheader',{name:label,exact:true}).waitFor();
  for(const label of ['Symbol','Direction','Result'])assert.equal(await table.getByRole('columnheader',{name:label,exact:true}).count(),0);
  await table.getByText('Buy at support',{exact:true}).first().waitFor();assert.equal(await table.getByText('Buy at support',{exact:true}).count(),5);
  assert.ok(await table.getByText('TP',{exact:true}).count()>0);assert.ok(await table.getByText('SL',{exact:true}).count()>0);
  assert.equal(details.length,5,'Only five recent trades need full label data');assert.equal(new Set(details).size,5);
  await table.screenshot({path:`artifacts/recent-trade-labels/${width}.png`});assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: Recent trades uses Asset/Side/Status, custom Side labels, status aliases, and a bounded five-trade detail fetch on desktop/mobile.');
}finally{await browser?.close();await server.close();}
