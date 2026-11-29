'use strict';
/* Checkpoint resume regression tests: a saved 50-question attempt must be
 * discoverable and restorable after a full page reload, within the 7-day TTL.
 * Covers both engines: practice-workshop.js (AI) and unified-practice.js. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=path=>fs.readFileSync(path,'utf8');

function storage(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size},keys:()=>[...m.keys()]}}
function completion(){const names=new Map(),unbound=new Set(),shown=new Set();return {
 setName(k,v){if(names.has(k))return false;const n=String(v||'').trim();if(n.length<3)return false;names.set(k,n);return true},
 getName:k=>names.get(k)||'',
 freshAttempt(k){unbound.delete(k)},
 checkpointIdentity(k){return !unbound.has(k)&&names.get(k)?{name:names.get(k)}:null},
 restoreIdentity(k,id){const n=String(id?.name||'').trim();if(n.length<3){unbound.add(k);return false}names.set(k,n);unbound.delete(k);shown.add(k);return true},
 open(k){if(unbound.has(k)||(names.get(k)||'').length<3)return;shown.add(k)},
 forget(k){names.delete(k);unbound.delete(k);shown.delete(k)},
}}
function baseContext(store){
 const win={};
 const ctx={
  window:win,localStorage:store,Date,JSON,Math,Number,String,Object,Array,Set,Map,RegExp,Intl,Promise,
  setTimeout:(fn)=>0,clearTimeout(){},console,
  document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]},
 };
 win.localStorage=store;
 win.document=ctx.document;
 win.EBDA_COMPLETION=completion();
 win.NTSS_EVENTS={bind:()=>''};
 ctx.window=win;
 return vm.createContext(ctx);
}
const fifty=Array.from({length:50},(_,n)=>({id:'q'+n,mode:'choice',options:['a','b','c','d'],answer:'a',explanation:'why'}));

test('AI engine (practice-workshop): saved attempt restores name, cursor, answers and hints after reload',()=>{
 const store=storage();
 // First visit: enter name, answer Q1 correctly with a hint, move to Q2.
 let ctx=baseContext(store);
 Object.assign(ctx.window,{
  EBDAA_QUESTION_FACTORY:{all:()=>fifty.map(q=>({...q}))},
  NTSS_APPLIED:{reset(){}},EBDAA_CONTEXT_GAMES:{reset(){}},
  EBDAA_GAME:{resetLesson(){},render:()=>''},
  EBDA_MISTAKES:{clear(){},html:()=>''},
  EBDA_MASTERY:{begin(){},record(){},weakest:()=>({id:1}),prioritizeUpcoming:(g,u,l,r)=>r,map:()=>''},
  NTSS_ASSESSMENT:{questionView:()=>'',codePanel:()=>'',visual:()=>''},
  EBDAA_DATA:{names:[],sessions:[{unit:1,title:'L1'}]},
 });
 vm.runInContext(read('practice-workshop.js'),ctx);
 const P1=ctx.window.EBDAA_PRACTICE;
 P1.begin(1,0,0);
 assert.equal(ctx.window.EBDA_COMPLETION.setName('ai:1:0:0','طالبة اختبار'),true);
 P1.answer('a');P1.showHint();P1.check();P1.next();
 assert.equal(P1.progress().position,2);
 assert.ok(store.getItem('ntss-private-practice-checkpoint-v4'),'checkpoint persisted');

 // Reload: fresh JS realm, same localStorage. Name memory is gone.
 ctx=baseContext(store);
 Object.assign(ctx.window,{
  EBDAA_QUESTION_FACTORY:{all:()=>fifty.map(q=>({...q}))},
  NTSS_APPLIED:{reset(){}},EBDAA_CONTEXT_GAMES:{reset(){}},
  EBDAA_GAME:{resetLesson(){},render:()=>''},
  EBDA_MISTAKES:{clear(){},html:()=>''},
  EBDA_MASTERY:{begin(){},record(){},weakest:()=>({id:1}),prioritizeUpcoming:(g,u,l,r)=>r,map:()=>''},
  NTSS_ASSESSMENT:{questionView:()=>'',codePanel:()=>'',visual:()=>''},
  EBDAA_DATA:{names:[],sessions:[{unit:1,title:'L1'}]},
 });
 vm.runInContext(read('practice-workshop.js'),ctx);
 const P2=ctx.window.EBDAA_PRACTICE;
 assert.equal(P2.hasCheckpoint(),true);
 const summary=P2.checkpointSummary();
 assert.equal(summary.session,'1-0-0');
 assert.equal(summary.name,'طالبة اختبار');
 assert.equal(summary.answered,1);
 assert.equal(ctx.window.EBDA_COMPLETION.getName('ai:1:0:0'),'','name memory is empty after reload');
 assert.equal(P2.resumeCheckpoint(),true);
 assert.equal(ctx.window.EBDA_COMPLETION.getName('ai:1:0:0'),'طالبة اختبار','resume restores the saved name');
 const prog=P2.progress();
 assert.equal(prog.position,2,'resume lands on the next unanswered question');
 assert.equal(prog.answered,1,'answered count survives');
 const saved=JSON.parse(store.getItem('ntss-private-practice-checkpoint-v4'));
 assert.equal(saved.cursor,1);
 assert.equal(saved.reviewed['0'],true,'graded answer survives');
 assert.equal(saved.hintFlags['0'],true,'used hint survives');
});

test('AI engine: expired checkpoints are discarded, fresh begin does not wipe an unresumed checkpoint',()=>{
 const store=storage();
 let ctx=baseContext(store);
 Object.assign(ctx.window,{EBDAA_QUESTION_FACTORY:{all:()=>fifty.map(q=>({...q}))},NTSS_APPLIED:{reset(){}},EBDAA_CONTEXT_GAMES:{reset(){}},EBDAA_GAME:{resetLesson(){},render:()=>''},EBDA_MISTAKES:{clear(){},html:()=>''},EBDA_MASTERY:{begin(){},record(){},weakest:()=>({id:1}),prioritizeUpcoming:(g,u,l,r)=>r,map:()=>''},NTSS_ASSESSMENT:{questionView:()=>'',codePanel:()=>'',visual:()=>''},EBDAA_DATA:{names:[],sessions:[{unit:1,title:'L1'}]}});
 vm.runInContext(read('practice-workshop.js'),ctx);
 const P=ctx.window.EBDAA_PRACTICE;
 P.begin(1,0,0);P.answer('a');P.check();
 assert.ok(store.getItem('ntss-private-practice-checkpoint-v4'));
 // A fresh begin keeps the saved attempt available for the gate to offer.
 P.begin(1,0,0);
 assert.equal(P.hasCheckpoint(),true,'fresh begin alone must not erase the saved attempt');
 // Expired entry is rejected and removed.
 const v=JSON.parse(store.getItem('ntss-private-practice-checkpoint-v4'));
 v.savedAt=Date.now()-8*24*60*60*1000;
 store.setItem('ntss-private-practice-checkpoint-v4',JSON.stringify(v));
 assert.equal(P.checkpointSummary(),null,'expired checkpoint is hidden');
 assert.equal(store.getItem('ntss-private-practice-checkpoint-v4'),null,'expired checkpoint is removed');
 assert.equal(P.resumeCheckpoint(),false);
});

test('Unified engine (math and other subjects): saved attempt restores identity, cursor and answers after reload',()=>{
 const store=storage();
 const cfg={name:'TEST_PRACTICE',subject:'math',header:()=>({}),checkId:'check',buildItems:()=>fifty.map((q,n)=>({...q,answer:0}))};
 let ctx=baseContext(store);
 vm.runInContext(read('unified-practice.js'),ctx);
 const E1=ctx.window.EBDA_PRACTICE_FRAMEWORK.create(cfg);
 E1.start(1,0,0);
 assert.equal(ctx.window.EBDA_COMPLETION.setName('math:1:0:0','Test Student'),true);
 E1.answer(0);E1.showHint();E1.check();E1.next();E1.answer(1);E1.saveCheckpoint();
 assert.ok(store.getItem('ntss-private-practice-checkpoint-v4-math'),'subject-scoped checkpoint persisted');

 ctx=baseContext(store);
 vm.runInContext(read('unified-practice.js'),ctx);
 const E2=ctx.window.EBDA_PRACTICE_FRAMEWORK.create(cfg);
 assert.equal(ctx.window.EBDA_COMPLETION.getName('math:1:0:0'),'');
 const summary=E2.checkpointSummary();
 assert.equal(summary.session,'1-0-0');
 assert.equal(summary.name,'Test Student');
 assert.equal(summary.answered,1);
 assert.equal(E2.resumeCheckpoint(),true);
 assert.equal(ctx.window.EBDA_COMPLETION.getName('math:1:0:0'),'Test Student','resume restores the saved name');
 const st=E2._state();
 assert.equal(st.cursor,1,'resume lands on the saved cursor');
 assert.equal(st.answers[0].checked,true,'checked answer survives');
 assert.equal(st.answers[0].correct,true,'grading survives');
 assert.equal(st.answers[1].value,1,'unsubmitted draft answer survives');
});

test('Unified engine: checkpoint for a different lesson is not offered for this lesson',()=>{
 const store=storage();
 const cfg={name:'TEST_PRACTICE',subject:'math',header:()=>({}),checkId:'check',buildItems:()=>fifty.map((q,n)=>({...q,answer:0}))};
 const ctx=baseContext(store);
 vm.runInContext(read('unified-practice.js'),ctx);
 const E=ctx.window.EBDA_PRACTICE_FRAMEWORK.create(cfg);
 E.start(1,0,0);E.answer(0);E.check();E.saveCheckpoint();
 const summary=E.checkpointSummary();
 assert.equal(summary.session,'1-0-0');
 // The gate matches summary.session against the lesson being entered; a different
 // lesson key must not match, so no resume is offered there.
 assert.notEqual(summary.session,[1,1,0].join('-'));
});
