// Builds tall-rec-words.js (the Level 1 word recording list for the Recording Studio) and prints the plain-words "added / removed" report.
// Batch A comes from data/tall-word-lists.json (Miquela's real list); batches B-E are copied from Miquela's Recording List PDF (2026-11-15 v1) and are NOT changed.
// Rules: one clip per spelling, lowercase, first time seen wins, clip ID = WRD_ + word, spaces become hyphens, WRD_I for "I". ES5 style.
var fs=require('fs'), path=require('path'), TW=require('../tall-words-core.js');
var root=path.join(__dirname,'..');
var raw=JSON.parse(fs.readFileSync(path.join(root,'data','tall-word-lists.json'),'utf8'));
var NOTES={read:'say "reed" (I read every day)',tear:'say "teer" (a tear on your face)',close:'say "kloze" (close the door)',bow:'rhymes with "cow" (take a bow)',record:'say "re-CORD" (record your voice)',contrast:'say "con-TRAST" (contrast the two)',does:'say "duz"',the:'say "thuh"',a:'say "uh" (a dog)',i:'the word I (me)'};
var BCDE={
 B:"heart sweat summer Arizona body doctors early|junior high|Mexico Japan uniform sweep teacher pictures screens rules dangerous neighbors babysit boyfriend girlfriend dating grades different homework teachers morning afternoon shorter practice scientists India stronger study choices trouble something themselves serious direction behind finish learning",
 C:"sound letter word sentence|capital letter|period question passage title|main idea|opinion frame circle listen record|cold read|fluency",
 D:"test last next act graph type quote base role tone prove seem gain verb listed tested sorted showed meaning result event subject contrast compare explain select answer",
 E:["the main idea","a fact about water","List the facts.","What is the topic?","one more detail","I can explain why.","the reason is","Check your work.","Sort the words.","the first step","Use the chart.","That is the same.","That is not the same.","Compare the two.","Show your work.","What is the problem?","the result was","Make a claim.","Prove it with the text.","What does it mean?"]
};
function clipId(w){ return w==="I" ? "WRD_I" : "WRD_"+String(w).toLowerCase().trim().replace(/\s+/g,"-").replace(/[^a-z-]/g,""); }
function splitB(s){ var out=[], parts=s.split("|"), i, j, w; for(i=0;i<parts.length;i++){ if(i%2===1){ out.push(parts[i]); } else { w=parts[i].trim().split(/\s+/); for(j=0;j<w.length;j++){ if(w[j]){ out.push(w[j]); } } } } return out; }
var L=TW.normalizeLists(raw), items=[], seen={}, dup=[];
function add(batch, group, word, note){ var id=clipId(word); if(seen[id]){ if(seen[id].charAt(0)!==batch){ dup.push(word+" ("+batch+" "+group+" already in "+seen[id]+")"); } return; } seen[id]=batch+" "+group; var n=note||NOTES[String(word).toLowerCase()]||""; var it={clip:id,word:word,batch:batch,group:group}; if(n){ it.note=n; } items.push(it); }
var gi, pi, k, arr, i, ps, grp;
for(gi=0;gi<L.groups.length;gi++){
  grp="G"+(gi+1); ps=L.groups[gi].patterns;
  for(pi=0;pi<ps.length;pi++){ for(k=0;k<2;k++){ arr=k===0?ps[pi].build:ps[pi].read; for(i=0;i<arr.length;i++){ add("A",grp,arr[i].w); } } }
}
grp="G"+(L.groups.length+1);
for(i=0;i<L.heart.length;i++){ for(k=0;k<L.heart[i].words.length;k++){ add("A",grp,L.heart[i].words[k].w); } }
var nA=items.length;
splitB(BCDE.B).forEach(function(w){ add("B","",w); });
splitB(BCDE.C).forEach(function(w){ add("C","",w); });
splitB(BCDE.D).forEach(function(w){ add("D","",w); });
BCDE.E.forEach(function(t,ix){ var id="PHR_A"+(ix<9?"0":"")+(ix+1); items.push({clip:id,word:t,batch:"E",group:""}); });
/* Batch H (Slide & Say): the frozen list made by tools/build-slide-say-batch.js; only words not already above */
(function(){ var hp=path.join(root,'docs','TALL_Recording-List_Level-1_Batch-H_Slide-and-Say_2026-12-02_v1.json'), have={}, H, i;
  if(!fs.existsSync(hp)){ return; } items.forEach(function(x){ have[x.clip]=1; }); H=JSON.parse(fs.readFileSync(hp,'utf8')).items;
  for(i=0;i<H.length;i++){ if(!have[H[i].clip]){ items.push({clip:H[i].clip,word:H[i].word,batch:"H",group:""}); } } })();
