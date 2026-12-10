import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from './support/browser.mjs';
const output=path.resolve('artifacts/redesign');await mkdir(output,{recursive:true});const server=await createServer({server:{host:'127.0.0.1',port:4191,strictPort:true}});await server.listen();let browser;const reports=[];
try{
 browser=await chromium.launch({headless:true});
 const screens=process.argv.slice(2).length?process.argv.slice(2):['landing','login','register','dashboard','empty','trades','analytics','trade','fields','settings','create','missing'];
 for(const width of [1440,768,390])for(const screen of screens){const page=await browser.newPage({viewport:{width,height:1100}});await page.goto(`http://127.0.0.1:4191/tests/redesign.html?screen=${screen}`);await page.locator('#nexora-qa-report').waitFor({state:'attached',timeout:12000});const report=JSON.parse(await page.locator('#nexora-qa-report').textContent());if(report.width!==width)report.errors.push(`Expected width ${width}, got ${report.width}`);
 if(screen==='trade'&&width>=768&&!report.errors.length){const handle=await page.locator('[aria-label="Resize trade form"]').boundingBox();await page.mouse.move(handle.x+3,200);await page.mouse.down();await page.mouse.move(Math.max(0,handle.x-140),200,{steps:8});await page.mouse.up();if((await page.locator('[data-slot="sheet-content"]').boundingBox()).width<=650)report.errors.push('Actual resize drag did not widen the sheet');else report.checks.push('Pointer drag resizes trade sheet');}
 await page.screenshot({path:path.join(output,`${screen}-${width}.png`)});for(const offset of ['analytics','landing'].includes(screen)?[1100,2300]:[]){await page.evaluate(y=>window.scrollTo(0,y),offset);await page.screenshot({path:path.join(output,`${screen}-${width}-section-${offset}.png`)});}reports.push(report);console.log(`${report.errors.length?'FAIL':'PASS'} ${screen}-${width}: ${(report.errors.length?report.errors:report.checks).join('; ')}`);await page.close();}
 await writeFile(path.join(output,'report.json'),JSON.stringify(reports,null,2));if(reports.some(r=>r.errors.length))process.exitCode=1;
}finally{await browser?.close();await server.close();}
