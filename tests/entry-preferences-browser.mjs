import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {propertyMenu,renameProperty} from './support/controls.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4217,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:900}});page.setDefaultTimeout(7000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:4217/tests/trade-form.html?edit=1&account=1';await page.goto(url);
 assert.equal(await page.getByRole('button',{name:/^Customize (Execution|Setup|fields)$/}).count(),0,'Section customization controls were intentionally replaced by property menus');
 for(const name of ['Asset','Side','Risk','PnL']) {const menu=await propertyMenu(page,name);assert.equal(await menu.getByRole('menuitem',{name:'Delete property',exact:true}).isEnabled(),false);await page.keyboard.press('Escape');}
 // Status is worked out from the PnL, so the form has no Status field.
 assert.equal(await page.getByRole('button',{name:'Property settings for Status',exact:true}).count(),0);
 // Layout changes are offered for saving when the trade is saved or the form is left.
 const prompt=page.getByRole('dialog',{name:'Unsaved layout changes',exact:true});
 await renameProperty(page,'Risk','My risk');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('12.5');
 await page.getByRole('button',{name:'Save Trade',exact:true}).click();await prompt.getByRole('button',{name:'Keep editing',exact:true}).click();await prompt.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__tradeSaves),0);assert.equal(await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).inputValue(),'12.5');
 await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.evaluate(()=>window.__failConfigurationSave=true);await page.getByRole('button',{name:'Save configuration',exact:true}).click();await page.getByRole('alert').filter({hasText:'Could not save your configuration'}).waitFor();assert.equal(await page.evaluate(()=>window.__tradeSaves),0);
 await page.evaluate(()=>window.__failConfigurationSave=false);await page.getByRole('button',{name:'Save configuration',exact:true}).click();await prompt.waitFor({state:'hidden'});assert.equal((await page.evaluate(()=>window.__configurationPayload)).entry_configuration_update.scope,'journal');
 await page.goto(url+'&journal=2');await page.getByRole('button',{name:'Property settings for Risk',exact:true}).waitFor();await page.goto(url);await page.getByRole('button',{name:'Property settings for My risk',exact:true}).waitFor();
 await renameProperty(page,'My risk','Risk budget');await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.getByRole('radio',{name:'This journal and all future journals',exact:false}).check();await page.getByRole('button',{name:'Save configuration',exact:true}).click();await prompt.waitFor({state:'hidden'});
 await page.goto(url+'&journal=3');await page.getByRole('button',{name:'Property settings for Risk budget',exact:true}).waitFor();await page.goto(url+'&journal=2');await page.getByRole('button',{name:'Property settings for Risk',exact:true}).waitFor();
 // A failed save cannot submit a trade; saving layout resumes the pending trade once.
 await renameProperty(page,'Risk','Final risk');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('14');await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.getByRole('dialog',{name:'Unsaved layout changes',exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__tradeSaves),0);
 await page.evaluate(()=>window.__failConfigurationSave=true);await page.getByRole('button',{name:'Save configuration',exact:true}).click();await page.getByRole('alert').filter({hasText:'Could not save your configuration'}).waitFor();assert.equal(await page.evaluate(()=>window.__tradeSaves),0);await page.evaluate(()=>window.__failConfigurationSave=false);await page.getByRole('button',{name:'Save configuration',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__tradeSaves),1);assert.equal(await page.evaluate(()=>window.__tradePayload.pnl_r),14);
 await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await renameProperty(page,'Final risk','Discarded risk');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('18');await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.getByRole('button',{name:'Discard layout changes',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__tradeSaves),2);assert.equal(await page.evaluate(()=>window.__tradePayload.pnl_r),18);
 await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await page.getByRole('button',{name:'Property settings for Final risk',exact:true}).waitFor();
 // Revert a rename and ensure it is clean.
 await renameProperty(page,'Final risk','Changed');await renameProperty(page,'Changed','Final risk');await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});assert.equal(await prompt.count(),0,'A reverted rename asks nothing');assert.equal(await page.evaluate(()=>window.__tradeSaves),3);await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();
 for(const width of [320,390,1280]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 assert.deepEqual(errors,[]);console.log('PASS: property menus, required-field protection, journal/future scopes, Keep editing, failure retry, deferred trade save, discard/revert without losing values.');
} finally {await browser?.close();await server.close();}
