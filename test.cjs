// Dashboard tests in desktop Chrome. Made-up car data exists only in this file and the demo.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
// Served over HTTP: Chrome does not reliably keep local storage for file:// pages on a slow machine.
let base='';const url=f=>base+f;
const site=require('http').createServer((q,r)=>{
 const f=path.join(process.cwd(),path.normalize(decodeURIComponent(q.url.split('?')[0])));
 if(!/[\\/](assets|test-output)[\\/]/.test(f)||!fs.existsSync(f)){r.statusCode=404;return r.end()}
 r.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':'image/jpeg');r.end(fs.readFileSync(f))});
const b64=s=>Buffer.from(s,'utf8').toString('base64');

async function open(b,file,size={width:1024,height:600},my={hello:false}){
 const p=await b.newPage({viewport:size});p.errors=[];p.on('pageerror',e=>p.errors.push(e));
 await p.addInitScript(x=>{if(!localStorage.getItem('my'))localStorage.setItem('my',x)},JSON.stringify(my));
 await p.goto(url(file));
 p.text=id=>p.locator('#'+id).textContent();
 p.word=id=>p.locator('#'+id+' .word').textContent();
 p.frame=(mode,line,age=0)=>p.evaluate(([m,s,a])=>{vehicleEvent('ready',m);vehicleEvent(m,btoa(s),Date.now()-a)},[mode,line,age]);
 p.more=(mode,line)=>p.evaluate(([m,s])=>vehicleEvent(m,btoa(s),Date.now()),[mode,line]);
 return p
}

async function readings(b){
 const p=await open(b,'assets/index.html');
 assert.equal(await p.text('speed'),'–');
 for(const [v,a,t,s,w] of [[20,4,20,0.2,'72'],[0,4,0,0,'0'],[240/3.6,4,0,0,'240'],[null,3,0,0,'–'],[10,30,0,0,'–'],[10,5,3000,0,'–'],[10,5,0,3,'–'],[100,4,0,0,'–']]){
  await p.evaluate(x=>sample(...x),[v,a,t,s]);assert.equal(await p.text('speed'),w)}
 await p.evaluate(()=>sample(10,6,2750,0));await p.waitForTimeout(550);assert.equal(await p.text('speed'),'–');
 // Trip: 72 km/h for about a second, kept after a restart, cleared by Reset.
 await p.evaluate(()=>{localStorage.setItem('trip','{"km":12.38,"s":3540}');Storage.prototype.setItem=()=>{}});await p.reload();
 assert.equal(await p.text('trip'),'12.4 km');assert.equal(await p.text('drive'),'59 min');
 await p.evaluate(()=>{const now=Date.now;let t=now();Date.now=()=>t;for(let i=0;i<=60;i++){sample(20,4,0,0.1);t+=1000}Date.now=now});
 assert.equal(await p.text('trip'),'13.6 km','60 s at 72 km/h is 1.2 km');assert.equal(await p.text('drive'),'1 h 00');
 await p.evaluate(()=>{sample(0,4,0,0);document.getElementById('resetTrip').onclick()});assert.equal(await p.text('trip'),'0.0 km');
 await p.reload();assert.equal(await p.text('trip'),'0.0 km');
 // Car check names what arrives and what is missing.
 const row=id=>p.locator('#'+id).evaluate(e=>[e.className.includes('ok'),e.querySelector('p').textContent]);
 await p.click('#car');assert.deepEqual((await row('okRpm')),[false,'Needs an OBD2 adapter or the sensor box.']);assert.equal((await row('okSpeed'))[0],false);
 await p.evaluate(()=>sample(0,4,0,0));await p.frame('obd','410C0C80');await p.waitForTimeout(1100);
 assert.deepEqual(await row('okRpm'),[true,'Working.']);assert.deepEqual(await row('okSpeed'),[true,'Working, from GPS.']);assert.equal((await row('okLamps'))[0],false);assert.equal((await row('okLink'))[0],true);
 await p.frame('bridge','EE1,800,1,0,0,0,0');await p.waitForTimeout(1100);assert.equal((await row('okLamps'))[0],true);await p.reload();
 await p.click('#night');await p.reload();assert.equal(await p.text('mode'),'Day');await p.click('#night');

 await p.frame('obd','ATZ\rELM327 v1.5\r');assert.equal(await p.text('rpm'),'–');
 await p.frame('obd','010C\r41 0C 2E E0\r');assert.equal(await p.text('rpm'),'3000');assert.equal(await p.word('low'),'Lights');
 for(const [s,id,w] of [['410C0000','rpm','0'],['BUS INIT: ...OK\r41 0C 0C 80','rpm','800'],['SEARCHING...\r410C0C80','rpm','800'],['410582','temp','90°C'],['410500','temp','-40°C'],['13.9V','volt','13.9 V'],['410D28','speed','40']]){
  await p.more('obd',s);assert.equal(await p.text(id),w,s)}
 assert.equal(await p.text('status'),'Speed from car');
 await p.evaluate(()=>sample(20,4,0,0));assert.equal(await p.text('speed'),'72','GPS wins over road speed');
 await p.more('obd','NO DATA');assert.equal(await p.text('rpm'),'800','one empty reply keeps the last value');
 await p.waitForTimeout(3100);assert.equal(await p.text('rpm'),'–','old rpm is cleared');
 await p.more('obd','UNABLE TO CONNECT');assert.equal(await p.text('link'),'No engine data');
 assert.deepEqual(p.errors,[]);await p.close()
}

async function lampsAndDemo(b){
 const p=await open(b,'assets/index.html');
 await p.frame('bridge','EE1,2000,1,0,1,0,0');assert.equal(await p.word('left'),'Left on');assert.equal(await p.word('right'),'Right off');
 // The arrow and the lamp on the photo blink together.
 const beat=await p.evaluate(async()=>{const o=s=>getComputedStyle(document.querySelector(s)).opacity,r=[];for(let i=0;i<10;i++){r.push(o('#left path')+' '+o('.amberL .pulse'));await new Promise(f=>setTimeout(f,100))}return r});
 assert.deepEqual([...new Set(beat)].sort(),['0.12 0.12','1 1']);
 assert.equal(await p.locator('#photo .amberL').isVisible(),true);assert.equal(await p.locator('#photo .amberR').isVisible(),false);
 await p.frame('bridge','EE1,0,1,1,0,0,1');assert.equal(await p.word('high'),'High on');assert.equal(await p.word('right'),'Right on');
 await p.frame('bridge','EE1,-,-,-,-,-,-');assert.equal(await p.text('rpm'),'–');assert.equal(await p.word('low'),'Lights');
 await p.frame('bridge','EE1,2000,1,1,0,0,0',1900);assert.equal(await p.word('high'),'High');
 await p.frame('bridge','EE1,9000,1,1,0,0,0');assert.equal(await p.word('high'),'High');
 await p.frame('bridge','EE1,1200,1,0,0,0,0',1550);assert.equal(await p.text('rpm'),'1200');await p.waitForTimeout(400);assert.equal(await p.text('rpm'),'–');
 await p.click('#car');await p.click('#demo');await p.click('#high');assert.equal(await p.word('high'),'High on');
 await p.click('#low');assert.equal(await p.word('high'),'High off');
 await p.click('#hazard');assert.equal(await p.word('right'),'Right on');assert.equal(await p.word('left'),'Left on');
 await p.click('#right');assert.equal(await p.word('left'),'Left off');
 // Parked GPS wander must not lock the setup. Real driving must.
 await p.evaluate(()=>sample(0.5,5,0,0));assert.equal(await p.locator('#testbar').isVisible(),true);
 await p.evaluate(()=>sample(5,5,0,0));assert.equal(await p.locator('#testbar').isVisible(),false);assert.equal(await p.text('rpm'),'–');
 await p.click('#car');assert.equal(await p.locator('#setup').isVisible(),false);
 await p.evaluate(()=>sample(0,5,0,0));await p.click('#car');assert.equal(await p.locator('#setup').isVisible(),true);
 assert.deepEqual(p.errors,[]);await p.close()
}

// The page as it runs on the panel, with commands recorded instead of sent to Android.
async function panel(b){
 const p=await open(b,'test-output/panel.html');
 const sent=async()=>{await p.waitForTimeout(500);return (await p.evaluate(()=>(window.sent||[]).splice(0))).filter(x=>x!=='song')};
 await p.waitForTimeout(900);assert.deepEqual(await sent(),['boot','track','reconnect'],'starts GPS and connects by itself at launch');
 await p.evaluate(()=>vehicleEvent('none'));assert.equal(await p.text('link'),'Connect car');
 for(const id of ['play','next','prev','volup','voldown','maps','music','radio','phone','apps'])await p.click('#'+id);
 await p.click('#settings');await p.click('#android');await p.click('#closeMine');
 await p.waitForTimeout(500);assert.deepEqual(await sent(),['play','next','prev','volup','voldown','maps','music','radio','phone','apps','settings'],'fast taps are all delivered');
 await p.click('#radio',{delay:800});assert.deepEqual(await sent(),['assign-radio'],'hold changes the app');
 await p.evaluate(x=>appList('radio',x),b64('Zebra\n<b>Bob\'s</b>\nنقشہ\n'));
 assert.equal(await p.locator('#list b').count(),0,'labels are text, not markup');
 await p.locator('#list button',{hasText:'Zebra'}).click();assert.deepEqual(await sent(),['launch/0'],'sorting keeps the original number');
 await p.evaluate(x=>appList('',x),b64('A\n'));await p.evaluate(()=>back());assert.equal(await p.locator('#chooser').isVisible(),false);

 await p.click('#car');await p.click('#obd');assert.deepEqual(await sent(),['obd']);
 await p.evaluate(x=>deviceList('obd',x),b64('OBDII\t00:11:22:33:44:55\n'));await p.click('#list button');assert.deepEqual(await sent(),['pick/0']);
 await p.evaluate(()=>vehicleEvent('linking'));await p.frame('obd','410C0C80');assert.equal(await p.text('link'),'Car connected');
 await p.evaluate(()=>resumed());assert.deepEqual(await sent(),['reconnect'],'reconnects after another app');
 await p.evaluate(()=>vehicleEvent('ready','obd'));
 await p.click('#car');await p.click('#disconnect');assert.deepEqual(await sent(),['disconnect']);
 await p.evaluate(()=>vehicleEvent('error'));assert.equal(await p.text('link'),'Reconnecting');
 await p.waitForTimeout(8200);assert.deepEqual(await sent(),['reconnect'],'retries after a dropped link');
 assert.deepEqual(p.errors,[]);await p.close()
}

// Name, welcome text and number plate: typed once, shown on the car, kept after a restart.
async function personal(b){
 const p=await open(b,'assets/index.html');
 assert.equal(await p.locator('#plate').isVisible(),false);
 await p.click('#settings');await p.fill('#myName','Taha <b>');await p.fill('#myTo','My Civic');await p.fill('#mySay','Seatbelt please');
 await p.fill('#myPlate','lea-1234!');await p.click('[data-tone=yellow]');assert.equal(await p.text('platetext'),'LEA-1234');
 await p.click('#myVoice');await p.reload();
 assert.equal(await p.text('platetext'),'LEA-1234');assert.equal(await p.locator('#plateback').getAttribute('fill'),'#e2b21c');
 await p.click('#settings');assert.equal(await p.inputValue('#myName'),'Taha <b>');assert.equal(await p.inputValue('#myPlate'),'LEA-1234');assert.equal(await p.text('myVoice'),'Off');
 for(const plate of ['A','WWWWWWWWWW','ICT 05 999']){
  await p.fill('#myPlate',plate);
  assert.equal(await p.evaluate(()=>{const a=document.getElementById('platetext').getBoundingClientRect(),c=document.getElementById('plateback').getBoundingClientRect();return a.left>c.left&&a.right<c.right}),true,plate+' fits the plate')}
 await p.click('#tryHello');assert.equal(await p.text('where'),'Welcome to My Civic');assert.equal(await p.text('who'),'Taha <b>');assert.equal(await p.text('saying'),'Seatbelt please');
 await p.waitForTimeout(400);await p.click('#hello');assert.equal(await p.locator('#hello').isVisible(),false,'a tap skips the welcome');
 // Driving closes the welcome and locks typing.
 await p.click('#settings');await p.click('#tryHello');await p.evaluate(()=>sample(5,5,0,0));assert.equal(await p.locator('#hello').isVisible(),false);
 await p.click('#settings');assert.equal(await p.locator('#mine').isVisible(),false);
 assert.deepEqual(p.errors,[]);await p.close()
}

// Welcome on the panel: when it shows, what it says, and when it stays away.
async function welcome(b){
 const p=await open(b,'test-output/panel.html',undefined,{name:'Taha',to:'My Civic',plate:'LEA 1234'});
 const showing=()=>p.locator('#hello').isVisible(),took=()=>p.evaluate(()=>(window.sent||[]).splice(0));
 await p.evaluate(()=>boot(20000));assert.equal(await showing(),true,'first start');
 await p.waitForTimeout(2500);const said=(await took()).filter(x=>x.startsWith('say/')).map(x=>decodeURIComponent(x.slice(4)));
 assert.deepEqual(said,['Taha, welcome to My Civic. Please fasten your seatbelt.']);
 await p.evaluate(()=>mute());await p.waitForTimeout(2700);assert.equal((await took()).filter(x=>x.startsWith('say/')).length,1,'a late voice engine gets a second chance');
 await p.waitForTimeout(3600);assert.equal(await showing(),false,'ends by itself');
 const start=async(up,store)=>{await p.evaluate(x=>{for(const k in x)localStorage.setItem(k,x[k]);Storage.prototype.setItem=()=>{}},store);await p.reload();await p.evaluate(u=>boot(u),up);return showing()};
 assert.equal(await start(900000,{up:'600000',away:'1'}),false,'back from Maps');
 assert.equal(await start(30000,{up:'600000',away:'1'}),true,'stereo restarted while Maps was open');
 assert.equal(await start(660000,{up:'600000',away:'0'}),true,'app opened again');
 await p.evaluate(()=>document.getElementById('hello').click());await p.evaluate(()=>boot(700000));assert.equal(await showing(),false,'short pause');
 await p.evaluate(()=>boot(9900000));assert.equal(await showing(),true,'woke after a long sleep');
 assert.deepEqual(p.errors,[]);await p.close();
 const q=await open(b,'test-output/panel.html');await q.evaluate(()=>boot(5));assert.equal(await q.locator('#hello').isVisible(),false,'switched off');assert.equal(await q.locator('header').isVisible(),true);await q.close()
}

// Android holds the settings. The page must send them at once and accept them back.
async function kept(b){
 const p=await open(b,'test-output/panel.html'),took=async()=>(await p.evaluate(()=>(window.sent||[]).splice(0))).filter(x=>x.startsWith('keep/'));
 await p.evaluate(()=>boot(5));await p.click('#settings');await p.fill('#myName','Taha');await p.fill('#myPlate','lea 1234');await p.click('#closeMine');await p.waitForTimeout(600);
 const last=(await took()).pop(),json=decodeURIComponent(last.slice(5));assert.equal(JSON.parse(json).plate,'LEA 1234');assert.equal(JSON.parse(json).name,'Taha');
 await p.evaluate(()=>{localStorage.clear();Storage.prototype.setItem=()=>{}});await p.reload();assert.equal(await p.text('platetext'),'');
 await p.evaluate(x=>mine('',x),b64(json.replace('"hello":false','"hello":true')));await p.evaluate(()=>boot(9));
 assert.equal(await p.text('platetext'),'LEA 1234');assert.equal(await p.inputValue('#myName'),'Taha');assert.equal(await p.text('who'),'Taha','the welcome uses the restored name');
 await p.evaluate(()=>mine('',''));assert.equal(await p.text('platetext'),'LEA 1234');
 assert.deepEqual(p.errors,[]);await p.close()
}

async function music(b){
 const p=await open(b,'test-output/panel.html'),took=()=>p.evaluate(()=>(window.sent||[]).splice(0));
 await p.evaluate(()=>boot(5));await p.waitForTimeout(4600);const polls=(await took()).filter(x=>x==='song').length;assert.equal(polls>=1&&polls<=3,true,'polls '+polls);
 await p.evaluate(()=>song('lockedplay',''));assert.equal(await p.text('artist'),'Tap to show song names');assert.equal(await p.locator('#media.playing').count(),1);
 await p.click('#song');assert.equal(await p.locator('#allow').isVisible(),true);await took();await p.click('#access');await p.waitForTimeout(300);assert.equal((await took()).includes('access'),true);
 await p.evaluate(x=>song('play',x),b64('<i>Dil</i>\nنصرت\n200000\n50000\n0\n'));
 assert.equal(await p.text('title'),'<i>Dil</i>');assert.equal(await p.text('bigartist'),'نصرت');assert.equal(await p.locator('#allow').isVisible(),false);
 assert.equal(await p.locator('#player').isVisible(),true,'a song update keeps the player open');
 await p.waitForTimeout(300);assert.equal((await took()).filter(x=>x==='art').length,1);
 const jpg=fs.readFileSync('assets/civic.jpg').toString('base64');
 await p.evaluate(x=>art(x),jpg);await p.waitForTimeout(400);assert.equal(await p.locator('#bigcover img').isVisible(),true);
 assert.match(await p.evaluate(()=>document.getElementById('media').style.backgroundColor),/^rgb/);
 await p.evaluate(x=>song('play',x),b64('<i>Dil</i>\nنصرت\n200000\n53000\n0\n'));await p.waitForTimeout(200);assert.equal((await took()).includes('art'),false,'the same song keeps its cover');
 await p.waitForTimeout(2100);assert.match(await p.text('now'),/^0:5[4-6]$/);assert.equal(await p.text('length'),'3:20');
 await p.click('#big-next');await p.waitForTimeout(1000);const sent=await took();assert.equal(sent.includes('next')&&sent.lastIndexOf('song')>sent.indexOf('next'),true,'asks for the new song');
 await p.evaluate(x=>song('pause',x),b64('B\n\n0\n0\n0\n'));assert.equal(await p.locator('#bigcover img').isVisible(),false,'old cover is gone');assert.equal(await p.text('now'),'');
 await p.evaluate(()=>back());assert.equal(await p.locator('#player').isVisible(),false);
 await p.evaluate(()=>song('none',''));assert.equal(await p.text('title'),'Music');
 assert.deepEqual(p.errors,[]);await p.close()
}

async function screens(b,width,height){
 const p=await open(b,'assets/index.html',{width,height}),shot=n=>p.screenshot({path:`test-output/${n}-${width}x${height}.png`});
 // Nothing may leave the screen and no two buttons may overlap.
 const layout=()=>p.evaluate(()=>{
  const r=[...document.querySelectorAll('button,g[role=button]')].map(e=>({id:e.id,b:e.getBoundingClientRect()})).filter(x=>x.b.width);
  const bad=r.filter(x=>x.b.left<-1||x.b.top<-1||x.b.right>innerWidth+1||x.b.bottom>innerHeight+1).map(x=>x.id);
  r.forEach((x,i)=>r.slice(i+1).forEach(y=>{if(Math.min(x.b.right,y.b.right)-Math.max(x.b.left,y.b.left)>2&&Math.min(x.b.bottom,y.b.bottom)-Math.max(x.b.top,y.b.top)>2)bad.push(x.id+'/'+y.id)}));
  return bad});
 await p.waitForTimeout(2200);await shot('idle');
 assert.equal(await p.locator('#live').getAttribute('d'),'','the launch sweep ends empty');
assert.deepEqual(await layout(),[],width+'x'+height);
 await p.evaluate(()=>{sample(20,4,0,0.1);vehicleEvent('ready','obd');for(const s of ['410582','13.9V'])vehicleEvent('obd',btoa(s),Date.now());vehicleEvent('ready','bridge');vehicleEvent('bridge',btoa('EE1,2850,1,1,1,0,0'),Date.now());
  song('play',btoa('Tajdar-e-Haram\nAtif Aslam\n622000\n205000\n0\n'));document.getElementById('myPlate').value='civic 05';document.getElementById('myPlate').oninput();
  for(const [i,v] of [['temp','90°C'],['volt','13.9 V'],['trip','12.4 km'],['drive','24 min']]){document.getElementById(i).textContent=v;document.getElementById(i).parentNode.className=''}document.getElementById('status').textContent=document.getElementById('link').textContent='Demo'});
 // The scale, lamps and big numbers keep clear of each other, and the header fits.
 const clash=()=>p.evaluate(()=>{
  const t=[...document.querySelectorAll('#ticks text,.lamp .word,.lamp path,#speed,#rpm,#fix text,#tach text')].map(e=>({n:e.textContent||e.parentNode.id,b:e.getBoundingClientRect(),y:+(e.id==='speed'||e.id==='rpm')*.2})),bad=[];
  t.forEach((a,i)=>t.slice(i+1).forEach(c=>{if(Math.min(a.b.right,c.b.right)-Math.max(a.b.left,c.b.left)>1&&Math.min(a.b.bottom-a.b.height*a.y,c.b.bottom-c.b.height*c.y)-Math.max(a.b.top+a.b.height*a.y,c.b.top+c.b.height*c.y)>5)bad.push(a.n+'/'+c.n)}));
  const h=['time','info','tools','dock'].map(i=>document.getElementById(i));
  h.forEach(e=>{if(e.scrollWidth>e.clientWidth+1)bad.push('wide '+e.id)});
  const last=[...document.querySelectorAll('#info div')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect()),tl=h[2].getBoundingClientRect(),tm=h[0].getBoundingClientRect();
  if(last.some(r=>Math.min(r.right,tl.right)-Math.max(r.left,tl.left)>1&&Math.min(r.bottom,tl.bottom)-Math.max(r.top,tl.top)>1||Math.min(r.right,tm.right)-Math.max(r.left,tm.left)>1&&Math.min(r.bottom,tm.bottom)-Math.max(r.top,tm.top)>1))bad.push('header');
  return bad});
 await p.waitForTimeout(700);assert.deepEqual(await clash(),[],'clash '+width+'x'+height);
 await p.waitForFunction(()=>!document.getElementById('scene').className);
 await shot('live');
 await p.evaluate(()=>sample(188/3.6,4,0,0));assert.deepEqual(await p.evaluate(()=>{
  const s=document.getElementById('speed').getBoundingClientRect();
  return [...document.querySelectorAll('#ticks text')].filter(t=>{const b=t.getBoundingClientRect();return b.right>s.left&&b.left<s.right&&b.bottom>s.top+s.height*.2&&b.top<s.bottom-s.height*.2}).map(t=>t.textContent)}),[],'three digits clear the scale');
 await shot('fast');await p.reload();
 await p.click('#car');await shot('setup');await p.click('#closeSetup');
 const inside=(box,skip)=>p.evaluate(([b,s])=>[...document.querySelectorAll(b+' button,'+b+' input,'+b+' div')].filter(e=>e.offsetWidth&&!e.closest('.bars')).filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1||(!s&&(r.top<-1||r.bottom>innerHeight+1))}).map(e=>e.id||e.className),[box,skip]);
 await p.click('#settings');await p.fill('#myName','Taha');await p.fill('#myTo','my Honda Civic 2005');await p.fill('#myPlate','CIVIC 05');await shot('mine');assert.deepEqual(await inside('#mine',true),[]);await p.click('#closeMine');
 await p.evaluate(x=>song('play',x),b64('Tajdar-e-Haram, a very long title that needs two lines\nAtif Aslam\n622000\n205000\n0\n'));
 await p.click('#cover');await shot('player');assert.deepEqual(await inside('#player'),[]);await p.click('#closePlayer');
 await p.click('#settings');await p.click('#tryHello');await p.waitForTimeout(2300);await shot('hello');assert.deepEqual(await inside('#hello'),[]);await p.click('#hello');
 await p.evaluate(x=>appList('radio',x),b64(['Radio','Spotify','YouTube','Bluetooth Music','Maps','Settings','File Manager','Chrome','Steering Wheel Control Setup','نقشہ'].join('\n')+'\n'));await shot('apps');
 assert.deepEqual(p.errors,[]);await p.close()
}

