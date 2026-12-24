import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {mkdir} from 'node:fs/promises';
// Every trade field shows its type's icon, and trades with list and document custom fields save.
const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Clean retest'}]}]};
const definitions=[
 {id:1,section:'setup',label:'Tags',field_type:'multiselect',options:[{id:'a',label:'Trend'},{id:'b',label:'News'}]},
 {id:2,section:'setup',label:'Review',field_type:'longtext',options:[]},
 {id:3,section:'setup',label:'Charts',field_type:'files',options:[]},
 {id:4,section:'setup',label:'Grade',field_type:'rating',options:[]},
 {id:5,section:'setup',label:'Reviewed on',field_type:'date',options:[]},
 {id:6,section:'setup',label:'Plan followed',field_type:'boolean',options:[]},
 {id:7,section:'setup',label:'Regime',field_type:'select',options:[{id:'r',label:'Ranging'}]},
 {id:8,section:'setup',label:'Slippage',field_type:'number',options:[]},
 {id:9,section:'setup',label:'Remark',field_type:'text',options:[]},
];
const icons={Asset:'circle-chevron-down',Side:'circle-chevron-down',Status:'circle-chevron-down',Commission:'hash',Session:'circle-chevron-down',Setup:'circle-chevron-down',Emotion:'list-checks',Mistake:'list-checks','Entry date/time':'calendar',Risk:'hash','General trade notes':'text-align-start','Trade Screenshots':'image',
 Tags:'list-checks',Review:'text-align-start',Charts:'image',Grade:'star','Reviewed on':'calendar','Plan followed':'square-check',Regime:'circle-chevron-down',Slippage:'hash',Remark:'type'};
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4291,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/trade-form',{recursive:true});
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage();page.setDefaultTimeout(8000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const url='http://127.0.0.1:4291/tests/trade-form.html?edit=1&custom=1';await page.goto(url);
  await page.evaluate(([definitions,doc])=>{
   localStorage.setItem('fixture-custom-definitions',JSON.stringify(definitions));
   localStorage.setItem('fixture-custom-trade',JSON.stringify({id:1,asset:{id:1,symbol:'EURUSD'},side:'BUY',risk_percent:1,entry_datetime:'2026-11-03T10:45:32.123Z',exit_datetime:'2026-11-03T11:30:00Z',emotions:[],mistakes:[],screenshots:[],status:null,custom_fields:{1:['a','b'],2:doc,3:[12]}}));
  },[definitions,doc]);await page.reload();
  await page.getByRole('button',{name:'Property settings for Tags',exact:true}).waitFor();
  const shown=await page.locator('button[aria-label^="Property settings for "]').evaluateAll(items=>Object.fromEntries(items.map(item=>[item.getAttribute('aria-label').slice(22),[...item.querySelectorAll('svg')].map(svg=>svg.getAttribute('class')).join(' ')])));
  await page.screenshot({path:`artifacts/trade-form/field-icons-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Property settings for Review',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:`artifacts/trade-form/field-icons-lower-${width}.png`});
  for(const [label,icon] of Object.entries(icons))assert.match(shown[label]??'',new RegExp(`lucide-${icon}(\\s|$)`),`${width}px: ${label}`);
  for(const [label,icon] of Object.entries(shown))assert.ok(icon,`${width}px: ${label} has no icon`);
  // Every value sits level with its field name, and the rating's total stays inside the form.
  const offsets=await page.evaluate(()=>['Side','Session','Commission'].map(name=>{const label=document.querySelector(`[aria-label="Property settings for ${name}"]`).getBoundingClientRect(),row=document.querySelector(`[aria-label="Property settings for ${name}"]`).closest('.trade-property'),value=row.querySelector('.trade-property-value input,.trade-property-value button').getBoundingClientRect();return Math.abs(label.top+label.height/2-value.top-value.height/2);}));
  assert.ok(offsets.every(offset=>offset<=1.5),`${width}px: values out of line ${offsets}`);
  assert.ok(await page.locator('.trade-property-value output').last().evaluate(output=>output.getBoundingClientRect().right<=innerWidth),`${width}px: rating cut off`);
  // The unfilled Remark is edited so the form has something to save beside the list and document values.
  await page.getByRole('textbox',{name:'Remark',exact:true}).fill('ok');
  await page.getByRole('button',{name:/^(Save|Update)/}).first().click();
  await page.waitForFunction(()=>window.__tradeSaves>0);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture-custom-trade')).custom_fields);
  assert.deepEqual(saved[1],['a','b']);assert.equal(saved[2].type,'doc');assert.deepEqual(saved[3],[12]);assert.equal(saved[9],'ok');
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: every trade field shows its type icon, and multi-select, long text and image fields save at 390/1280px.');
}finally{await browser?.close();await server.close();}
