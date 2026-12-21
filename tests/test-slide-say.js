// Slide & Say (screen "slideSay" in index.html): word sets, tile rules, slider gap, prompts, clips, buttons, ?set=, links.
// jsdom with a real site URL. ES5-style checks on the new code. NO text-to-speech. Run: node tests/test-slide-say.js
var fs=require('fs'), cp=require('child_process'); var JSDOM=require('jsdom').JSDOM;
var pass=0, fail=0; function ck(c,m){ if(c){ pass++; } else { fail++; console.log("FAIL:",m); } }
var raw=fs.readFileSync('./index.html','utf8');
var EXPECT={
 A:{real:"log leg beg bag big bug hug hum him lid box nut yes dad fix pet zip hot tub mud fin wax kit fog",made:"dib lom fep zut"},
 B:{real:"shop chop chip whip wish dish dash cash catch thin much back ring when path kick rich shut fetch thick check sang chat long",made:"shom thib chen wock"},
 C:{real:"spot spin skin slid slim slam clam clap plan glad dress truck drop flat crib flop grip crop snip trap brush frizz plug swam hand jump desk list",made:"blim frap glon dask"},
 D:{real:"scrap strap strip string strong strung struck stuck stack snack split sprint blend stamp crust shrimp thrill clamp twist scrub trust splat stomp lamp stump slept kept gulp belt milk fifth",made:"splom glunt strab plesk"}
};
var COUNTS={A:[24,4],B:[24,4],C:[28,4],D:[31,4]};

