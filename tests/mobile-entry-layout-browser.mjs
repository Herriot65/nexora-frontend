import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{"import.meta.env.VITE_USE_MOCK":JSON.stringify("true")},server:{host:'127.0.0.1',port:4230,strictPort:true}});
await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true,channel:'chrome'});
 for(const width of [320,390,600]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{const own=JSON.stringify(Array.from({length:14},(_,i)=>({id:i+1,section:'setup',label:`Own field ${i+1}`,field_type:['text','number','select'][i%3],options:i%3===2?['One','Two']:[]})));for(const key of ['fixture-custom-definitions','journal_custom_fields_1'])if(!localStorage.getItem(key))localStorage.setItem(key,own);});// The trader's own fields give the core form enough rows to check.
  await page.goto('http://127.0.0.1:4230/tests/trade-form.html?custom=1');
  assert.equal(await page.getByRole('button',{name:'Customize fields',exact:true}).count(),0);
  assert.equal(await page.getByRole('heading',{name:'Execution',exact:true}).count(),0);
  await page.getByRole('button',{name:'Add custom field',exact:true}).click();
  assert.equal(await page.getByRole('combobox',{name:'Section',exact:true}).count(),0);
  await page.getByRole('textbox',{name:'Field name',exact:true}).fill('Market condition');
  await page.getByRole('button',{name:'Add field',exact:true}).click();
  await page.getByRole('textbox',{name:'Market condition',exact:true}).fill('Trending');
  assert.equal(await page.evaluate(()=>window.__tradeSaves),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const columns=await page.locator('.trade-panel-flat section > .grid').evaluateAll(grids=>grids.map(grid=>getComputedStyle(grid).gridTemplateColumns));
  assert.ok(columns.every(value=>value.split(' ').length===1));
  const rows=await page.locator('.trade-panel-flat .trade-property:not(.trade-property-document)').evaluateAll(rows=>rows.map(row=>{
    const label=row.querySelector('.trade-property-heading').getBoundingClientRect();
    const value=row.querySelector('.trade-property-value').getBoundingClientRect();
    return {name:row.querySelector("label")?.textContent,inline:value.left>=label.right,aligned:Math.abs((label.top+label.height/2)-(value.top+value.height/2))<2};
  }));
  assert.ok(rows.length>10 && rows.every(row=>row.inline&&row.aligned),'Labels and values must share a row');
  const borders=await page.locator('.trade-panel-flat section + section').evaluateAll(sections=>sections.map(section=>getComputedStyle(section).borderTopWidth));
  assert.ok(borders.every(width=>width==='0px'));
  await mkdir('/workspace/scratch/mobile-entry-preview',{recursive:true});
  await page.locator('.trade-panel-body').evaluate(el=>{el.scrollTop=0;});
  await page.screenshot({path:`/workspace/scratch/mobile-entry-preview/inline-${width}.png`});

  await page.getByRole('button',{name:'Property settings for Market condition',exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1280,height:900});
  assert.equal(await page.getByRole('heading',{name:'Execution',exact:true}).count(),0);
  await page.getByRole('combobox',{name:'Asset',exact:true}).waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Market condition',exact:true}).inputValue(),'Trending');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: mobile inline labels/values, no section dividers, section-free custom field creation, customization, retained values on resize, and no overflow at 320/390/600px.');
} finally {await browser?.close();await server.close();}
