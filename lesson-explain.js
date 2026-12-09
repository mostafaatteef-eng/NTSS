/* EBDA lesson explanation panel.
 * Renders the explanation that now opens every lesson: a short video (when one is
 * published), the core idea, the concept flow, how it works, a worked example and a
 * think-about-it question, before the experiment, the check and the 50 questions.
 *
 * Content comes from ai-explain.js, generated from the NTSS-AI content repository.
 * Lessons outside the first three units of each grade have no explanation yet; they
 * show the same "under preparation" notice instead of an empty box.
 */
window.NTSS_EXPLAIN_PANEL=(function(){
 "use strict";
 /* English interface mode. "full" shows the complete English explanation (idea, flow,
  * how it works, worked example, key point and the think question in English) whenever
  * the lesson has one in the content source, and falls back to the short English
  * summary blocks when it does not. "summary" forces the summary blocks. "arabic"
  * shows the Arabic explanation under both interface languages. */
 const EN_MODE="full";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const lang=()=>{try{return window.EBDA_I18N?.current?.()||"ar"}catch(_){return "ar"}};
 const str={
  ar:{
   eyebrow:"الشرح · قبل التجربة والأسئلة",
   title:"الفكرة الأساسية",
   how:"كيف يعمل المفهوم؟",
   example:"مثال تطبيقي",
   think:"سؤال للتفكير",
   reveal:"اكشف الإجابة",
   video:"شرح الدرس بالفيديو",
   videoSoon:"الفيديو قيد الإعداد",
   videoSoonNote:"شرح الدرس بالفيديو لسه بيتجهز. الشرح المكتوب جاهز تحت.",
   lessonSoon:"الشرح قيد الإعداد",
   lessonSoonNote:"شرح الدرس ده وفيديوه لسه بيتجهزوا. تقدر تبدأ بالمعمل أو بأسئلة الدرس دلوقتي، وهنضيف الشرح هنا أول ما يخلص.",
   englishOnly:"ملخص إنجليزي",
   arabicNote:"سؤال التفكير بالعربي.",
   play:"شغّل الفيديو",
   minutes:(m,s)=>m+":"+(s<10?"0"+s:s)
  },
  en:{
   eyebrow:"EXPLANATION · BEFORE THE LAB AND THE QUESTIONS",
   title:"The core idea",
   how:"How it works",
   example:"Worked example",
   think:"Think about it",
   reveal:"Reveal the answer",
   video:"Lesson video",
   videoSoon:"Video in preparation",
   videoSoonNote:"The lesson video is still being produced. The written explanation below is ready.",
   lessonSoon:"Explanation in preparation",
   lessonSoonNote:"This lesson's explanation and video are still being produced. You can start with the lab or the lesson questions now; they will appear here as soon as they are ready.",
   englishOnly:"English summary",
   arabicNote:"The think question is in Arabic.",
   play:"Play the video",
   minutes:(m,s)=>m+":"+(s<10?"0"+s:s)
  }
 };
 function text(){return str[lang()]||str.ar}

 function get(g,u0,i0){
  const table=window.NTSS_EXPLAIN;
  if(!table)return null;
  return table[g+":"+u0+":"+i0]||null;
 }
 function has(g,u0,i0){return !!get(g,u0,i0)}

 function duration(seconds){
  if(!seconds&&seconds!==0)return "";
  const m=Math.floor(seconds/60),s=Math.floor(seconds%60);
  return (str[lang()]||str.ar).minutes(m,s);
 }

 function play(button){
  const id=button?.dataset?.videoId;
  if(!id)return;
  const frame=document.createElement("iframe");
  frame.className="explain-frame";
  frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?autoplay=1&rel=0&modestbranding=1";
  frame.title=button.getAttribute("aria-label")||"Lesson video";
  frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
  frame.allowFullscreen=true;
  frame.setAttribute("loading","lazy");
  const host=button.parentElement;
  if(host){host.innerHTML="";host.appendChild(frame)}
}

 function videoCard(record){
  const s=text();
  const video=record&&record.video||{};
  if(video.youtubeId){
   const dur=duration(video.durationSeconds);
   const bind=(window.NTSS_EVENTS&&window.NTSS_EVENTS.bind)
    ?window.NTSS_EVENTS.bind("click",function(){play(this)},"NTSS_EXPLAIN_PANEL.play")
    :"";
   return '<section class="explain-video"><div class="eyebrow">'+esc(s.video)+'</div>'+
    '<button type="button" class="explain-poster" data-video-id="'+esc(video.youtubeId)+'" '+bind+' aria-label="'+esc(s.play)+'">'+
    '<img src="https://i.ytimg.com/vi/'+encodeURIComponent(video.youtubeId)+'/hqdefault.jpg" alt="" loading="lazy">'+
    '<span class="explain-play" aria-hidden="true"></span>'+
    (dur?'<span class="explain-duration">'+esc(dur)+'</span>':'')+
    '</button></section>';
  }
  return '<section class="explain-video is-soon"><div class="eyebrow">'+esc(s.video)+'</div>'+
   '<p class="explain-soon-title">'+esc(s.videoSoon)+'</p><p class="explain-soon-note">'+esc(s.videoSoonNote)+'</p></section>';
 }

 function exampleBlock(example){
  if(Array.isArray(example))return '<div class="explain-steps" dir="ltr">'+example.map(line=>'<p>'+esc(line)+'</p>').join("")+'</div>';
  return '<div dir="ltr">'+esc(example)+'</div>';
 }

 function fullEnCard(record){
  const s=str.en,f=record.en.full;
  const flow=(f.flow||[]).length?('<div class="explain-flow" dir="ltr">'+f.flow.map((chip,i)=>(i?'<span class="explain-arrow" aria-hidden="true">→</span>':'')+'<span class="explain-chip">'+esc(chip)+'</span>').join("")+'</div>'):'';
  const how=Array.isArray(f.how)
   ?'<ul class="explain-points" dir="ltr">'+f.how.map(line=>'<li>'+esc(line)+'</li>').join("")+'</ul>'
   :'<p class="explain-how" dir="ltr">'+esc(f.how)+'</p>';
  return '<section class="explain-card" dir="ltr"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+
   '<p class="explain-lead" dir="ltr">'+esc(f.idea)+'</p>'+flow+
   '<h3 dir="ltr">'+esc(s.how)+'</h3>'+how+
   '<div class="explain-example"><small>'+esc(s.example)+'</small>'+exampleBlock(f.example)+'</div>'+
   (f.remember?'<p class="explain-key" dir="ltr">'+esc(f.remember)+'</p>':'')+
   (f.think?'<details class="explain-think" dir="ltr"><summary>'+esc(s.think)+': '+esc(f.think)+'</summary><p class="explain-think-answer" dir="ltr">'+esc(f.thinkAnswer)+'</p></details>':'')+
   '</section>';
 }

 function body(record){
  const s=text(),ar=record.ar||{},en=record.en||{};
  if(lang()==="en"&&EN_MODE!=="arabic"&&en.full)return fullEnCard(record);
  if(lang()==="en"&&EN_MODE==="summary"){
   const rows=[];
   if(en.summary)rows.push('<p class="explain-lead" dir="ltr">'+esc(en.summary)+'</p>');
   if(en.concept)rows.push('<h3 dir="ltr">'+esc(s.how)+'</h3><p class="explain-how" dir="ltr">'+esc(en.concept)+'</p>');
   if(en.example)rows.push('<div class="explain-example"><small>'+esc(s.example)+'</small><div dir="ltr">'+esc(en.example)+'</div></div>');
   if(en.key)rows.push('<p class="explain-key" dir="ltr">'+esc(en.key)+'</p>');
   if(ar.think)rows.push('<details class="explain-think" dir="ltr"><summary>'+esc(s.think)+'</summary><div dir="rtl"><p>'+esc(ar.think)+'</p><p class="explain-think-answer">'+esc(ar.thinkAnswer)+'</p></div><small>'+esc(s.arabicNote)+'</small></details>');
   return '<section class="explain-card" dir="ltr"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+rows.join("")+'</section>';
  }
  const flow=(ar.flow||[]).length?('<div class="explain-flow" dir="ltr">'+ar.flow.map((chip,i)=>(i?'<span class="explain-arrow" aria-hidden="true">→</span>':'')+'<span class="explain-chip">'+esc(chip)+'</span>').join("")+'</div>'):'';
  return '<section class="explain-card" dir="rtl"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+
   '<p class="explain-lead">'+esc(ar.idea)+'</p>'+flow+
   '<h3>'+esc(s.how)+'</h3><p class="explain-how">'+esc(ar.how)+'</p>'+
   '<div class="explain-example"><small>'+esc(s.example)+'</small><div dir="auto">'+esc(ar.example)+'</div></div>'+
   (ar.think?'<details class="explain-think"><summary>'+esc(s.think)+': '+esc(ar.think)+'</summary><p>'+esc(ar.thinkAnswer)+'</p></details>':'')+
   '</section>';
 }

 function soonNotice(){
  const s=text();
  return '<section class="explain-card explain-card--soon" dir="rtl"><div class="eyebrow">'+esc(s.eyebrow)+'</div>'+
   '<p class="explain-soon-title">'+esc(s.lessonSoon)+'</p>'+
   '<p class="explain-soon-note">'+esc(s.lessonSoonNote)+'</p></section>';
 }

 /* Render the explanation block for a lesson. Always returns markup: covered lessons
  * get the content, the rest get the "under preparation" notice. */
 function render(g,u0,i0){
  const record=get(g,u0,i0);
  if(!record)return soonNotice();
  /* The explanation comes first, the video card right after it: a student reads
   * the idea before choosing to watch, and the lesson actions sit below both. */
  const parts=[body(record),videoCard(record)];
  return parts.join("");
 }

 function mount(root){
  const nodes=root?root.querySelectorAll("[data-video-id]"):[];
  for(const node of nodes){
   if(node.dataset.explainBound)continue;
   node.dataset.explainBound="1";
   node.addEventListener("click",()=>play(node));
  }
 }

 return {render,get,has,play,mount,count:()=>Object.keys(window.NTSS_EXPLAIN||{}).length};
})();
