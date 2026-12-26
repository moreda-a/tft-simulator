// Reproduce the short/long and single/grouped-target sensitivity checks.
const {engine,data,rules,expertData}=require('./atlas.cjs');
const {fork}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const conditions=[[20,2,'tank'],[12,1,'tank'],[30,3,'tank'],[20,2,'backline']];
function audit(board){
 const entries={};
 for(const entry of engine.carryOptions(board,data.units)){
   const f=engine.preset(board,data.units,entry);
   const required=entry.items.filter(i=>engine.emblemTraits[i]);
   const guide=entry.items.every(i=>rules[i]||engine.emblemTraits[i])?entry.items:[];
   const scenarios=conditions.map(([seconds,targets,target])=>{
     Object.assign(f,{seconds,targets,target});
     const r=engine.rankedBuilds(f,rules,3,required,engine.expertScorer(f,expertData),guide);
     const win=r.top[0];if(!Number.isFinite(win.dps)||win.dps<=0)throw new Error(board.slug+' '+entry.id+': invalid DPS');
     return {seconds,targets,target,items:win.items,dps:+win.dps.toFixed(1),gap:r.guide&&guide.length===3?+((1-r.guide.dps/win.dps)*100).toFixed(1):null};
   });
   const same=scenarios.filter(s=>s.items.join('|')===scenarios[0].items.join('|')).length;
   entries[entry.id]={same,scenarios};
 }
 return entries;
}
if(process.send)process.on('message',index=>{const b=data.boards[index];process.send({index,entries:audit(b)});});
else{
 const results={}, total=data.boards.length;let next=0,done=0;
 function start(w){if(next<total)w.send(next++);else w.disconnect();}
 for(let i=0;i<4;i++){
  const worker=fork(__filename);
  worker.on('message',({index,entries})=>{results[data.boards[index].slug]=entries;done++;start(worker);
   if(done===total){const ordered=Object.fromEntries(data.boards.map(b=>[b.slug,results[b.slug]]));fs.writeFileSync(path.join(__dirname,'data/19.2b/academy_audit.json'),JSON.stringify(ordered)+'\n');console.log(done+' boards audited');}
  });
  worker.on('exit',code=>{if(code)process.exit(code);});start(worker);
 }
}