function writePanel(){
 let html=fs.readFileSync('assets/index.html','utf8');
 for(const [a,c] of [["location.href.indexOf('file:///android_asset/')===0",'true'],["location.href='eagle://'+queue.shift()",'(window.sent=window.sent||[]).push(queue.shift())']]){
  assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>c)}
 fs.mkdirSync('test-output',{recursive:true});fs.writeFileSync('test-output/panel.html',html);
 fs.copyFileSync('assets/civic.jpg','test-output/civic.jpg');
}

(async()=>{
 writePanel();
 await new Promise(f=>site.listen(0,'127.0.0.1',f));base='http://127.0.0.1:'+site.address().port+'/';
 const b=await chromium.launch({channel:'chrome',headless:true,timeout:60000});
 try{
  // The tests measure time, so a small machine runs fewer of them at once.
  const jobs=[panel,welcome,music,kept,readings,lampsAndDemo,personal,...[[1024,600],[800,480],[1280,720],[1280,480],[600,1024]].map(s=>x=>screens(x,...s))];
  const lane=async()=>{while(jobs.length)await jobs.shift()(b)};
  await Promise.all([...Array(Math.max(2,Math.min(jobs.length,os.cpus().length)))].map(lane));
  console.log('Welcome, number plate, music, GPS, OBD2, sensor box, lamps, demo, shortcuts, reconnect and layout passed')
 }finally{await b.close();site.close()}
})().catch(e=>{console.error(e);if(process.env.GITHUB_ACTIONS)console.log('::error::'+String(e.stack).slice(0,900).replace(/%/g,'%25').replace(/\r?\n/g,'%0A'));process.exitCode=1})
