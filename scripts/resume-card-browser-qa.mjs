import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';import path from 'node:path';
/* A returning student must see a prominent "pick up where you left off" card where the
   practice starts, not a small link under question 1. This checks the card appears for a
   saved on-device attempt, that resuming restores the saved progress, and that starting a
   new attempt clears the saved checkpoint. */
const root=process.cwd(),artifacts='qa-artifacts/resume-card';fs.mkdirSync(artifacts,{recursive:true});
const server=createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');fs.createReadStream(f).pipe(res)});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({args:['--no-sandbox']});const errors=[];
const CASES=[
 {label:'AI Year 1',subject:'ai',engine:'EBDAA_PRACTICE',key:'ntss-private-practice-checkpoint-v4',ai:true},
 {label:'Mathematics',subject:'mathematics',engine:'EBDAA_MATH_PRACTICE',key:'ntss-private-practice-checkpoint-v4-math',ai:false},
];
const open=async(p,subject)=>{
 await p.goto(url,{waitUntil:'load'});
 await p.evaluate(async()=>{await NTSS_LAZY.ensureAllCurricula();await NTSS_LAZY.ensureStudio();await Promise.all(Object.keys(NTSS_LAZY.subjectFiles).map(x=>NTSS_LAZY.ensureSubject(x)))});
 const lesson=await p.evaluate(s=>allSearchLessons().find(x=>x.subject===s),subject);
 assert.ok(lesson,'lesson found for '+subject);
 await p.evaluate(l=>{nav('home');searchOpen(l.grade,l.unit,l.session,l.subject)},lesson);
 await p.waitForTimeout(400);
 if(await p.locator('.lesson-jump').count())await p.locator('.lesson-jump').click();
 await p.waitForTimeout(600);
 return lesson;
};
const answerOne=(p,engine,ai)=>p.evaluate(({engine,ai})=>{
 const e=window[engine];e.continueStage?.();const q=e.currentQuestion();
 if(ai){
  if(q.mode==='order')q.answer.split('|').forEach(v=>e.chooseOrder(v));
  else if(q.mode==='number')e.answer(String(q.answer));
  else if(q.mode==='truefalse')e.answer(q.answer===true||q.answer==='true');
  else if(q.mode==='live-code')e.answer('pass');
  else e.gameChooseIndex(q.options.findIndex(x=>String(x)===String(q.answer)));
 }else e.answer(q.answer);
 e.check();e.next();
 return e.progress();
},{engine,ai});
let checked=0;
try{
 for(const c of CASES){
  const p=await browser.newPage({viewport:{width:1280,height:1000},serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(c.label+': '+e.message));
  await open(p,c.subject);
  const afterOne=await answerOne(p,c.engine,c.ai);
  assert.equal(afterOne.answered,1,c.label+' first answer recorded');
  await p.waitForTimeout(900);
  assert.ok(await p.evaluate(k=>!!localStorage.getItem(k),c.key),c.label+' checkpoint saved');
  // Re-entry: the prominent card, not a bare question.
  await open(p,c.subject);
  const card=p.locator('.ebda-resume-card');
  assert.equal(await card.count(),1,c.label+' resume card shown at practice start');
  assert.ok((await card.innerText()).includes('1'),c.label+' card states the saved progress');
  assert.equal(await p.locator('.ebda-resume-card__actions .btn.teal').count(),1,c.label+' resume button');
  assert.equal(await p.locator('.ebda-resume-card__actions .btn.light').count(),1,c.label+' start-new button');
  assert.equal(await p.locator('.ebda-resume-card__note').count(),1,c.label+' card explains both choices');
  const box=await card.boundingBox();
  assert.ok(box&&box.width>280&&box.height>140,c.label+' card is a visible block, not a text line');
  await p.screenshot({path:artifacts+'/'+c.subject+'-card.png',fullPage:false});
  await p.locator('.ebda-resume-card__actions .btn.teal').click();
  await p.waitForTimeout(600);
  assert.equal(await p.locator('.ebda-resume-card').count(),0,c.label+' card clears after resume');
  const resumed=await p.evaluate(e=>window[e].progress(),c.engine);
  assert.equal(resumed.answered,1,c.label+' resume restores the answered question');
  assert.equal(resumed.position,2,c.label+' resume lands on the next question');
  // Start a new attempt clears the saved checkpoint.
  await open(p,c.subject);
  assert.equal(await p.locator('.ebda-resume-card').count(),1,c.label+' card returns for the saved attempt');
  await p.locator('.ebda-resume-card__actions .btn.light').click();
  await p.waitForTimeout(600);
  assert.equal(await p.locator('.ebda-resume-card').count(),0,c.label+' card clears after starting over');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),c.key),null,c.label+' new attempt clears the checkpoint');
  const fresh=await p.evaluate(e=>window[e].progress(),c.engine);
  assert.equal(fresh.answered,0,c.label+' new attempt starts empty');
  assert.equal(fresh.position,1,c.label+' new attempt starts at question 1');
  await p.close();
  checked++;
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({ok:true,engines:checked,card:'prominent resume card',errors,artifacts}));
}finally{await browser.close();await new Promise(ok=>server.close(ok))}
