import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import {chromium} from './support/browser.mjs';
import {selectAnalyticsRange} from './date-picker-helpers.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4264,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true});await mkdir('artifacts/win-rate-be',{recursive:true});
 for(const language of ['en-US','fr-FR'])for(const width of [320,1280])for(const mode of ['mixed','be','nobe','open']){
  const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(language=>localStorage.setItem('nexora_language',language),language);
  await page.goto(`http://127.0.0.1:4264/tests/analytics.html?outcomes=${mode}`);await selectAnalyticsRange(page,'ALL');
  if(mode==='open'){await page.getByText(language==='fr-FR'?'Aucun trade sur cette période':'No trades in this range',{exact:true}).waitFor();assert.equal(await page.getByRole('switch',{name:/Include break-even in win rate|Inclure les trades à l’équilibre/}).count(),0);assert.deepEqual(errors,[]);await page.close();continue;}
  const card=page.locator('section').filter({has:page.getByRole('heading',{name:language==='fr-FR'?'Gains / pertes':'Win / loss',exact:true})});
  const average=page.locator('section').filter({has:page.getByRole('heading',{name:language==='fr-FR'?'Gain / perte moyens':'Avg win / loss',exact:true})});
  const toggle=card.getByRole('switch',{name:language==='fr-FR'?'Inclure les trades à l’équilibre dans le taux de réussite':'Include break-even in win rate',exact:true});await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'),'false');
  const percent=value=>value.replace('.',language==='fr-FR'?',':'.')+'%';
  const readout=card.locator('.analytics-donut > div > span').first();
  const note=card.locator('[data-break-even-note]');assert.equal(await note.count(),['mixed','be'].includes(mode)?1:0,'BE note shows only when break-even trades exist');
  assert.equal(await readout.innerText(),['mixed','nobe'].includes(mode)?percent('50.0'):'—');
  assert.doesNotMatch(await average.innerText(),/%/,'Average win/loss has no percentage shares');
  assert.equal(await card.getByRole('button',{name:/^(Break-even|Seuil de rentabilité):/}).count(),0,'Excluded BE has no donut segment');
  await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'true');
  assert.equal(await readout.innerText(),mode==='mixed'?percent('33.3'):mode==='be'?percent('0.0'):mode==='nobe'?percent('50.0'):'—');
  if(mode==='mixed'||mode==='be')assert.equal(await card.getByRole('button',{name:/^(Break-even|Seuil de rentabilité):/}).count(),1);
  await toggle.click();assert.equal(await readout.innerText(),['mixed','nobe'].includes(mode)?percent('50.0'):'—');
  if(mode==='mixed'){
   const wins=card.getByRole('button',{name:/^(Wins|Gains):/});await wins.focus();assert.equal(await readout.innerText(),'1');
   await toggle.focus();assert.equal(await readout.innerText(),percent('50.0'));
   assert.equal((await card.innerText()).match(/%/g)?.length,1,'Only the central win rate remains a percentage');
   await card.screenshot({path:`artifacts/win-rate-be/${language}-${width}.png`});
  }
  assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: BE excluded by default, opt-in denominator/ring, exact mixed/BE-only/no-BE/open-only rates, no legend shares, meaningful hover counts and English/French desktop/mobile layout.');
}finally{await browser?.close();await server.close();}
