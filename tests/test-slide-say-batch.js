// Batch H - Slide & Say: the missing-word list in the Recording Studio. Run: node tests/test-slide-say-batch.js
/* Batch H - Slide & Say */
{ const LIST=require("../tall-rec-words.js"); let pass=0,fail=0; function ck(c,m){ if(c){pass++;}else{fail++;console.log("FAIL:",m);} }
  const H=LIST.filter(x=>x.batch==="H"), fsx=require('fs'), j=JSON.parse(fsx.readFileSync('./docs/TALL_Recording-List_Level-1_Batch-H_Slide-and-Say_2026-12-02_v1.json','utf8')), ss=JSON.parse(fsx.readFileSync('./data/tall-slide-say-words.json','utf8')), map=fsx.readFileSync('./tall-word-audio.js','utf8');
  ck(H.length===43 && j.items.length===43 && j.counts.newInBatchH===43,"Batch H has 43 words, in the studio list and in its own JSON");
  ck(H.every(x=>/^WRD_[a-z]+$/.test(x.clip) && x.clip==="WRD_"+x.word && x.group===""),"Batch H items use the same format (clip WRD_<word>, batch, group)");
  ck(H.every(x=>map.indexOf('"'+x.clip+'"')<0 && !fsx.existsSync('./audio/TALL-W/'+x.clip+'.webm')),"every Batch H word has no recorded clip yet");
  const real=[]; ["A","B","C","D"].forEach(k=>ss.sets[k].real.forEach(w=>real.push(w)));
  const miss=real.filter(w=>map.indexOf('"WRD_'+w+'"')<0||!fsx.existsSync('./audio/TALL-W/WRD_'+w+'.webm'));
  ck(miss.length===H.length && miss.every(w=>H.some(x=>x.word===w)),"Batch H = exactly the Slide & Say real words with no clip");
  ck(!ss.sets.A.made.concat(ss.sets.B.made,ss.sets.C.made,ss.sets.D.made).some(w=>H.some(x=>x.word===w)),"made-up words are not in Batch H");
  ck(typeof j.items[0].clip==="string" && "word" in j.items[0] && "batch" in j.items[0] && "group" in j.items[0],"JSON item shape");
  console.log("test-slide-say-batch: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0); }