/* Batches F (decodable sentences, by Word Builder group) and G (Pre-test / Final audio): Miquela's frozen list docs/TALL_Recording-List_Level-1_Batch-F-G_2026-12-21_v2.json, copied unchanged. */
(function(){ var fp=path.join(root,'docs','TALL_Recording-List_Level-1_Batch-F-G_2026-12-21_v2.json'), F, i, m, g, GMAP;
  if(!fs.existsSync(fp)){ return; } F=JSON.parse(fs.readFileSync(fp,'utf8'));
  for(i=0;i<F.sentences.length;i++){ m=/(G\d+)\s*$/.exec(F.sentences[i].batch); items.push({clip:F.sentences[i].clip,word:F.sentences[i].text,batch:"F",group:m?m[1]:"",note:F.sentences[i].pattern?("pattern: "+F.sentences[i].pattern):""}); }
  GMAP={"G \u00b7 Test directions":"Directions","G \u00b7 Test words (new)":"Words","G \u00b7 Test meanings (Part D)":"Meanings","G \u00b7 Test questions (Part E)":"Questions"};
  for(i=0;i<F.tests.length;i++){ g=GMAP[F.tests[i].batch]||"Other"; items.push({clip:F.tests[i].clip,word:F.tests[i].text,batch:"G",group:g,note:F.tests[i].note||""}); }
  for(i=0;i<items.length;i++){ if(items[i].note===""){ delete items[i].note; } }
})();
fs.writeFileSync(path.join(root,'tall-rec-words.js'),"/* TALL Level 1 recording list (c) 2026 Miquela Daniels, AI Academy LLC. GENERATED by tools/build-recording-words.js. Batch A = data/tall-word-lists.json; B-E = Recording List PDF 2026-11-15 v1; H = Slide & Say (docs/TALL_Recording-List_Level-1_Batch-H_*.json); F = decodable sentences, G = Pre-test/Final audio (docs/TALL_Recording-List_Level-1_Batch-F-G_*.json). clip = WRD_<word> (spaces -> hyphens, WRD_I for I) or PHR_Axx. */\nvar TALL_REC_WORDS = "+JSON.stringify(items,null,0).replace(/\},\{/g,"},\n{")+";\nif(typeof window!==\"undefined\"){ window.TALL_REC_WORDS = TALL_REC_WORDS; }\nif(typeof module!==\"undefined\"){ module.exports = TALL_REC_WORDS; }\n");
/* report vs the PDF's batch A */
var pdf=fs.readFileSync(path.join(root,'data','tall-recording-pdf-A.txt'),'utf8').split(/\s+/).filter(Boolean), pset={}, mine={};
pdf.forEach(function(w){ pset[clipId(w)]=w; });
items.slice(0,nA).forEach(function(x){ mine[x.clip]=x.word; });
var added=[], removed=[];
Object.keys(mine).forEach(function(c){ if(!pset[c]){ added.push(mine[c]); } });
Object.keys(pset).forEach(function(c){ if(!mine[c]){ removed.push(pset[c]); } });
var by={}; items.forEach(function(x){ by[x.batch+(x.group?" "+x.group:"")]=(by[x.batch+(x.group?" "+x.group:"")]||0)+1; });
console.log("Batch A rebuilt: "+nA+" words (PDF had "+pdf.length+"). Total clips: "+items.length);
console.log("ADDED ("+added.length+"): "+added.join(", "));
console.log("REMOVED ("+removed.length+"): "+removed.join(", "));
console.log("Skipped duplicates: "+(dup.join("; ")||"none"));
console.log(JSON.stringify(by));
