import {selectAnalyticsRange} from './date-picker-helpers.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4252,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<640});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4252/tests/analytics.html');await selectAnalyticsRange(page, 'ALL');
 assert.equal(await page.locator('.analytics-hero-grid').getByText('Profit factor',{exact:true}).count(),1);assert.equal(await page.locator('.analytics-hero-grid').getByText('Payoff ratio',{exact:true}).count(),0);
 const profitCard=page.locator('.analytics-hero-grid .analytics-card').filter({hasText:'Profit factor'});await profitCard.getByText('4.00',{exact:true}).waitFor();
 const payoffCard=page.locator('section').filter({has:page.getByRole('heading',{name:'Avg win / loss',exact:true})});await payoffCard.getByText('3.00',{exact:true}).waitFor();
 const winLoss=page.locator('section').filter({has:page.getByRole('heading',{name:'Win / loss',exact:true})});const streaks=winLoss.locator('[data-outcome-streaks]');
 assert.equal(await streaks.locator(':scope > div').count(),2,'Both streaks sit inside the Win / loss card');
 assert.equal(await page.locator('.analytics-stats-grid').count(),0,'No separate streak row');
 assert.equal(await payoffCard.getByText('Net',{exact:true}).count(),0,'Payoff card no longer repeats the net result');
 const equity=page.locator('.analytics-featured-equity > section'),fb=await page.locator('.analytics-featured-insights').boundingBox(),eb=await equity.boundingBox();
 const sequence=page.locator('section').filter({has:page.getByRole('heading',{name:'R per trade',exact:true})});const nextBox=await sequence.boundingBox();assert.ok(nextBox.y>=fb.y+fb.height,'Following cards start below the featured block');
 if(width<1100)assert.ok(eb.y<(await page.locator('.analytics-outcomes-grid').boundingBox()).y,'Equity leads the rings below desktop width');
 await page.locator('.analytics-featured-insights').screenshot({path:`artifacts/verification/equity-streaks-${width}.png`});
 const definitions={'Profit factor':'Shows whether your gains outweigh your losses. Higher values mean stronger performance.','Payoff ratio':'Shows how your average win compares with your average loss.','Max drawdown':'The steepest fall in your results from a previous peak.','Longest win streak':'The most winning trades you had in a row.','Longest loss streak':'The most losing trades you had in a row.'};
 for(const [label,text] of Object.entries(definitions)){const info=page.getByRole('button',{name:'About '+label,exact:true});const card=info.locator('..').locator('..');assert.doesNotMatch(await card.innerText(),/Longest run|A comparison|Shows the largest fall/);assert.equal(await card.getByText(text,{exact:true}).count(),0,'Explanation must not consume card space');
 if(width>=640)await info.hover();else await info.tap();const explanation=page.getByText(text,{exact:true});await explanation.waitFor();if(width<640){await info.dispatchEvent('pointerleave',{pointerType:'touch'});await page.waitForTimeout(250);assert.equal(await explanation.isVisible(),true,'A touch tooltip remains open after lifting the finger');}const bounds=await explanation.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1);await page.keyboard.press('Escape');await explanation.waitFor({state:'hidden'});await info.press('Tab');await info.focus();await explanation.waitFor();await page.keyboard.press('Escape');await explanation.waitFor({state:'hidden'});assert.equal(await info.evaluate(e=>e===document.activeElement),true,'Keyboard Escape keeps focus without reopening');await page.mouse.move(0,0);await info.press('Tab');}
 await page.screenshot({path:`artifacts/verification/kpi-cards-${width}.png`});await page.evaluate(()=>localStorage.setItem('nexora_language','fr-FR'));await page.reload();await page.getByText('Plus longue série gagnante',{exact:true}).waitFor();await page.getByText('Plus longue série perdante',{exact:true}).waitFor();assert.ok(await page.locator('.analytics-stats-grid').evaluate(el=>el.scrollWidth<=el.clientWidth));await page.screenshot({path:`artifacts/verification/kpi-cards-fr-${width}.png`});assert.deepEqual(errors,[]);await page.close();}
 console.log('PASS: KPI explanations appear on mouse hover, touch and keyboard; Escape restores focus; supporting text stays off ratio/drawdown/streak cards.');
}finally{await browser?.close();await server.close();}
