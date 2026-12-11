import {createRequire} from "node:module";
const loadUiEvents=createRequire(import.meta.url)("../test-ui-events.cjs");
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=file=>readFileSync(file,"utf8");
const main=read("app-main.js");
const subjects=[
 ["ai","AI & Data Analysis",null,"practice-workshop.js"],
 ["da","Data Analysis","dataAnalysisOpen","data-analysis-practice.js"],
 ["math","Mathematics","mathOpen","math-practice.js"],
 ["en","Advanced English","englishOpen","english-practice.js"],
 ["physics","Physics STEM","physicsOpen","physics-practice.js"],
 ["de","German","germanOpen","german-practice.js"],
 ["ar","Arabic Language","arabicOpen","arabic-practice.js"],
 ["be","Business English","businessOpen","business-english-practice.js"],
 ["social","Social Studies","socialOpen","social-studies-practice.js"],
 ["civics","National Education","civicsOpen","civics-practice.js"],
 ["economics","Economics","economicsOpen","economics-practice.js"]
];
// Product decision (2026-12-10): the lesson is readable without a name. The name is
// asked once, when a certificate is issued, and reused from device storage.
assert.doesNotMatch(main,/function namedLessonGate\(/,"Lesson entry must not gate content behind a name");
assert.doesNotMatch(main,/ebda-name-gate/,"No name gate markup may remain in the lesson renderer");
assert.match(main,/function registerNamedLesson\(/,"Every subject registers its lesson context");
assert.match(main,/function resumeCardView\(/,"A saved attempt is offered without blocking the lesson");
assert.match(main,/function resumeSavedAttempt\(/,"The saved attempt can be resumed from the card");
assert.match(main,/function startFreshAttempt\(/,"The student can start a fresh attempt from the card");
const completionSource=read("lesson-completion.js");
assert.match(completionSource,/function nameForCertificate\(/,"Certificate-time name entry must exist");
assert.match(completionSource,/ebda-student-name/,"Device name must persist");
for(const [subject,label,fn,file] of subjects){
 const practice=read(file);
 if(fn){
  const opener=new RegExp("function "+fn+"\\(i\\)\\{[\\s\\S]{0,"+(subject==="da"?1200:700)+"}?registerNamedLesson\\(\\\""+subject+"\\\"");
  assert.match(main,opener,subject+" name entry must be registered");
 }
 if(/EBDA_PRACTICE_FRAMEWORK\.create\(/.test(practice)){assert.match(read("unified-practice.js"),/EBDA_COMPLETION\.render\(/,"unified framework lesson completion")}
 else assert.match(practice,/EBDA_COMPLETION\.(render|participation)\(/,subject+" lesson completion");
 assert.doesNotThrow(()=>new vm.Script(practice,{filename:file}));
}
const business=read("business-english-practice.js");
assert.match(business,/EBDA_COMPLETION\.participation\(/);
assert.match(business,/completeProject/);
const window={NTSS_ORIGINAL_LOGO:""};window.localStorage=(()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)}}})();loadUiEvents(window);
new Function("window",read("lesson-completion.js"))(window);
const completion=window.EBDA_COMPLETION;
for(const [subject,label] of subjects){
 const key=[subject,1,0,0].join(":");
 completion.setName(key,"QA Student");
 completion.open(key);
 assert.equal(completion.setName(key,"Different Student"),false,"Starting name is immutable");
 assert.equal(completion.getName(key),"QA Student");
 const base={subject,grade:1,unit:0,index:0,lesson:"Lesson title",total:50};
 const pass=completion.render({...base,correct:35});
 const fail=completion.render({...base,correct:34});
 assert.ok(pass.includes("QA Student"),subject+" personalized certificate");
 assert.ok(pass.includes('id="ebda-certificate-sheet"'),subject+" certificate at 70 percent");
 assert.ok(!fail.includes('id="ebda-certificate-sheet"'),subject+" must not award a certificate below threshold");
}
// Device name reuse and certificate-time entry.
completion.setName("physics:2:1:3","Device Student");
assert.equal(completion.getName("german:3:2:1"),"Device Student","Device name is reused across lessons");
assert.equal(completion.nameForCertificate("civics:1:0:0","Late Student"),true,"Certificate name accepted");
completion.open("civics:1:0:0");
const lateCertificate=completion.render({subject:"civics",grade:1,unit:0,index:0,lesson:"Late lesson",correct:50});
assert.ok(lateCertificate.includes('id="ebda-certificate-sheet"')&&lateCertificate.includes("Late Student"),"Certificate sheet carries the name entered at the end");
const freshWindow={NTSS_ORIGINAL_LOGO:""};freshWindow.localStorage=(()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)}}})();
loadUiEvents(freshWindow);new Function("window",read("lesson-completion.js"))(freshWindow);
const fresh=freshWindow.EBDA_COMPLETION;
const unnamed=fresh.render({subject:"german",grade:1,unit:0,index:1,lesson:"Unnamed",correct:50});
assert.ok(unnamed.includes("ebda-certificate-name"),"Name form shown at the certificate when none exists");
assert.ok(!unnamed.includes('id="ebda-certificate-sheet"'),"No certificate before a name is given");
assert.equal(fresh.nameForCertificate("german:1:0:1","Certificate Student"),true,"Certificate name accepted");
fresh.open("german:1:0:1");
const issuedCertificate=fresh.render({subject:"german",grade:1,unit:0,index:1,lesson:"Unnamed",correct:50});
assert.ok(issuedCertificate.includes('id="ebda-certificate-sheet"')&&issuedCertificate.includes("Certificate Student"),"Certificate sheet issued with the entered name");
const participation=completion.participation({subject:"be",grade:1,unit:0,index:0,lesson:"Workplace Project"});
assert.ok(participation.includes("Certificate of Participation")&&participation.includes("QA Student"));
assert.ok(participation.includes("Not graded"),"Project must never claim an assessed score");
console.log("Certificate coverage passed: reading needs no name, certificate-time name entry, device name reuse, eleven subject completion pathways, project participation and 70% eligibility.");

assert.equal(typeof completion.edit,"undefined");
for(const arabic of [true,false]){
 const result=completion.render({subject:"math",grade:1,unit:0,index:0,lesson:"Test",correct:50,arabic});
 assert.ok(!result.includes('id="ebda-student-name"')&&!result.includes('EBDA_COMPLETION.edit('));
}
const escapedKey="math:2:0:0";
completion.setName(escapedKey,'<img src=x onerror=alert(1)>');
completion.open(escapedKey);
const escaped=completion.render({subject:"math",grade:2,unit:0,index:0,lesson:"Test",correct:50});
assert.ok(escaped.includes('&lt;img')&&!escaped.includes('<img src=x'));
completion.restoreIdentity(escapedKey,null);completion.open(escapedKey);
assert.ok(!completion.render({subject:"math",grade:2,unit:0,index:0,lesson:"Test",correct:50}).includes('id="ebda-certificate-sheet"'));
assert.equal(completion.checkpointIdentity(escapedKey),null,"Legacy learning-only status survives another save");
completion.freshAttempt(escapedKey);completion.open(escapedKey);
assert.ok(completion.render({subject:"math",grade:2,unit:0,index:0,lesson:"Test",correct:50}).includes('id="ebda-certificate-sheet"'));
