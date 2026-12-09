import puppeteer from 'puppeteer-core';
import {pathToFileURL} from 'url';
import fs from 'fs';
const FPS=30, DUR=+(process.env.DUR||9.95);
const only=process.env.ONLY?process.env.ONLY.split(',').map(Number):null;
const out=process.env.OUT||'frames';
fs.mkdirSync(out,{recursive:true});
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--allow-file-access-from-files','--force-device-scale-factor=1'],defaultViewport:{width:+(process.env.W||1920),height:+(process.env.H||1080)}});
const p=await b.newPage();
await p.goto(pathToFileURL(process.cwd()+'/'+(process.env.FILE||'index.html')+'').href);
await p.evaluate(()=>window.ready);
const n=Math.ceil(DUR*FPS);
const times=only?only:[...Array(n).keys()].map(i=>i/FPS);
let i=0;
for(const t of times){
  await p.evaluate(t=>window.seek(t),t);
  const name=only?`${out}/t${String(t).replace('.','_')}.png`:`${out}/f${String(i).padStart(4,'0')}.png`;
  await p.screenshot({path:name});i++;
}
if(process.env.CUES)fs.writeFileSync(process.env.CUES,JSON.stringify(await p.evaluate(()=>window.CUES)));await b.close();console.log('ok',times.length);