/* ---- static checks on the NEW code ---- */
var a=raw.indexOf("Slide & Say (screen id"), b=raw.indexOf("/* ---------- Boot ---------- */");
ck(a>0 && b>a,"new code block found");
var code=raw.slice(a,b).replace(/"(?:[^"\\\n]|\\.)*"/g,'""').replace(/'(?:[^'\\\n]|\\.)*'/g,"''");
ck(code.indexOf("=>")<0,"no arrow functions in the new code");
ck(!/(^|[^A-Za-z0-9_$])const\s/.test(code),"no const in the new code");
ck(!/(^|[^A-Za-z0-9_$])let\s/.test(code),"no let in the new code");
ck(code.indexOf("`")<0,"no backticks in the new code");
ck(code.indexOf("class ")<0 || !/\bclass\s+[A-Za-z]/.test(code),"no classes in the new code");
ck(!/speechSynthesis|SpeechSynthesisUtterance/.test(raw),"no text-to-speech anywhere in index.html");
ck(/<\/script>\s*<\/body>\s*<\/html>\s*$/.test(raw),"index.html still ends with </script></body></html>");
var rawNew=raw.slice(raw.indexOf('id="slideSay"')-40, raw.indexOf('id="tnCheck"'));
ck(rawNew.indexOf("=>")<0 && rawNew.indexOf("`")<0,"new screen HTML has no arrows or backticks");
/* no existing screen was moved or renamed */
var oldHtml=cp.execSync("git show 58abad0:index.html",{maxBuffer:100*1024*1024}).toString();
function ids(h){ var out=[], re=/<section class="screen[^"]*"[^>]*\bid="([^"]+)"/g, m; while((m=re.exec(h))){ out.push(m[1]); } return out; }
var oldIds=ids(oldHtml), newIds=ids(raw), missing=oldIds.filter(function(x){ return newIds.indexOf(x)<0; });
ck(missing.length===0 && newIds.indexOf("slideSay")>-1 && newIds.length===oldIds.length+1,"every old screen id still exists; only slideSay was added ("+missing.join(",")+")");

/* ---- boot helper ---- */
function boot(url){
  var html=raw
    .replace('<script src="clips.js" defer></script>','<script>'+fs.readFileSync('./clips.js','utf8')+'</script>')
    .replace('<script src="tall-audio.js" defer></script>','<script>'+fs.readFileSync('./tall-audio.js','utf8')+'</script>')
    .replace('<script src="tall-word-audio.js" defer></script>','<script>'+fs.readFileSync('./tall-word-audio.js','utf8')+'</script>')
    .replace('<script src="tall-words-core.js" defer></script>','<script>'+fs.readFileSync('./tall-words-core.js','utf8')+'</script>');
  var played=[];
  var dom=new JSDOM(html,{url:url||"https://miqdaniels.github.io/READING-DANIELS/",runScripts:"dangerously",pretendToBeVisual:true,
    beforeParse:function(w){
      w.HTMLElement.prototype.scrollIntoView=function(){}; w.scrollTo=function(){};
      w.Audio=function(src){ this.src=src; this.pause=function(){}; this.play=function(){ played.push(src); return { catch:function(){} }; }; };
    }});
  return { w:dom.window, d:dom.window.document, played:played };
}
function click(S,id){ S.d.getElementById(id).click(); }
function slide(S,v){ var s=S.d.getElementById("ss-slider"); s.value=String(v); s.dispatchEvent(new S.w.Event("input",{bubbles:true})); }
function gap(S){ return parseInt(S.d.getElementById("ss-tiles").getAttribute("data-gap"),10); }
function tileTexts(S){ var t=S.d.querySelectorAll("#ss-tiles .ss-tile"), o=[], i; for(i=0;i<t.length;i++){ o.push(t[i].textContent); } return o; }
function runs(S){ var r=S.d.querySelectorAll("#ss-tiles .ss-run"), o=[], i; for(i=0;i<r.length;i++){ o.push(r[i].getAttribute("data-blend")); } return o; }
function prompt(S){ return S.d.getElementById("ss-prompt").textContent; }
function note(S){ return S.d.getElementById("ss-note").textContent; }
function openWord(S,set,word){ S.w.go("slideSay"); S.w.ssPick(set); var i; for(i=0;i<S.w.SS.list.length;i++){ if(S.w.SS.list[i].w===word){ S.w.SS.idx=i; S.w.ssRenderWord(); return true; } } return false; }
function isActive(S,id){ return /active/.test(S.d.getElementById(id).className); }

/* ---- word sets: open each set, count, walk every word ---- */
var S=boot();
S.w.SS_SHOW_MS=1;
var set;
for(set in EXPECT){
  S.w.go("slideSay");
  ck(isActive(S,"slideSay"),"slideSay opens");
  ck(S.d.querySelectorAll("#ss-sets button").length===4,"picker shows four set buttons");
  click(S,"ss-sets"); /* no-op container click must not throw */
  S.d.querySelector('#ss-sets button[data-set="'+set+'"]').click();
  var exp=EXPECT[set].real.split(" ").concat(EXPECT[set].made.split(" "));
  ck(S.w.SS.list.length===COUNTS[set][0]+COUNTS[set][1],"set "+set+" has "+(COUNTS[set][0]+COUNTS[set][1])+" words (got "+S.w.SS.list.length+")");
  var seen=[], n=0, order=true;
  while(true){
    var cur=S.w.SS.list[S.w.SS.idx]; seen.push(cur.w);
    ck(tileTexts(S).join("")===cur.w,"set "+set+" tiles rejoin to "+cur.w);
    if(S.w.SS.idx+1>=S.w.SS.list.length){ break; }
    click(S,"ss-next"); n++; if(n>200){ break; }
  }
  ck(seen.join(" ")===exp.join(" "),"set "+set+" word order matches the list (real words first, made-up last)");
  var fl=S.w.SS.list.map(function(x){ return x.made; }), nr=COUNTS[set][0], okf=true, q;
  for(q=0;q<fl.length;q++){ if(fl[q]!==(q>=nr)){ okf=false; } }
  ck(okf,"set "+set+": the 4 made-up words are the last 4");
  click(S,"ss-next"); /* last word -> back to the set picker */
  ck(S.d.getElementById("ss-pick").style.display==="block" && /finished/.test(S.d.getElementById("ss-done-note").textContent),"set "+set+": Next on the last word returns to the picker");
}
/* data file mirrors the sets */
var jf=JSON.parse(fs.readFileSync('./data/tall-slide-say-words.json','utf8'));
for(set in EXPECT){ ck(jf.sets[set].real.join(" ")===EXPECT[set].real && jf.sets[set].made.join(" ")===EXPECT[set].made,"data/tall-slide-say-words.json matches set "+set); ck(S.w.SS_SETS[set].real===EXPECT[set].real && S.w.SS_SETS[set].made===EXPECT[set].made,"index.html set "+set+" matches the handoff list"); }

/* ---- slider: 0, 50, 100 ---- */
openWord(S,"A","log");
ck(gap(S)===48 && S.d.getElementById("ss-slider").value==="0","slider starts at 0 with the tiles far apart");
ck(prompt(S)==="Say the sounds. Don't stop.","prompt at 0: Say the sounds. Don't stop.");
var g0=gap(S); slide(S,50); var g50=gap(S);
ck(g50<g0 && g50>0,"at 50 the gap shrank ("+g0+" -> "+g50+")");
ck(prompt(S)==="Say the sounds. Don't stop.","prompt at 50 is still Say the sounds. Don't stop.");
ck(S.played.length===0,"no clip plays before 100");
slide(S,100);
ck(gap(S)===0,"at 100 the gap is 0");
ck(prompt(S)==="Now say it fast.","prompt at 100: Now say it fast.");
ck(/solid/.test(S.d.getElementById("ss-tiles").className),"at 100 the tiles are one solid word");
slide(S,30); var g30=gap(S); slide(S,10); ck(gap(S)>g30,"dragging back opens the gaps again (smooth, both directions)");
ck(S.d.querySelector('#slideSay input[type=range]').getAttribute("min")==="0" && S.d.querySelector('#slideSay input[type=range]').getAttribute("max")==="100","range input 0-100");

/* ---- locked tiles ---- */
function tilesOf(set,word){ openWord(S,set,word); return tileTexts(S).join("·"); }
ck(tilesOf("B","catch")==="c·a·tch","catch -> c·a·tch");
ck(tilesOf("D","shrimp")==="sh·r·i·m·p","shrimp -> sh·r·i·m·p");
ck(tilesOf("C","dress")==="d·r·e·ss","dress -> d·r·e·ss");
ck(tilesOf("A","box")==="b·o·x","box -> b·o·x");
ck(tilesOf("B","check")==="ch·e·ck","check -> ch·e·ck");
ck(tilesOf("B","ring")==="r·i·ng","ring -> r·i·ng");
ck(tilesOf("B","whip")==="wh·i·p","whip -> wh·i·p");
ck(tilesOf("D","thrill")==="th·r·i·ll","thrill -> th·r·i·ll");
ck(tilesOf("C","frizz")==="f·r·i·zz","frizz -> f·r·i·zz");
ck(tilesOf("D","fifth")==="f·i·f·th","fifth -> f·i·f·th (not ff)");
ck(tilesOf("D","string")==="s·t·r·i·ng","string -> s·t·r·i·ng");
ck(tilesOf("D","strong")==="s·t·r·o·ng" && tilesOf("D","struck")==="s·t·r·u·ck","strong and struck lock ng / ck only");
/* every locked tile is ONE tile and never separates */
var locks=["tch","sh","ch","th","wh","ck","ng","qu","ss","ll","ff","zz"], lockSeen={};
for(set in EXPECT){ EXPECT[set].real.split(" ").concat(EXPECT[set].made.split(" ")).forEach(function(wd){
  var t=S.w.ssTiles(wd), j; for(j=0;j<t.length;j++){ if(locks.indexOf(t[j].t)>-1){ lockSeen[t[j].t]=1; } }
  ck(t.map(function(x){ return x.t; }).join("")===wd,wd+": tiles rejoin");
  ["sh","ch","th","wh","ck","ng","ss","ll","zz"].forEach(function(L){ if(wd.indexOf(L)>-1 && !(wd==="fifth")){ var hit=t.some(function(x){ return x.t===L || x.t==="tch" && L==="ch"; }); ck(hit,wd+": "+L+" stays in one tile"); } });
}); }
ck(Object.keys(lockSeen).sort().join()==="ch,ck,ll,ng,sh,ss,tch,th,wh,zz","every locked tile used in the sets was checked ("+Object.keys(lockSeen).sort().join()+")");
ck(S.w.ssTiles("quit").map(function(x){ return x.t; }).join("·")==="qu·i·t" && S.w.ssTiles("off").map(function(x){ return x.t; }).join("·")==="o·ff","qu and ff lock when they appear");
/* vowels get their own color class, consonants stay neutral */
openWord(S,"C","slid");
var tl=S.d.querySelectorAll("#ss-tiles .ss-tile"); ck(tl[2].className.indexOf("ss-v")>-1 && tl[0].className.indexOf("ss-v")<0,"vowel tile has the vowel (green) class, consonants do not");
ck(/#298646/i.test(raw.slice(a-1500,a+30000)) || /#298646/i.test(raw),"Foundations green #298646 is used");

/* ---- blend underline ---- */
openWord(S,"C","slid"); ck(runs(S).join("|")==="s,l","slid: underline under s,l");
openWord(S,"D","stamp"); ck(runs(S).join("|")==="s,t|m,p","stamp: underline under s,t and m,p (m,p present)");
openWord(S,"D","string"); ck(runs(S).join("|")==="s,t,r","string: one shared underline under s,t,r");
openWord(S,"D","shrimp"); ck(runs(S).join("|")==="sh,r|m,p","shrimp: sh+r underlined together");
openWord(S,"C","dress"); ck(runs(S).join("|")==="d,r","dress: d,r underlined, ss locked tile is not in a blend");
openWord(S,"A","log"); ck(runs(S).length===0,"log: no blend underline");
openWord(S,"B","catch"); ck(runs(S).length===0,"catch: no blend underline");
openWord(S,"B","dish"); ck(runs(S).length===0,"dish: no blend underline");
openWord(S,"C","slid"); ck(S.d.querySelectorAll("#ss-tiles .ss-run .ss-tile").length===2 && S.d.querySelectorAll("#ss-tiles > .ss-tile").length===2,"blends stay SEPARATE tiles inside one underline wrapper");
ck(/border-bottom:6px solid var\(--ss-blend\)/.test(raw),"the underline is a colored shared border");

/* ---- clips: missing, present, made-up ---- */
S.played.length=0;
openWord(S,"A","beg"); slide(S,100);
ck(S.played.length===1 && /audio\/TALL-W\/WRD_beg\.webm$/.test(S.played[0]) && note(S)==="","beg (Batch H) now plays its WRD_ clip");
openWord(S,"B","thick"); S.played.length=0; slide(S,100);
ck(note(S)==="Not recorded yet. Read it yourself." && S.played.length===0,"missing word clip: 'Not recorded yet. Read it yourself.' and no audio");
openWord(S,"A","log"); S.played.length=0; slide(S,100);
ck(S.played.length===1 && /audio\/TALL-W\/WRD_log\.webm$/.test(S.played[0]) && note(S)==="","word with a clip plays WRD_log at 100: "+S.played.join());
openWord(S,"A","dib"); S.played.length=0;
ck(note(S)==="Made-up word. Sound it out.","made-up word is labeled from the start");
slide(S,100); ck(S.played.length===0 && /Made-up word/.test(note(S)),"made-up word never plays audio");
/* nothing is heard until 100 */
openWord(S,"A","log"); S.played.length=0; slide(S,99); ck(S.played.length===0,"99 plays nothing"); slide(S,100); ck(S.played.length===1,"100 plays the word once");
slide(S,100); ck(S.played.length===1,"staying at 100 does not replay");

/* ---- thick / slim: Batch G test words, played from TST_ clips when they exist (record each word once) ---- */
openWord(S,"B","thick"); S.played.length=0; slide(S,100);
ck(note(S)==="Not recorded yet. Read it yourself." && S.played.length===0,"thick with no TST_thick clip yet: Not recorded yet");
S.w.TALL_TEST_AUDIO={TST_thick:"audio/tests/TST_thick.webm",TST_slim:"audio/tests/TST_slim.webm"};
openWord(S,"B","thick"); S.played.length=0; slide(S,100);
ck(S.played.length===1 && /TST_thick\.webm$/.test(S.played[0]) && note(S)==="","thick plays TST_thick once it is recorded");
openWord(S,"C","slim"); S.played.length=0; slide(S,100);
ck(S.played.length===1 && /TST_slim\.webm$/.test(S.played[0]),"slim plays TST_slim once it is recorded");
openWord(S,"C","slid"); S.played.length=0; slide(S,100); ck(S.played.length===1 && /WRD_slid\.webm$/.test(S.played[0]) && note(S)==="","other words are not affected by the alias (slid plays its own WRD_ clip)");
S.w.TALL_TEST_AUDIO=undefined;

/* ---- tile taps (sound-card clips) ---- */
openWord(S,"A","log"); S.played.length=0;
S.d.querySelectorAll("#ss-tiles .ss-tile")[0].click();
ck(S.played.length===1 && /audio\/TALL\/SND_20_S\.webm$/.test(S.played[0]),"tapping the l tile plays its sound card (SND_20_S): "+S.played.join());
S.played.length=0; S.d.querySelectorAll("#ss-tiles .ss-tile")[1].click(); ck(/SND_28_S/.test(S.played[0]||""),"o tile plays short o (SND_28_S)");
openWord(S,"A","box"); S.played.length=0; S.d.querySelectorAll("#ss-tiles .ss-tile")[2].click();
ck(S.played.length===0,"tile with no sound clip (x) does nothing, no fake audio");
openWord(S,"B","catch"); S.played.length=0; S.d.querySelectorAll("#ss-tiles .ss-tile")[2].click();
ck(S.played.length===1 && /SND_15_S/.test(S.played[0]),"tch tile plays /ch/ (SND_15_S)");
/* every tile in every real word: a sound clip or an honest nothing, never a wrong-length map */
var noSnd={}, total=0;
for(set in EXPECT){ EXPECT[set].real.split(" ").concat(EXPECT[set].made.split(" ")).forEach(function(wd){
  var t=S.w.ssTiles(wd), j, id; for(j=0;j<t.length;j++){ total++; id=S.w.ssSoundId(wd,t,j); if(!id){ noSnd[t[j].t]=(noSnd[t[j].t]||0)+1; } else { ck(!!S.w.TALL_AUDIO[id+"_S"],wd+" tile "+t[j].t+" -> "+id+"_S exists"); } }
}); }
ck(Object.keys(noSnd).sort().join()==="x","only x has no single sound clip (got "+Object.keys(noSnd).join()+")");

/* ---- buttons ---- */
openWord(S,"A","bag"); slide(S,70); click(S,"ss-again");
ck(S.d.getElementById("ss-slider").value==="0" && gap(S)===48 && prompt(S)==="Say the sounds. Don't stop.","Again puts the slider back to 0");
var before=S.w.SS.idx; click(S,"ss-next"); ck(S.w.SS.idx===before+1 && gap(S)===48,"Next word moves on with the tiles spread out");
S.played.length=0; openWord(S,"A","log"); click(S,"ss-show");
ck(S.w.SS.showing===true,"Show me starts the animation");
slide(S,20); ck(S.w.SS.showing===false,"touching the slider stops Show me");
click(S,"ss-show");
var start=Date.now();
(function wait(){
  if(S.w.SS.val>=100 || Date.now()-start>8000){ finish(); } else { setTimeout(wait,20); }
})();
function finish(){
  ck(S.w.SS.val===100 && gap(S)===0 && prompt(S)==="Now say it fast.","Show me slid the whole way by itself to 100");
  ck(S.played.length===1 && /WRD_log/.test(S.played[0]),"Show me ends by playing the word clip");
  /* Fast mode + Check */
  openWord(S,"A","log"); S.played.length=0; click(S,"ss-fast");
  ck(S.w.SS.fast===true && gap(S)===0 && /solid/.test(S.d.getElementById("ss-tiles").className),"Fast mode: the word appears already solid");
  ck(S.d.getElementById("ss-slidewrap").style.display==="none" && S.d.getElementById("ss-check").style.display!=="none","Fast mode: slider hidden, Check shown");
  ck(S.played.length===0,"Fast mode plays nothing until Check");
  click(S,"ss-check"); ck(S.played.length===1 && /WRD_log/.test(S.played[0]),"Check plays the clip");
  click(S,"ss-next"); S.played.length=0; openWord(S,"B","thick"); click(S,"ss-check");
  ck(note(S)==="Not recorded yet. Read it yourself." && S.played.length===0,"Check with a missing clip says so");
  openWord(S,"A","dib"); click(S,"ss-check"); ck(/Made-up word/.test(note(S)),"Check on a made-up word: label, no audio");
  ck(!/score|timer|countdown/i.test(S.d.getElementById("slideSay").textContent),"no score, no timer on the screen");
  click(S,"ss-fast"); ck(S.w.SS.fast===false && gap(S)===48,"Fast mode off returns to the slider");

  /* ---- ?set= ---- */
  var T=boot("https://miqdaniels.github.io/READING-DANIELS/?set=C");
  ck(isActive(T,"slideSay") && T.w.SS.set==="C" && T.d.getElementById("ss-play").style.display==="block" && T.w.SS.list.length===32,"?set=C opens Slide & Say on set C");
  var T2=boot("https://miqdaniels.github.io/READING-DANIELS/?set=d");
  ck(isActive(T2,"slideSay") && T2.w.SS.set==="D","?set=d (lowercase) opens set D");
  var T3=boot("https://miqdaniels.github.io/READING-DANIELS/?set=Z");
  ck(!isActive(T3,"slideSay") && isActive(T3,"s-pick"),"?set=Z is ignored (normal start)");
  var T4=boot("https://miqdaniels.github.io/READING-DANIELS/?teacher&set=B");
  ck(isActive(T4,"slideSay") && T4.w.SS.set==="B","?teacher&set=B also works");
  T4.w.ssBack(); ck(isActive(T4,"s-home"),"teacher Back goes to the Teacher Dashboard");
  var T5=boot("https://miqdaniels.github.io/READING-DANIELS/"); ck(isActive(T5,"s-pick"),"no ?set= starts as before");

  /* ---- links ---- */
  var sm=S.d.getElementById("sm-slidesay-btn");
  ck(!!sm && /go\('slideSay'\)/.test(sm.getAttribute("onclick")) && /Slide & Say/.test(sm.textContent),"student menu has a Slide & Say button");
  var tile=S.d.getElementById("tile-slide-say");
  ck(!!tile && /go\('slideSay'\)/.test(tile.getAttribute("onclick")) && tile.previousElementSibling && tile.previousElementSibling.id==="tile-tall-words","teacher dashboard tile sits right after Word Builder");
  S.w.TN_N=0; S.w.tnOpenCheck(4);
  ck(isActive(S,"tnCheck") && !!S.d.getElementById("tn-slide-say"),"Check 4 Teach-Next page has a Slide & Say button");
  S.d.getElementById("tn-slide-say").click(); ck(isActive(S,"slideSay"),"that button opens Slide & Say");
  S.w.ssBack(); ck(isActive(S,"tnCheck"),"Back returns to the Check 4 Teach-Next page");
  S.w.tnOpenCheck(5); ck(!S.d.getElementById("tn-slide-say"),"Check 5 page has no Slide & Say button");
  S.w.go("s-home"); ck(!isActive(S,"slideSay"),"leaving the screen works");
  console.log("\nslide-say: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
}
