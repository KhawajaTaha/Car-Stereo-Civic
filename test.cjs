const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,timeout:60000});
 try{
 const p=await b.newPage({viewport:{width:1024,height:600}});p.on('pageerror',err=>{throw err});
 await p.goto(pathToFileURL(path.resolve('assets/index.html')).href);
 const speed=()=>p.locator('#speed').textContent();
 assert.equal(await speed(),'—');
 for(const [v,a,t,s,w] of [[20,4,20,0.2,'72'],[0,4,0,0,'0'],[null,3,0,0,'—'],[10,30,0,0,'—'],[10,5,3000,0,'—'],[10,5,0,3,'—'],[100,4,0,0,'—']]){
 await p.evaluate(x=>sample(...x),[v,a,t,s]);assert.equal(await speed(),w)}
 await p.evaluate(()=>sample(10,6,2750,0));await p.waitForTimeout(550);assert.equal(await speed(),'—');
 await p.click('#night');await p.reload();assert.equal(await p.locator('#mode').innerText(),'Day');await p.click('#night');
 const text=id=>p.locator('#'+id).textContent();
 const frame=(mode,line,age=0)=>p.evaluate(([m,s,a])=>{vehicleEvent('ready',m);vehicleEvent(m,btoa(s),Date.now()-a)},[mode,line,age]);
 assert.equal(await text('rpm'),'—');
 await frame('obd','010C\r41 0C 2E E0\r');assert.equal(await text('rpm'),'3000');assert.equal(await text('low'),'LIGHTS –');
 await frame('obd','41 0C 00 00');assert.equal(await text('rpm'),'0');
 await frame('obd','NO DATA');assert.equal(await text('rpm'),'—');
 await frame('bridge','EE1,2000,1,0,1,0,0');assert.equal(await text('left'),'LEFT ON');assert.equal(await text('right'),'RIGHT OFF');
 await frame('bridge','EE1,0,1,1,0,0,1');assert.equal(await text('high'),'HIGH ON');assert.equal(await text('right'),'RIGHT ON');
 await frame('bridge','EE1,-,-,-,-,-,-');assert.equal(await text('rpm'),'—');assert.equal(await text('low'),'LIGHTS –');
 await frame('bridge','EE1,2000,1,1,0,0,0',1900);assert.equal(await text('high'),'HIGH –');
 await frame('bridge','EE1,1200,1,0,0,0,0',1550);await p.waitForTimeout(400);assert.equal(await text('rpm'),'—');
 await p.click('#tach');await p.click('#demo');await p.click('#high');assert.equal(await text('high'),'HIGH ON');
 await p.click('#low');assert.equal(await text('high'),'HIGH OFF');
 await p.click('#hazard');assert.equal(await text('right'),'RIGHT ON');assert.equal(await text('left'),'LEFT ON');
 await p.click('#right');assert.equal(await text('left'),'LEFT OFF');
 await p.evaluate(()=>sample(2,5,0,0));assert.equal(await text('rpm'),'—');
 await p.click('#tach');assert.equal(await p.locator('#panel').isVisible(),false);await p.reload();
 for(const [width,height] of [[1024,600],[800,480],[1280,720],[1280,480]]){
 await p.setViewportSize({width,height});await p.evaluate(()=>{sample(20,4,0,0.1);vehicleEvent('ready','bridge');vehicleEvent('bridge',btoa('EE1,2850,1,1,1,0,0'),Date.now());document.getElementById('status').textContent='DEMO';document.getElementById('link').textContent='DEMO';});
 await p.screenshot({path:'test-output/screen'+width+'x'+height+'.png'})}
 await p.setViewportSize({width:800,height:480});await p.reload();await p.screenshot({path:'test-output/idle.png'});await p.click('#low');await p.screenshot({path:'test-output/options.png'});
 console.log('GPS, OBD2, EE1, lamp logic, expiry, preview lockout and night mode passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

