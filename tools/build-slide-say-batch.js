// Makes "Batch H · Slide & Say": the Slide & Say words that have NO recorded WRD_ clip yet (and are not already on batches A-E).
// Reads data/tall-slide-say-words.json + tall-word-audio.js + audio/TALL-W/ + tall-rec-words.js. Writes the batch JSON in docs/.
// Item format = Miquela's Level 1 word list: {n, clip, word, batch:"H · Slide & Say", usedIn:["Slide & Say B"]}. Made-up words are NOT included (no audio, ever).
// Rule: record each word ONCE. A word that is already a Batch G test word (TST_<word>) is left out; Slide & Say plays that TST_ clip instead.
// Run once; the file is then FROZEN (tools/build-recording-words.js appends it to the studio list). ES5 style.
var fs=require('fs'), path=require('path'), root=path.join(__dirname,'..');
var OUT=path.join(root,'docs','TALL_Recording-List_Level-1_Batch-H_Slide-and-Say_2026-12-02_v1.json');
var data=JSON.parse(fs.readFileSync(path.join(root,'data','tall-slide-say-words.json'),'utf8'));
var map=fs.readFileSync(path.join(root,'tall-word-audio.js'),'utf8');
var rec=require('../tall-rec-words.js').filter(function(r){ return r.batch!=="H"; });
var fg=JSON.parse(fs.readFileSync(path.join(root,'docs','TALL_Recording-List_Level-1_Batch-F-G_2026-11-15_v1.json'),'utf8')), tst={};
fg.tests.forEach(function(t){ tst[t.clip]=1; });
var onList={}; rec.forEach(function(r){ onList[r.clip]=r.batch+(r.group?" "+r.group:""); });
var order=["A","B","C","D"], seen={}, items=[], have=0, queued=[], total=0, viaTest=[];
order.forEach(function(k){ data.sets[k].real.forEach(function(w){
  if(seen[w]){ return; } seen[w]=1; total++;
  var id="WRD_"+w, exists=map.indexOf('"'+id+'"')>-1 && fs.existsSync(path.join(root,'audio','TALL-W',id+'.webm'));
  if(exists){ have++; return; }
  if(tst["TST_"+w]){ viaTest.push(w); return; }
  if(onList[id]){ queued.push(w+" ("+onList[id]+")"); return; }
  items.push({n:items.length+1,clip:id,word:w,batch:"H · Slide & Say",usedIn:["Slide & Say "+k]});
}); });
var out={name:"Batch H - Slide & Say",created:"2026-12-02",source:"TALL_Claude-Code-Handoff_Slide-and-Say_2026-12-01.md",
  note:"Slide & Say real words with no WRD_ clip yet. Made-up words are not here (they have no audio). Recorded clips go through tools/clean-word-clips.js and tools/build-word-audio-map.js like every other batch.",
  counts:{realWordsInSlideSay:total,alreadyRecorded:have,alreadyOnBatchesAtoE:queued.length,alreadyOnBatchG:viaTest.length,newInBatchH:items.length},items:items};
fs.writeFileSync(OUT,JSON.stringify(out,null,1)+"\n");
console.log("Left out (already Batch G test words, play TST_ clip): "+viaTest.join(", "));
console.log("Slide & Say real words: "+total+" | already recorded: "+have+" | missing but already on batches A-E: "+queued.length+(queued.length?" ("+queued.join(", ")+")":"")+" | NEW in Batch H: "+items.length);
console.log(items.map(function(x){ return x.word; }).join(" "));
