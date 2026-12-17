import {selectAnalyticsRange} from './date-picker-helpers.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4252,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<640});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4252/tests/analytics.html');await selectAnalyticsRange(page, 'ALL');
 const definitions={'Payoff ratio':'Shows how your average win compares with your average loss.','Max drawdown':'The steepest fall in your results from a previous peak.','Win streak':'The most winning trades you had in a row.','Loss streak':'The most losing trades you had in a row.'};
 for(const [label,text] of Object.entries(definitions)){const info=page.getByRole('button',{name:'About '+label,exact:true});const card=info.locator('..').locator('..');assert.doesNotMatch(await card.innerText(),/Longest run|A comparison|Shows the largest fall/);assert.equal(await card.getByText(text,{exact:true}).count(),0,'Explanation must not consume card space');
 if(width>=640)await info.hover();else await info.tap();const explanation=page.getByText(text,{exact:true});await explanation.waitFor();if(width<640){await info.dispatchEvent('pointerleave',{pointerType:'touch'});await page.waitForTimeout(250);assert.equal(await explanation.isVisible(),true,'A touch tooltip remains open after lifting the finger');}const bounds=await explanation.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1);await page.keyboard.press('Escape');await explanation.waitFor({state:'hidden'});await info.press('Tab');await info.focus();await explanation.waitFor();await page.keyboard.press('Escape');await explanation.waitFor({state:'hidden'});assert.equal(await info.evaluate(e=>e===document.activeElement),true,'Keyboard Escape keeps focus without reopening');await page.mouse.move(0,0);await info.press('Tab');}
 await page.screenshot({path:`artifacts/verification/kpi-cards-${width}.png`});assert.deepEqual(errors,[]);await page.close();}
 console.log('PASS: KPI explanations appear on mouse hover, touch and keyboard; Escape restores focus; supporting text stays off ratio/drawdown/streak cards.');
}finally{await browser?.close();await server.close();}
