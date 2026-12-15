// Compare every KPI and data table under identical fixtures. Axis density is intentionally responsive.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const root='artifacts/checkpoint-4';
const before=JSON.parse(await readFile(`${root}/before/manifest.json`));
const after=JSON.parse(await readFile(`${root}/after/manifest.json`));
const normalize=text=>text.replaceAll('Tap or drag to inspect a trade','Hover to inspect a trade').replaceAll('Tap a cell to inspect entry times','Hover to inspect entry times').replace(/\s+/g,' ').trim();
assert.equal(before.records.length,32);assert.equal(after.records.length,32);
for(const b of before.records){const a=after.records.find(r=>r.key===b.key);assert.ok(a,b.key);assert.deepEqual(a.values.map(normalize),b.values.map(normalize),`${b.key}: KPI, trade status and table values preserved`);}
await writeFile(`${root}/value-comparison.json`,JSON.stringify({views:32,result:'pass',comparison:'All KPI, trade-status and table values equal; chart axes intentionally use fewer mobile labels'},null,2));
console.log('PASS: KPI, status and table values preserved across 32 fixed scope/theme/viewport comparisons.');
