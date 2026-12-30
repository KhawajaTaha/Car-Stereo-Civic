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
 for(const [width,height] of [[1024,600],[800,480],[1280,720],[1280,480]]){
 await p.setViewportSize({width,height});await p.evaluate(()=>{sample(20,4,0,0.1);document.getElementById('status').textContent='DEMO'});
 await p.screenshot({path:'test-output/screen'+width+'x'+height+'.png'})}
 console.log('Dashboard UI, speed conversion, rejection, expiry and night mode tests passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

