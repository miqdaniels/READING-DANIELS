/* Teacher Dashboard recording badges (Mick, Dec 21, 2026): every recording tile says how many clips are still
   NOT installed in the app ("N to record", soft glow) or "All recorded". Installed = in the repo, never a take on this computer. */
const fs=require('fs');
const {JSDOM}=require('jsdom');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;} else {fail++; console.log("FAIL:",m);} }
const rd=f=>fs.readFileSync('./'+f,'utf8');
const pre=['recordings-list.js','tall-rec-words.js','tall-list.js','tall-g1-audio.js','video-list.js','tall-audio.js','tall-word-audio.js','tall-words-core.js'];
function build(opts){
  opts=opts||{};
  let html=rd('index.html').replace('<script src="clips.js" defer></script>','<script>'+rd('clips.js')+'</script>');
  ['tall-audio.js','tall-word-audio.js','tall-words-core.js'].forEach(f=>{ html=html.replace('<script src="'+f+'" defer></script>',''); });
  const inject=pre.map(f=>'<script>'+rd(f)+'</script>').join('');
  html=html.replace('</head>',inject+'</head>');
  const errors=[];
  const w=new JSDOM(html,{url:"https://miqdaniels.github.io/READING-DANIELS/?teacher",runScripts:"dangerously",pretendToBeVisual:true,
    beforeParse(w){ w.HTMLElement.prototype.scrollIntoView=function(){}; w.scrollTo=function(){}; w.addEventListener("error",function(e){ errors.push(e.message); });
      w.__fetched=[];
      w.fetch=function(u){ w.__fetched.push(u);
        if(opts.offline){ return Promise.reject(new Error("offline")); }
        let body;
        if(u==="voice/recordings.json"){ body=opts.voice || rd('voice/recordings.json'); }
        else if(u==="audio/audio-manifest.json"){ body=opts.manifest || rd('audio/audio-manifest.json'); }
        else { return Promise.resolve({ok:false,json:()=>Promise.reject(new Error("404"))}); }
        return Promise.resolve({ok:true,json:()=>Promise.resolve(JSON.parse(body))}); };
    }}).window;
  return {w,errors};
}
const tick=(ms)=>new Promise(r=>setTimeout(r,ms||30));
function badge(w,id){ const t=w.document.getElementById(id); const b=t&&t.querySelector(".rec-badge"); return b?{text:b.textContent,cls:b.className}:null; }
(async function(){
  /* static: ES5, file ending */
  const src=rd('index.html');
  const blk=src.slice(src.indexOf('/* ===== Recording badges on the Teacher Dashboard'), src.indexOf('function isTeacherMode(){'));
  ok(blk.length>500 && !/=>/.test(blk) && !/\b(const|let)\s/.test(blk),"badge code is ES5 (no arrows, no const/let)");
  ok(/<\/script>\s*<\/body>\s*<\/html>\s*$/.test(src),"index.html still ends with </script></body></html>");
  ok(/@keyframes recBadgeGlow\{0%,100%\{box-shadow:0 0 0 0 var\(--accent\)\}50%\{box-shadow:0 0 10px 2px var\(--accent\)\}\}/.test(src),"soft glow uses the theme color (var(--accent)), no red");
  ok(/@media \(prefers-reduced-motion:reduce\)\{\.rec-badge\.todo\{animation:none\}\}/.test(src),"reduced motion: no glow");
  ok(!/\.rec-badge[^{]*\{[^}]*(#c0392b|red|#e11|#d00)/i.test(src),"badge never red");

  /* real repo data */
  let {w,errors}=build(); await tick(60);
  w.go("s-home"); await tick(80);
  const LIST=w.TALL_REC_WORDS, A=w.TALL_WORD_AUDIO; const wMissing=LIST.filter(x=>!(A[x.clip])).length;
  const b=badge(w,"tile-word-studio");
  ok(b && b.text===wMissing+" to record" && /todo/.test(b.cls),"Level 1 Words: '"+wMissing+" to record' (Batches F + G + shack), glowing ("+(b&&b.text)+")");
  ok(wMissing===252,"that is exactly F (143) + G (108) + shack (1) = 252");
  ["tile-rec-words","tile-c2-prompts","tile-c3-prompts","tile-dir-audio","tile-phrase-studio","tile-tall-studio"].forEach(id=>{
    const x=badge(w,id); ok(x && x.text==="\u2713 All recorded" && /done/.test(x.cls) && !/todo/.test(x.cls),id+": All recorded, no glow ("+(x&&x.text)+")"); });
  const v=badge(w,"tile-video-studio"); ok(v && v.text===w.VIDEO_LIST.length+" to record","Mouth Video Studio: every clip still to record ("+(v&&v.text)+")");
  ["tile-tall-words","tile-slide-say","tile-tall-organizers"].forEach(id=>ok(!badge(w,id),id+": activity tile, no badge"));
  ok(w.document.querySelectorAll("#s-home .rec-badge").length===8,"8 badges in the Recordings box");
  w.go("s-home"); await tick(60); ok(w.document.querySelectorAll("#s-home .rec-badge").length===8,"re-opening the dashboard does not duplicate badges");
  ok(errors.length===0,"no page errors ("+errors.join("; ")+")");

  /* a take on THIS computer does not count: only installed clips do */
  ({w}=build()); await tick(60);
  w.BAKED_CLIPS=Object.assign({},w.BAKED_CLIPS); delete w.BAKED_CLIPS["dir_check7"];
  const voice=JSON.parse(rd('voice/recordings.json')); delete voice.clips["dir_check7"]; delete voice.clips["c3_sample_3a"];
  ({w}=build({voice:JSON.stringify(voice)})); await tick(60);
  delete w.BAKED_CLIPS["dir_check7"]; delete w.BAKED_CLIPS["c3_sample_3a"];
  w.go("s-home"); await tick(80);
  const d=badge(w,"tile-dir-audio"), c3=badge(w,"tile-c3-prompts");
  ok(d && d.text==="1 to record" && /todo/.test(d.cls),"a directions clip missing from the repo -> Directions Audio '1 to record' ("+(d&&d.text)+")");
  ok(c3 && c3.text==="1 to record","a missing Check 3 sample -> Check 3 Prompts '1 to record' ("+(c3&&c3.text)+")");

  /* phrase manifest missing one item */
  const man=JSON.parse(rd('audio/audio-manifest.json')); man.items=man.items.filter(x=>x.id!=="L2_S03_P04");
  ({w}=build({manifest:JSON.stringify(man)})); await tick(60); w.go("s-home"); await tick(80);
  const ph=badge(w,"tile-phrase-studio"); ok(ph && ph.text==="1 to record","phrase not in audio-manifest.json -> Phrase studio '1 to record' ("+(ph&&ph.text)+")");

  /* offline: no guessing */
  ({w}=build({offline:true})); await tick(60); w.go("s-home"); await tick(80);
  ok(!badge(w,"tile-phrase-studio"),"offline: Phrase studio shows no badge instead of a guess");

  /* students never see badges */
  const st=new JSDOM(rd('index.html').replace('<script src="clips.js" defer></script>',''),{url:"https://miqdaniels.github.io/READING-DANIELS/",runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){ w.HTMLElement.prototype.scrollIntoView=function(){}; w.scrollTo=function(){}; w.fetch=function(){ return Promise.reject(new Error("x")); }; }}).window;
  await tick(60); st.go("s-home"); await tick(60);
  ok(st.document.querySelectorAll(".rec-badge").length===0,"no ?teacher -> no badges painted");

  console.log("record badges: "+pass+" passed, "+fail+" failed");
  process.exit(fail?1:0);
})();
