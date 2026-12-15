// Development review only: current application, synthetic data, no production API.
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {journal,rows,performance} from '../tests/chart-reference-fixtures.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const port=Number(process.env.PREVIEW_PORT||3000);
const server=await createServer({root,cacheDir:'/tmp/nexora-sample-preview',
 define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false'),'import.meta.env.VITE_API_BASE_URL':JSON.stringify('/api')},
 server:{host:'0.0.0.0',port,strictPort:true,allowedHosts:['.preview.chatgpt.site','localhost']},
 plugins:[{name:'isolated-sample-preview',configureServer(server){server.middlewares.use((request,response,next)=>{
  const path=new URL(request.url,'http://localhost').pathname;if(!path.startsWith('/api/'))return next();
  response.setHeader('Content-Type','application/json');response.setHeader('Cache-Control','no-store');
  if(!['GET','HEAD'].includes(request.method)){response.statusCode=405;return response.end(JSON.stringify({detail:'Read-only sample preview; changes are not saved.'}));}
  let data=[];
  if(path==='/api/auth/me/')data={id:98701,email:'preview@example.test',first_name:'Preview',timezone:'UTC'};
  else if(path==='/api/journals/')data=[journal];else if(path==='/api/journals/1/')data=journal;
  else if(['/api/dashboard/summary/','/api/analytics/performance/'].includes(path))data=performance;
  else if(path.endsWith('/trades/'))data={results:rows,count:rows.length,next:null,previous:null};
  response.end(JSON.stringify(data));
 });},transformIndexHtml(html){return html.replace('</body>','<div style="position:fixed;bottom:0;inset-inline:0;z-index:99999;background:#16382c;color:#e4f2ea;font:12px system-ui;text-align:center;padding:6px;pointer-events:none">Preview · Synthetic sample data · Read only</div></body>');}}]
});await server.listen();console.log(`Read-only Nexora sample preview: port ${port}; open /dashboard?journal=1 or /analytics?journal=all`);
