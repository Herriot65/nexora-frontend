// Runs local fixture checks sequentially to avoid port/cache conflicts and retains every result.
import {spawn} from 'node:child_process';
import {readdir,mkdir,writeFile,open} from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'), output=path.join(root,'artifacts','verification');await mkdir(output,{recursive:true});
const requested=process.argv.slice(2), names=requested.length?requested:(await readdir(path.join(root,'tests'))).filter(f=>f.endsWith('.mjs')&&!['date-picker-helpers.mjs','run-browser-checks.mjs'].includes(f)).sort();
const results=[];
for(const name of names){const started=Date.now(),log=await open(path.join(output,name.replace('.mjs','.log')),'w');const child=spawn(process.execPath,[path.join(root,'tests',name)],{cwd:root,env:{...process.env,CI:'1'},stdio:['ignore',log.fd,log.fd],detached:process.platform!=='win32'});let timedOut=false;const timer=setTimeout(()=>{timedOut=true;if(process.platform!=='win32')process.kill(-child.pid,'SIGTERM');else child.kill();},Number(process.env.BROWSER_TEST_TIMEOUT_MS??180000));const code=await new Promise(resolve=>{child.on('exit',code=>resolve(code));child.on('error',()=>resolve(1));});clearTimeout(timer);await log.close();const result={test:name,exit:timedOut?124:code??1,seconds:+((Date.now()-started)/1000).toFixed(1)};results.push(result);console.log(JSON.stringify(result));await writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));}
if(results.some(r=>r.exit))process.exitCode=1;
