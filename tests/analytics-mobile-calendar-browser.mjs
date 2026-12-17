import {selectAnalyticsRange} from './date-picker-helpers.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import {chromium} from './support/browser.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4259,strictPort:true}});await server.listen();
let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/mobile-calendar',{recursive:true});
 for(const language of ['en-US','fr-FR'])for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000},hasTouch:width<640});page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(language=>localStorage.setItem('nexora_language',language),language);
  await page.goto('http://127.0.0.1:4259/tests/analytics.html?calendar=1');
  const header=page.locator('.analytics-filters');
  await selectAnalyticsRange(header,'ALL');
  const mobileRange=header.getByRole('combobox',{name:/^(Date range|Période)$/});
  if(await mobileRange.isVisible()){
   assert.equal((await mobileRange.innerText()).trim(),language==='fr-FR'?'Depuis le début':'All time');
   assert.ok(await mobileRange.locator('span').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Period label fits fully');
  }
  assert.equal(await header.locator('[data-active-analytics-filters]').count(),0,'All history must not add a second redundant date/asset filter row');

  await selectAnalyticsRange(header,'3M');await header.locator('[data-active-analytics-filters]').waitFor();
  await selectAnalyticsRange(header,'ALL');assert.equal(await header.locator('[data-active-analytics-filters]').count(),0);
  const calendar=page.locator('.trading-calendar');await calendar.waitFor();await calendar.scrollIntoViewIfNeeded();
  assert.doesNotMatch(await calendar.locator('[data-calendar-header]').innerText(),/green days|jours positifs|trades?|[+−]\d/,'Month header contains navigation/title without a redundant result/count summary');
  const day=calendar.locator('[data-calendar-day="2026-12-17"]');await day.waitFor();
  const mobile=await calendar.evaluate(el=>el.clientWidth<=599);
  assert.equal(await calendar.locator('.analytics-calendar').first().evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),mobile?7:8);
  assert.match(await day.locator('.calendar-day-value').innerText(),mobile?/\+3R/:/\+3[.,]00R/);
  assert.match(await day.locator('.calendar-day-count').innerText(),mobile?/2 tr\./:/2 trades/);
  assert.ok(await day.locator('.calendar-day-count').isVisible());
  const zero=calendar.locator('[data-calendar-day="2026-12-20"]');assert.match(await zero.locator('.calendar-day-value').innerText(),mobile?/^0R$/:/^0[.,]00R$/);
  assert.match(await zero.locator('.calendar-day-count').innerText(),mobile?/1 tr\./:/1 trade$/);
  const fraction=calendar.locator('[data-calendar-day="2026-12-21"]');assert.match(await fraction.locator('.calendar-day-value').innerText(),/[−-]0[.,]95R/);
  for(const cell of [day,zero,fraction]){
   const size=await cell.locator('.calendar-day-value').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+1,ellipsis:getComputedStyle(el).textOverflow==='ellipsis'}));
   assert.equal(size.overflow,false);assert.equal(size.ellipsis,false,'Daily results must not be replaced with ellipses');
  }
  if(mobile){const week=calendar.locator('.calendar-week-total').filter({hasText:/14–20/});await week.waitFor();const [weekBox,dayBox]=await Promise.all([week.boundingBox(),day.boundingBox()]);assert.ok(weekBox.y>=dayBox.y+dayBox.height-1,'Weekly totals belong below daily cells');assert.ok(weekBox.width>dayBox.width*6);assert.ok(weekBox.height<=32,'Weekly totals remain a compact strip');}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await calendar.screenshot({path:`artifacts/mobile-calendar/${language}-${width}.png`});
  await header.screenshot({path:`artifacts/mobile-calendar/filters-${language}-${width}.png`});
  await day.click();const detail=page.getByRole('dialog');await detail.waitFor();assert.match(await detail.innerText(),/2 trades/);assert.match(await detail.innerText(),/\+3[.,]00R/);assert.equal(await detail.getByRole('button').count(),2);
  const bounds=await detail.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1,JSON.stringify({width,bounds}));await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: coherent All-history filters, readable daily R/counts including zero and fractional results, full trade details, and mobile weekly totals in English/French at 320/390/1440px.');
}finally{await browser?.close();await server.close();}
