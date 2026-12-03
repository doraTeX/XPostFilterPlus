import {spawn} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const args=process.argv.slice(2),value=(flag,fallback)=>{const i=args.indexOf(flag);return i<0?fallback:args[i+1];};
const base=new URL(value('--base-url','http://127.0.0.1:4179'));
if(!['127.0.0.1','localhost'].includes(base.hostname))throw Error('Use a local preview server.');
const output=resolve(value('--out-dir','store-assets/screenshots'));
const chrome=process.env.XPF_CHROME_BINARY||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const temporary=mkdtempSync(join(tmpdir(),'xpf-store-capture-')),pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const browser=spawn(chrome,['--headless=new','--user-data-dir='+temporary,'--password-store=basic','--use-mock-keychain','--disable-background-networking','--disable-component-update','--no-first-run','--no-default-browser-check','--disable-sync','--disable-gpu','--hide-scrollbars','--remote-debugging-port=0','about:blank'],{stdio:'ignore'});
let socket;const pending=new Map();let nextId=0;
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++nextId,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timed out: '+method));},15000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
try{
 const portFile=join(temporary,'DevToolsActivePort');
 for(let tries=0;!existsSync(portFile);tries++){if(tries>100||browser.exitCode!==null)throw Error('Chrome did not start.');await pause(50);}
 const port=readFileSync(portFile,'utf8').split('\n')[0],target=await (await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 socket.onmessage=event=>{const reply=JSON.parse(event.data),job=pending.get(reply.id);if(!job)return;pending.delete(reply.id);clearTimeout(job.timer);reply.error?job.reject(Error(reply.error.message)):job.resolve(reply.result);};
 await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 mkdirSync(output,{recursive:true});const proof=[];
 for(const lang of ['ja','en'])for(const [number,view]of [[1,'keywords'],[2,'authors'],[3,'ai']]){
  const url=new URL('/preview/store.html',base);url.searchParams.set('lang',lang);url.searchParams.set('view',view);await send('Page.navigate',{url:url.href});
  let ready=false;
  for(let tries=0;tries<150;tries++){const r=await send('Runtime.evaluate',{expression:'document.documentElement.dataset.screenshotReady === "true"',returnByValue:true});if(r.result.value){ready=true;break;}await pause(50);}
  if(!ready)throw Error('Preview did not finish rendering: '+view+'/'+lang);
  const state=await send('Runtime.evaluate',{expression:`JSON.stringify({lang:document.documentElement.lang,brand:document.querySelector('.brand').textContent,providers:[...document.querySelectorAll('#info-list li')].map(e=>e.textContent),matching:[...document.querySelector('iframe').contentDocument.querySelectorAll('.display-name-row select')].map(e=>e.value)})`,returnByValue:true});
  const checked=JSON.parse(state.result.value);if(checked.lang!==lang||checked.brand!=='X Post Filter Plus'||checked.matching.join(',')!=='partial,exact'||view==='ai'&&checked.providers.length!==4)throw Error('Unexpected preview state.');
  const result=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}),png=Buffer.from(result.data,'base64'),path=join(output,`screenshot-${number}-${lang}.png`);
  if(png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==1280||png.readUInt32BE(20)!==800||png[24]!==8||png[25]!==2)throw Error('Expected a 1280×800 24-bit RGB PNG without alpha.');
  writeFileSync(path,png);proof.push({file:path,view,...checked,width:1280,height:800,format:'24-bit RGB PNG'});console.log(path);
 }
 writeFileSync(resolve(value('--proof',join(tmpdir(),'xpost-store-capture-proof.json'))),JSON.stringify(proof,null,2)+'\n');
}finally{
 for(const job of pending.values())clearTimeout(job.timer);socket?.close();browser.kill('SIGTERM');
 await new Promise(resolve=>{if(browser.exitCode!==null)resolve();else{browser.once('exit',resolve);setTimeout(()=>{browser.kill('SIGKILL');resolve();},2000).unref();}});
 rmSync(temporary,{recursive:true,force:true});
}
