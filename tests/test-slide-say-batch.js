// Batch H - Slide & Say: the missing-word list in the Recording Studio. Run: node tests/test-slide-say-batch.js
/* Batch H - Slide & Say */
{ const LIST=require("../tall-rec-words.js"); let pass=0,fail=0; function ck(c,m){ if(c){pass++;}else{fail++;console.log("FAIL:",m);} }
  const H=LIST.filter(x=>x.batch==="H"), fsx=require('fs'), j=JSON.parse(fsx.readFileSync('./docs/TALL_Recording-List_Level-1_Batch-H_Slide-and-Say_2026-12-02_v1.json','utf8')), ss=JSON.parse(fsx.readFileSync('./data/tall-slide-say-words.json','utf8')), map=fsx.readFileSync('./tall-word-audio.js','utf8');
  ck(H.length===42 && j.items.length===42 && j.counts.newInBatchH===42 && H[41].clip==="WRD_shack","Batch H has 42 words (41 + shack, Dec 21), in the studio list and in its own JSON");
  ck(H.every(x=>/^WRD_[a-z]+$/.test(x.clip) && x.clip==="WRD_"+x.word && x.group===""),"Batch H studio items are clip WRD_<word>, batch H, group empty");
  ck(H.filter(x=>x.clip!=="WRD_shack").every(x=>map.indexOf('"'+x.clip+'"')>-1 && fsx.existsSync('./audio/TALL-W/'+x.clip+'.webm') && fsx.existsSync('./audio/TALL-W-mp3/'+x.clip+'.mp3')),"every Batch H word except the new shack has its recorded clip (webm + mp3) and is in the audio map");
  const real=[]; ["A","B","C","D"].forEach(k=>ss.sets[k].real.forEach(w=>real.push(w)));
  const fg=JSON.parse(fsx.readFileSync("./docs/TALL_Recording-List_Level-1_Batch-F-G_2026-12-21_v2.json","utf8")), tst={}; fg.tests.forEach(t=>{ tst[t.clip]=1; });
  const miss=real.filter(w=>map.indexOf('"WRD_'+w+'"')<0||!fsx.existsSync('./audio/TALL-W/WRD_'+w+'.webm'));
  ck(miss.join()==="shack","every Slide & Say real word has its own WRD_ clip except the new shack (to record): "+miss.join());
  ck(!ss.sets.A.made.concat(ss.sets.B.made,ss.sets.C.made,ss.sets.D.made).some(w=>H.some(x=>x.word===w)),"made-up words are not in Batch H");
  ck(!real.some(w=>tst["TST_"+w]),"no Slide & Say word is a Pre-test/Final test word (test security, Dec 21)");
  ck(j.items.every((x,i)=>x.n===i+1 && x.clip==="WRD_"+x.word && x.batch==="H · Slide & Say" && /^Slide & Say [ABCD]$/.test(x.usedIn[0]) && x.usedIn.length===1),"JSON items: {n, clip, word, batch:'H · Slide & Say', usedIn:['Slide & Say <set>']}");
  ck(j.items.every(x=>{ const k=x.usedIn[0].slice(-1); return ss.sets[k].real.indexOf(x.word)>-1; }),"usedIn is the set letter the word really belongs to");
  console.log("test-slide-say-batch: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0); }
