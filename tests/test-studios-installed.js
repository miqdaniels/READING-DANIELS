// All three teacher studios: a clip counts as recorded when it is INSTALLED in the app OR has a take in this browser.
// Fresh browser + empty storage -> installed clips already count. Banner "N new takes ... not exported yet" only when N > 0.
// jsdom, real URLs. ES5-style checks on the three pages. Run: node tests/test-studios-installed.js
const fs=require('fs'); const {JSDOM}=require('jsdom');
let pass=0,fail=0; function ck(c,m){ if(c){pass++;} else {fail++; console.log("FAIL:",m);} }
const BASE="https://miqdaniels.github.io/READING-DANIELS/";
const manifest=JSON.parse(fs.readFileSync('./audio/audio-manifest.json','utf8'));
const twRaw=JSON.parse(fs.readFileSync('./data/tall-word-lists.json','utf8'));
function inline(file){ let h=fs.readFileSync(file,'utf8'); h=h.replace(/<script src="([^"]+)"><\/script>/g,function(m,src){ return '<script>'+fs.readFileSync('./'+src,'utf8')+'</script>'; }); return h; }
function es5(src,l){ const s=src.replace(/"(?:[^"\\\n]|\\.)*"/g,'""').replace(/'(?:[^'\\\n]|\\.)*'/g,"''").replace(/\/\*[\s\S]*?\*\//g,""); ck(s.indexOf("=>")<0,l+": no arrows"); ck(!/(^|[;{}\s(])(const|let)\s+[A-Za-z_$]/.test(s),l+": no const/let"); ck(!/`/.test(s),l+": no template literals"); }
["recording-studio.html","word-studio.html","tall-studio.html"].forEach(f=>{ const h=fs.readFileSync('./'+f,'utf8'); ck(/<\/script><\/body><\/html>\s*$/.test(h),f+" ends with </script></body></html>"); es5(h.slice(h.lastIndexOf("<script>")+8,h.lastIndexOf("</script>")),f); });
function fakeIDB(store){ return { open(){ const rq={}; setTimeout(()=>{ const db={ createObjectStore(){}, transaction(){ const tx={}; tx.objectStore=()=>({ put(rec){ store[rec.id]=rec; setTimeout(()=>tx.oncomplete&&tx.oncomplete(),0); }, getAll(){ const r={}; setTimeout(()=>{ r.result=Object.keys(store).map(k=>store[k]); r.onsuccess&&r.onsuccess(); },0); return r; } }); return tx; } }; rq.result=db; rq.onupgradeneeded&&rq.onupgradeneeded(); rq.onsuccess&&rq.onsuccess(); },0); return rq; } }; }
function make(file,o){
  o=o||{}; const store=o.store||{};
  return new JSDOM(inline(file),{url:BASE+file+"?teacher",runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){
    w.__played=[]; w.__downloads=[]; w.TW_DATA_RAW=twRaw;
    w.fetch=function(u){ return Promise.resolve({ ok:true, json(){ return Promise.resolve(manifest); } }); };
    w.Audio=function(u){ const a={src:u,play(){ w.__played.push(u); return Promise.resolve(); },pause(){}}; return a; };
    w.URL.createObjectURL=function(b){ w.__lastBlob=b; return "blob:x"; }; w.URL.revokeObjectURL=function(){};
    w.HTMLAnchorElement.prototype.click=function(){ w.__downloads.push(this.download); };
    Object.defineProperty(w,"indexedDB",{value:fakeIDB(store),configurable:true});
    (o.pre||[]).forEach(function(r){ store[r.id]=Object.assign({blob:new w.Blob(["x"],{type:"audio/webm"}),mime:"audio/webm",savedAt:"2026-12-21T10:00:00.000Z"},r); });
  }}).window;
}
const tick=(n)=>new Promise(r=>setTimeout(r,n||30));
const $=(w,id)=>w.document.getElementById(id); const txt=(w,id)=>$(w,id).textContent;
const shown=(w,id)=>$(w,id).style.display!=="none";
(async function(){
  // ================= Phrases =================
  let w=make("recording-studio.html"); await w.rsReady; await tick();
  ck(w.document.querySelector(".screen.active").id==="rs-pick","Phrases: opens on the picker");
  ck(txt(w,"rs-progress")==="100 of 100 recorded","Phrases: Level 1 says 100 of 100 recorded on a fresh browser ("+txt(w,"rs-progress")+")");
  ck(/10 of 10 recorded/.test(txt(w,"rs-set-1-1")) && /10 of 10 recorded/.test(txt(w,"rs-set-1-10")),"Phrases: Set 1.1 and 1.10 are 10 of 10");
  w.rsPickLevel(2); ck(txt(w,"rs-progress")==="100 of 100 recorded" && /10 of 10 recorded/.test(txt(w,"rs-set-2-1")) && /10 of 10 recorded/.test(txt(w,"rs-set-2-10")),"Phrases: Level 2 is 100 of 100 ("+txt(w,"rs-progress")+")");
  ck(!shown(w,"rs-banner"),"Phrases: no banner with no takes");
  w.rsPickLevel(1); w.rsPickSet("1.1");
  ck(/In the app/.test(txt(w,"rs-donetag")) && !w.document.getElementById("rs-listen").disabled && !w.document.getElementById("rs-rerecord").disabled,"Phrases: installed phrase shows 'In the app', Listen + Re-record enabled");
  w.document.getElementById("rs-listen").click(); ck(w.__played[0]==="audio/L1/L1_S01_P01.webm","Phrases: Listen plays the installed file ("+w.__played[0]+")");
  w.rsSetFilter(true); ck(w.document.querySelectorAll("#rs-list li").length===1 && w.rsFirstUnrecorded()===-1,"Phrases: 'not-yet-recorded' filter hides installed phrases; no 'next unrecorded' left in Set 1.1");
  w.rsPickLevel(2); w.rsPickSet("2.1"); ck(/In the app/.test(txt(w,"rs-donetag")),"Phrases: Level 2 phrase shows In the app");
  w.__played.length=0; w.document.getElementById("rs-listen").click(); ck(w.__played[0]==="audio/L2/L2_S01_P01.webm","Phrases: Level 2 Listen plays audio/L2/ ("+w.__played[0]+")");
  // existing takes survive + banner
  const store={}; let w2=make("recording-studio.html",{store:store,pre:[{id:"L2_S01_P01",level:2},{id:"L1_S01_P01"}]}); await w2.rsReady; await tick();
  ck(txt(w2,"rs-banner").indexOf("You have 2 new takes on this computer that aren't exported yet. Export them so they don't get lost.")===0 && shown(w2,"rs-banner"),"Phrases: banner shows with 2 unexported takes ("+txt(w2,"rs-banner")+")");
  w2.rsPickLevel(2); ck(/10 of 10 recorded/.test(txt(w2,"rs-set-2-1")),"Phrases: existing take + installed clips both count (Level 2 set 1: 10 of 10)");
  ck(!!store.L2_S01_P01 && !!store.L1_S01_P01,"Phrases: saved takes untouched in IndexedDB");
  await w2.rsExportAll(); await tick(); ck(!shown(w2,"rs-banner"),"Phrases: banner disappears after Export All");
  ck(w2.__downloads.indexOf("Phrase_recordings_all.zip")>-1,"Phrases: Export ZIP name unchanged");
  // ================= Words =================
  w=make("word-studio.html"); await w.wsReady; await tick(); w.wsCheckDone();
  ck(txt(w,"ws-progress")==="All: 872 of 1123 done","Words: all 872 installed words count as done on a fresh browser; 250 new F/G clips + shack still to record ("+txt(w,"ws-progress")+")");
  ck(!shown(w,"ws-banner"),"Words: no banner with no takes");
  w.wsPickBatch("A-G1"); w.WS.showAll=true; w.wsJump(0);
  ck(/In the app/.test(txt(w,"ws-count")) && !w.document.getElementById("ws-btn-play").disabled && !w.document.getElementById("ws-btn-redo").disabled,"Words: installed word shows 'In the app', Play + Redo enabled");
  const store3={}; w2=make("word-studio.html",{store:store3,pre:[{id:"WRD_at"},{id:"WRD_sad"},{id:"WRD_mad"}]}); await w2.wsReady; await tick();
  ck(/You have 3 new takes on this computer that aren't exported yet/.test(txt(w2,"ws-banner")) && shown(w2,"ws-banner"),"Words: banner shows 3 new takes ("+txt(w2,"ws-banner")+")");
  ck(!!store3.WRD_at && Object.keys(store3).length===3,"Words: saved takes untouched");
  w2.wsCheckDone(); w2.WS.batch="A-G1"; await w2.wsExportBatch(); await tick(40); ck(!shown(w2,"ws-banner") || /1 new take|2 new take/.test(txt(w2,"ws-banner")) ,"Words: banner counts only takes not yet exported");
  ck(w2.__downloads.some(function(n){ return /^TALL_WRD_A-G1_recordings_/.test(n); }),"Words: Export ZIP name unchanged");
  // ================= Sounds =================
  w=make("tall-studio.html"); await w.tsReady; await tick();
  const items=w.TS_ITEMS; let inst=0; items.forEach(function(x){ if((w.TALL_AUDIO&&w.TALL_AUDIO[x.id])||(w.TALL_WORD_AUDIO&&w.TALL_WORD_AUDIO[x.id])||(w.TALL_G1_DONE&&w.TALL_G1_DONE[x.id])){ inst++; } });
  ck(inst>0 && w.tsCountDone(items)===inst,"Sounds: installed clips all count on a fresh browser ("+w.tsCountDone(items)+" of "+items.length+")");
  const wordItems=items.filter(function(x){ return x.kind==="wordclip"; });
  ck(wordItems.length>0 && wordItems.every(function(x){ return w.tsDone(x.id)===!!w.TALL_WORD_AUDIO[x.id]; }),"Sounds: Level 1 word clips count from tall-word-audio.js ("+wordItems.length+" words)");
  ck(!shown(w,"ts-banner"),"Sounds: no banner with no takes");
  const firstSnd=items.find(function(x){ return w.TALL_AUDIO[x.id]; }); w.tsPickSet(w.tsSets().indexOf(firstSnd.set)); w.tsJump(w.tsItemsIn(firstSnd.set).findIndex(function(x){ return x.id===firstSnd.id; }));
  ck(/In the app/.test(txt(w,"ts-donetag")) && !$(w,"ts-listen").disabled && !$(w,"ts-rerecord").disabled,"Sounds: installed clip shows 'In the app', Listen + Re-record enabled");
  w.document.getElementById("ts-listen").click(); ck(w.__played[0]===w.TALL_AUDIO[firstSnd.id],"Sounds: Listen plays the installed file");
  const store4={}; w2=make("tall-studio.html",{store:store4,pre:[{id:"SND_01_S"}]}); await w2.tsReady; await tick();
  ck(/You have 1 new take on this computer that isn't exported yet/.test(txt(w2,"ts-banner")) && shown(w2,"ts-banner"),"Sounds: banner shows 1 new take ("+txt(w2,"ts-banner")+")");
  ck(!!store4.SND_01_S,"Sounds: saved take untouched");
  w2.TS.set=w2.tsItemsIn?w2.tsSets()[0]:null; await w2.tsExportItems(w2.TS.set,"ts-note"); await tick(40); ck(!shown(w2,"ts-banner"),"Sounds: banner disappears after Export Set");
  console.log("test-studios-installed: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
})();
