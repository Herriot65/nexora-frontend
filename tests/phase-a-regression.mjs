// Serial Vite/preview regression runner. No optimizer-cache overlap; never hides failures.
import {spawn} from 'node:child_process';
import {mkdir,open,writeFile} from 'node:fs/promises';
const suites=process.argv.slice(2);
if(!suites.length)throw Error('Pass explicit browser script names');
const root=process.env.REGRESSION_RESULTS||'artifacts/checkpoint-5/serial';await mkdir(root,{recursive:true});const results=[];
for(const suite of suites){
 if(!/^[a-z0-9-]+$/.test(suite))throw Error('Invalid suite name');
 const log=await open(`${root}/${suite}.log`,'w');const started=Date.now();
 const child=spawn(process.execPath,[`tests/${suite}.mjs`],{stdio:['ignore',log.fd,log.fd],env:process.env});
 const code=await new Promise(resolve=>child.on('exit',resolve));await log.close();
 results.push({suite,code,seconds:Math.round((Date.now()-started)/1000)});
 await writeFile(`${root}/results.json`,JSON.stringify(results,null,2));console.log(`${code===0?'PASS':'FAIL'} ${suite}`);
}
if(results.some(r=>r.code!==0))process.exitCode=1;
