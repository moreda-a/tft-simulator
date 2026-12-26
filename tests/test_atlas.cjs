const assert=require('node:assert/strict');
const {engine:e, data, rules, calculate, expertData}=require('../atlas.cjs');
const unique=new Set();
let carryCount=0;
for(const board of data.boards){
 assert(!unique.has(board.slug));unique.add(board.slug);
 assert(e.boardReview[board.slug.replace('set-19-','')],board.slug);
 for(const entry of e.carryOptions(board,data.units)){
  carryCount++;
  const f=e.preset(board,data.units,entry);
  for(const target of ['tank','mixed','backline']){
   const score=e.scoreAtlas(entry.items,rules,{...f,target});
   assert(Number.isFinite(score.dps)&&score.dps>=0,board.slug+' '+entry.id+' '+target);
   const sum=score.physical+score.magic+score.trueDPS+score.burn+score.bounce+score.idol;
   assert(Math.abs(sum-score.dps)<1e-7);
  }
 }
}
function get(slug,name){
 const board=data.boards.find(b=>b.slug==='set-19-'+slug),entry=e.carryOptions(board,data.units).find(u=>data.units[u.id].name===name);
 return e.preset(board,data.units,entry);
}
const vayne=get('vayne-graves','Vayne');
assert.equal(vayne.traits.Trickshot,2);
let detailed=e.expertScorer(vayne,expertData)(['Deathblade','Giant Slayer',"Guinsoo's Rageblade"]);
assert.equal(detailed.dps.toFixed(1),'333.4');
assert.equal(e.expertScorer({...vayne,targets:1},expertData)([]).bounce,0);
const q=get('samira-qiyana','Qiyana');
const withPrecision=e.scoreAtlas(['Deathblade'],rules,q);
assert(withPrecision.dps>e.scoreAtlas(['Deathblade'],rules,{...q,sideA:false}).dps);
const malz=get('malzahar-prodigy','Malzahar');
assert(e.scoreAtlas([],rules,{...malz,targets:3}).dps>e.scoreAtlas([],rules,{...malz,targets:1}).dps);
const sona=get('sona-max-cap','Sona');
assert.equal(e.scoreAtlas([],rules,sona).attacks,0);
assert.equal(e.scoreAtlas([],rules,{...sona,seconds:2}).dps,0);
const idol=get('rock-idol','Vayne');assert(e.scoreAtlas([],rules,idol).idol>0);assert.equal(e.scoreAtlas([],rules,{...idol,idol:false}).idol,0);
const graves=get('swiftstriker-graves','Graves');
assert(calculate(graves.board,graves.entry,1).top[0].items.includes('DA_Swiftstriker19_Emblem'));
const hero=get('axe-crescendo-olaf','Olaf');assert(hero.hero);
for(const size of [1,2,3])assert.equal(e.rankedBuilds(q,rules,size,Array(size).fill('Deathblade')).top.length,1);
console.log('Validated '+unique.size+' boards and '+carryCount+' carry presets');
