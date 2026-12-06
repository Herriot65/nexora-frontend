import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4242,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:true}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4242/tests/trade-form.html?custom=1');
  const cdp=await page.context().newCDPSession(page);
  async function pull(locator,distance){const b=await locator.boundingBox(),x=b.x+b.width/2,y=b.y+10;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=10;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+distance*i/10}]});await page.waitForTimeout(20);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  const side=page.getByRole('combobox',{name:'Side',exact:true});await side.click();let panel=page.getByRole('dialog',{name:'Side options',exact:true});await panel.waitFor();await panel.getByRole('option',{name:'BUY',exact:true}).click();await side.click();
  if(width<640){
   await pull(panel.locator('[data-sheet-grabber]'),18);assert.equal(await panel.isVisible(),true,'Small pulls must return to position');
   await pull(panel.locator('[data-sheet-grabber]'),110);await panel.waitFor({state:'hidden'});assert.match(await side.innerText(),/BUY/);
   await side.click();await pull(panel.locator('[data-option-scroll]'),110);await panel.waitFor({state:'hidden'});assert.match(await side.innerText(),/BUY/);
  }else await page.keyboard.press('Escape');
  const geometry=[];
  for(const label of ['Entry date/time','Exit date/time']){
   await page.getByRole('button',{name:label,exact:true}).click();const calendar=page.locator('.trade-date-popover');await calendar.waitFor();
   if(width<640){assert.equal(await calendar.locator('[data-sheet-grabber]').count(),1);assert.equal(await calendar.evaluate(el=>el===document.activeElement),true);}
   const b=await calendar.boundingBox();geometry.push(b);assert.ok(b.x>=0&&b.x+b.width<=width+1);assert.ok(b.y+b.height<=845);
   const grid=await calendar.locator('.rdp-month_grid').boundingBox(),root=await calendar.locator('.rdp-root').boundingBox();
   assert.ok(Math.abs(grid.x-root.x)<2&&Math.abs(grid.width-root.width)<2,'Calendar must fill the available width');
   const columns=await calendar.locator('.rdp-weekdays th').evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width));
   assert.equal(columns.length,7);assert.ok(Math.max(...columns)-Math.min(...columns)<2,'Calendar columns must have equal widths');
   assert.equal(await page.getByText('Optional screenshots and commentary for before, during, and after your trade.',{exact:true}).count(),0);
   if(width===390)await page.screenshot({path:'/workspace/scratch/mobile-entry-preview/full-width-calendar.png'});
   assert.equal(await calendar.locator('.rdp-month_grid').count(),1);await calendar.getByRole('button',{name:'Now',exact:true}).click();
   await calendar.getByRole('combobox',{name:`${label} hour`,exact:true}).click();await page.getByRole('option',{name:'12',exact:true}).click();
   await calendar.getByRole('combobox',{name:`${label} minute`,exact:true}).click();await page.getByRole('option',{name:'30',exact:true}).click();
   if(width<640){await pull(calendar.locator('[data-sheet-grabber]'),110);await calendar.waitFor({state:'hidden'});}else await calendar.getByRole('button',{name:'Done',exact:true}).click();
   assert.match(await page.getByRole('button',{name:label,exact:true}).innerText(),/12:30/);
  }
  if(width<640){assert.ok(Math.abs(geometry[0].height-geometry[1].height)<2,'Calendars must have identical mobile layout');assert.ok(Math.abs(geometry[0].y-geometry[1].y)<2);}
  assert.equal(await page.evaluate(()=>window.__tradeSaves),0);assert.deepEqual(errors,[]);await cdp.detach();await page.close();
 }
 console.log('PASS: pull-down dismissal, short-pull recovery, list pull dismissal, unchanged selections, matching entry/exit calendars and working date/time controls at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
