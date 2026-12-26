import { setClock, goToMonth, closeDatePicker } from './support/time.mjs';
import assert from "node:assert/strict";
import {createServer} from "vite";
import {mkdir} from "node:fs/promises";
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{"import.meta.env.VITE_USE_MOCK":JSON.stringify("false")},server:{host:"127.0.0.1",port:4180}});
await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true,channel:"chrome",timeout:15000});
 const page=await browser.newPage({viewport:{width:1280,height:900},timezoneId:"America/New_York"});page.setDefaultTimeout(10000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:4180/tests/trade-form.html?edit=1");
 await page.getByRole("button",{name:"Entry date/time",exact:true}).waitFor();
 const sheet=page.locator('[data-slot="sheet-content"]');
 assert.equal(await sheet.evaluate(el=>getComputedStyle(el).position),"fixed","Trade sheet must stay fixed to the viewport");
 const bounds=await sheet.boundingBox();
 assert.ok(bounds&&bounds.y===0&&Math.abs(bounds.x+bounds.width-1280)<2,"Trade sheet must be visible at the right edge");
 await page.getByRole("button",{name:"Entry date/time",exact:true}).click();
 assert.equal(await page.getByText("Times are shown in UTC. Stored in UTC.").count(),0);
 await setClock(page, 'Entry date/time', '09:45');
 await page.getByRole("button",{name:"Done",exact:true}).click();
 await page.getByRole("button",{name:"Exit date/time",exact:true}).click();
 await goToMonth(page.locator(".trade-date-popover"),"Dec 2026");
 await page.getByRole("button",{name:/December 5th, 2026/}).click();
 await page.getByRole("button",{name:"Done",exact:true}).click();
 await page.getByRole("button",{name:"Save Trade",exact:true}).click();
 await page.getByRole("dialog").waitFor({state:"hidden"});
 const payload=await page.evaluate(()=>window.__tradePayload);
 assert.equal(payload.entry_datetime,"2026-11-03T09:45:32.123Z");
 assert.equal(payload.exit_datetime,"2026-12-05T11:30:00.000Z");
 await page.getByRole("button",{name:"Edit saved trade",exact:true}).click();
 await mkdir("artifacts/trade-form",{recursive:true});
 for(const width of [320,390,768,1280]) {
  await page.setViewportSize({width,height:844});
  await page.getByRole("button",{name:"Entry date/time",exact:true}).click();
  const popover=page.locator(".trade-date-popover");await popover.waitFor();
  const bounds=await popover.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1,`Calendar overflows at ${width}`);
  await page.screenshot({path:`artifacts/trade-form/calendar-${width}.png`,fullPage:true});
  await closeDatePicker(page);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Form overflows at ${width}`);
  await page.screenshot({path:`artifacts/trade-form/setup-${width}.png`,fullPage:true});
 }
 // New trades use the same controls and preserve a P&L of zero.
 await page.getByRole("button",{name:"Cancel",exact:true}).click();
 await page.getByRole("button",{name:"New trade",exact:true}).click();
 await page.getByRole("combobox",{name:"Asset",exact:true}).click();await page.getByRole("option",{name:"EURUSD",exact:true}).click();await page.getByRole("combobox",{name:"Side",exact:true}).click();await page.getByRole("option",{name:"BUY",exact:true}).click();await page.getByRole("spinbutton",{name:"Risk (%)",exact:true}).fill("1");
 assert.match(await page.getByRole("button",{name:"Entry date/time",exact:true}).innerText(),/\d{4}/,"New trades start with the entry date filled");
 await page.getByRole("spinbutton",{name:"PnL (R)",exact:true}).fill("0");
 await page.getByRole("button",{name:"Save Trade",exact:true}).click();
 await page.getByRole("dialog").waitFor({state:"hidden"});
 const created=await page.evaluate(()=>window.__tradePayload);
 assert.equal(created.pnl_r,0);assert.equal(created.exit_datetime,null);
 assert.deepEqual(errors,[]);
 console.log("Trade form browser checks passed: fixed sheet, date persistence, UTC editing and responsive calendar.");
} finally {await browser?.close();await server.close();}
