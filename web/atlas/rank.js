function rankedBuilds(f, rules, size, locks=[], expert=null, guide=[]) {
  if(locks.length>size)return [];
  const remaining=size-locks.length,items=Object.keys(rules).sort(), output=[];
  const compiled=compileFight(f);
  const score=names=>expert?expert(names):scoreAtlas(names,rules,f,compiled);
  function visit(start,build,left) {
    if(!left){const result=score(build);output.push({items:[...build],...result});return;}
    for(let i=start;i<items.length;i++){
      if(f.unique&&build.includes(items[i]))continue;
      build.push(items[i]);visit(f.unique?i+1:i,build,left-1);build.pop();
    }
  }
  visit(0,[...locks],remaining);
  output.sort((a,b)=>b.dps-a.dps||a.items.join().localeCompare(b.items.join()));
  const same=(a,b)=>[...a].sort().join('|')===[...b].sort().join('|');
  const guideRank=output.findIndex(row=>same(row.items,guide));
  return {top:output.slice(0,5),guideRank:guideRank+1,guide:guide.length?score(guide):null,total:output.length};
}
function expertScorer(f, data) {
  const vayne=f.unit.name==='Vayne'&&f.board.slug==='set-19-vayne-graves';
  const jinx=f.unit.name==='Jinx'&&f.board.slug==='set-19-ionic-spark';
  if(!vayne&&!jinx)return null;
  const config={...f,tankDurability:f.tankDR,backDurability:f.backDR,ricochet:vayne&&f.targets>=2,bigShot:f.bigShot};
  return function(names){
    const result=damagePerSecond(names,data.rules,vayne?data.vayne:data.jinx,config,true);
    return {dps:result.physical+result.nativeTrue+result.burn+result.ricochet,physical:result.physical,magic:0,trueDPS:result.nativeTrue,bounce:result.ricochet,burn:result.burn};
  };
}
