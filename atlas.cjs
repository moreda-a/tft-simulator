// Run the same model as the browser for a guide, its variants, or a snapshot audit.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=__dirname, dir=path.join(root,'data/19.2b');
const read=(file)=>fs.readFileSync(path.join(root,file),'utf8');
const data=JSON.parse(fs.readFileSync(path.join(dir,'academy.json'),'utf8'));
const rules=JSON.parse(fs.readFileSync(path.join(dir,'items.json'),'utf8'));
const units=JSON.parse(fs.readFileSync(path.join(dir,'champions.json'),'utf8'));
const expertData={rules,jinx:units.Jinx,vayne:{...units.Vayne,start_mana:0,profile:'vayne',board:JSON.parse(fs.readFileSync(path.join(dir,'vayne_graves.json'),'utf8'))}};
const scripts=['boards','kits','engine','rank','review'].map(n=>read('web/atlas/'+n+'.js')).join('\n')+read('web/combat.js');
const engine=vm.runInThisContext('(function(){'+scripts+';return {carryOptions,boardReview,preset,rankedBuilds,scoreAtlas,expertScorer,emblemTraits,kits}})()');
function calculate(board, entry, size, seconds=20, targets=2) {
  const f=engine.preset(board,data.units,entry);Object.assign(f,{seconds,targets});
  const locks=entry.items.filter(n=>engine.emblemTraits[n]);
  const guide=entry.items.every(n=>rules[n]||engine.emblemTraits[n])?entry.items:[];
  return engine.rankedBuilds(f,rules,size,locks,engine.expertScorer(f,expertData),guide);
}
module.exports={engine,data,rules,calculate,expertData};
if(require.main===module){
 const [slug,id,size='3',seconds='20',targets='2']=process.argv.slice(2);
 const board=data.boards.find(b=>b.slug===slug);
 if(!board){console.error('Choose a guide slug:\n'+data.boards.map(b=>b.slug).join('\n'));process.exit(1);}
 const opts=engine.carryOptions(board,data.units), entry=id&&id!=='-'?opts.find(e=>e.id===id):opts[0];
 if(!entry)throw new Error('Carry must be one of '+opts.map(e=>e.id).join(', '));
 console.log(JSON.stringify(calculate(board,entry,+size,+seconds,+targets),null,2));
}
