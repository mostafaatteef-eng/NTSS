import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';import path from 'node:path';
/* The certificate name is collected at the completion stage, not before the lesson:
   a lesson opens straight into Learn / Apply / Check, and the completion screen asks
   for the student name before it renders the certificate. */
const root=process.cwd(),artifacts='qa-artifacts/certificate-name';fs.mkdirSync(artifacts,{recursive:true});
const server=createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');fs.createReadStream(f).pipe(res)});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const url='http://127.0.0.1:'+server.address().port+'/';const browser=await chromium.launch({args:['--no-sandbox']});let cases=0,nameReused=0;const errors=[];
const engines={ai:'EBDAA_PRACTICE','data-analysis':'EBDAA_DATA_ANALYSIS_PRACTICE',mathematics:'EBDAA_MATH_PRACTICE','advanced-english':'EBDAA_ENGLISH_PRACTICE','physics-stem':'EBDAA_PHYSICS_PRACTICE','german-language':'EBDAA_GERMAN_PRACTICE','arabic-language':'EBDAA_ARABIC_PRACTICE','business-english':'EBDAA_BUSINESS_PRACTICE','social-studies':'EBDAA_SOCIAL_STUDIES_PRACTICE',civics:'EBDAA_CIVICS_PRACTICE',economics:'EBDAA_ECONOMICS_PRACTICE'};
const NAME='طالب الاختبار';
try{
 const widths=(process.env.NTSS_QA_WIDTHS||'390,1440').split(',').map(Number).filter(Boolean);
 const langs=(process.env.NTSS_QA_LANGS||'ar,en').split(',');
 for(const width of widths)for(const lang of langs){
  const p=await browser.newPage({viewport:{width,height:1000},serviceWorkers:"block"});p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  await p.evaluate(async lang=>{if(EBDA_I18N.current()!==lang)EBDA_I18N.toggle();await NTSS_LAZY.ensureAllCurricula();await NTSS_LAZY.ensureStudio();await Promise.all(Object.keys(NTSS_LAZY.subjectFiles).map(x=>NTSS_LAZY.ensureSubject(x)))},lang);
  const lessons=await p.evaluate(()=>allSearchLessons());const groups=new Set();
  for(const l of lessons){const group=l.subject+':'+l.grade;if(groups.has(group))continue;groups.add(group);assert.ok(engines[l.subject],group);
   await p.evaluate(l=>{nav('home');searchOpen(l.grade,l.unit,l.session,l.subject)},l);
   assert.equal(await p.locator('#ebda-lesson-student-name').count(),0,'Lesson opens without an up-front name gate '+group);
   assert.equal(await p.locator('.ebda-name-gate').count(),0,'No name gate before lesson content '+group);
   if(l.subject==='ai'&&await p.locator('.lesson-jump').count())await p.locator('.lesson-jump').click();
   // Lazy subject modules can still be loading; wait for the engine, then answer all 50.
   await p.waitForFunction(engine=>{const e=window[engine];return !!(e&&e.currentQuestion&&e.currentQuestion())},engines[l.subject],{timeout:20000});
   const finished=await p.evaluate(({engine,ai})=>{const e=window[engine];for(let n=0;n<50;n++){e.continueStage?.();const q=e.currentQuestion();if(!q)break;e.answer(ai&&q.mode==='order'?q.answer.split('|'):ai&&q.mode==='live-code'?'pass':q.answer);e.check();e.next()}return e.progress?e.progress():null},{engine:engines[l.subject],ai:l.subject==='ai'});
   assert.ok(finished&&finished.finished===true,'All 50 questions completed '+group);
   await p.waitForFunction(()=>document.querySelector('#ebda-certificate-name')||document.querySelector('#ebda-certificate-sheet')||document.querySelector('.ebda-finish-print-actions'),null,{timeout:8000});
   // The completion stage collects the student name; once a name is stored on this
   // device it is reused for later certificates, so the field may not appear again.
   const field=p.locator('#ebda-certificate-name');
   if(await field.count()){await field.fill(NAME);await p.locator('.ebda-certificate-name button[type=submit]').click();}
   else{nameReused++;}
   await p.waitForFunction(()=>document.querySelector('#ebda-certificate-sheet')||document.querySelector('.ebda-finish-print-actions'),null,{timeout:8000});
   // A scored lesson asks for a preview before the sheet is drawn; a participation
   // record draws it immediately.
   if(await p.locator('#ebda-certificate-sheet').count()===0){
    await p.locator('.ebda-finish-print-actions .ebda-finish-primary').first().click();
   }
   await p.waitForSelector('#ebda-certificate-sheet',{timeout:5000});
   assert.equal(await p.locator('#ebda-certificate-sheet').count(),1,'Certificate '+group);
   assert.equal((await p.locator('.ebda-certificate-student').first().innerText()).trim(),NAME,'Certificate carries the student name '+group);
   assert.equal(await p.locator('#ebda-student-name').count(),0,'No final rename field');
   assert.equal(await p.getByRole('button',{name:/^(Edit name|تعديل الاسم)$/}).count(),0,'No rename action');
   assert.equal(await p.evaluate(()=>typeof EBDA_COMPLETION.edit),'undefined');
   await p.locator('.practice-language-bar button').first().click();
   assert.equal((await p.locator('.ebda-certificate-student').first().innerText()).trim(),NAME,'Name survives the UI language switch '+group);
   await p.locator('.practice-language-bar button').first().click();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'No overflow '+group);
   if(l.subject==='mathematics'&&l.grade===1){await p.screenshot({path:artifacts+'/certificate-'+lang+'-'+width+'.png',fullPage:true})}
   cases++;
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
 assert.ok(cases>0,'certificate groups exercised');
 console.log(JSON.stringify({ok:true,groups:cases,nameCollectedAtCompletion:true,nameReusedForLaterGroups:nameReused,errors,artifacts}));
}finally{await browser.close();await new Promise(ok=>server.close(ok))}
