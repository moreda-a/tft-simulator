// Event clock shared by the standalone dashboard and its Python parity tests.
function damagePerSecond(names, rules, unit, f, breakdown = false) {
  const vayne = unit.profile === 'vayne';
  const board = vayne ? unit.board : null;
  const stats = {ad:0, ap:0, speed:0, crit:0, amp:0, regen:0};
  const copies = {};
  for (const name of names) {
    copies[name] = (copies[name] || 0) + 1;
    for (const [key,value] of Object.entries(rules[name])) stats[key] = (stats[key] || 0) + value;
  }
  const n = name => copies[name] || 0;
  const precision = n('Infinity Edge') + n('Jeweled Gauntlet');
  const totalCrit = 0.25 + stats.crit;
  const chance = Math.min(1,totalCrit);
  const crit = 1 + chance*(0.4 + 0.1*Math.max(0,precision-1) + Math.max(0,totalCrit-1));
  const adaptive = 1 + 0.15*n('Adaptive Helm');
  const adStart = (vayne ? 1 : 1.12 + 0.2*f.bigShot) + stats.ad + 0.36*n('Hand Of Justice') + 0.1*n('Adaptive Helm');
  const apStart = 100 + stats.ap + 36*n('Hand Of Justice') + 10*n('Adaptive Helm');
  const perHit = adaptive*(10 + 5*n('Spear of Shojin') + (2+2*chance)*n("Nashor's Tooth"));
  const ramp = 0.07*n("Guinsoo's Rageblade") + 0.03*n('Quicksilver');
  const kraken = n("Kraken's Fury"), titan = n("Titan's Resolve"), flail = n("Striker's Flail");
  const baseAD = unit.attack_damage * [1,1.5,2.25][f.stars-1];
  const missileAD = [45,68,350][f.stars-1], missileAP = [6,9,30][f.stars-1];
  let mana = unit.start_mana + 10*n('Blue Buff') + 20*n("Protector's Vow");
  let attacks = 0, progress = 0.84, busy = 0, unlock = 0, castAllowed = 0;
  let last = 0, sunderUntil = 0, switched = false, damage = 0, critMass = 0;
  const missiles = [], crits = [];
  const duration = n("Morellonomicon") ? 10 : n("Red Buff") ? 5 : 0;
  let nextTick = Infinity, burnEnd = 0, burnDamage = 0;
  function speedAt(time) {
    const sec = Math.floor(time+1e-10);
    return Math.min(5,unit.attack_speed*(1+stats.speed+ramp*sec+(vayne ? 0 : 0.07*Math.floor(sec/4))+0.15*kraken*(attacks>=15)));
  }
  let empowered = 0, trueDamage = 0, ricochet = 0;
  while (last < f.seconds-1e-10) {
    const regen = empowered ? 0 : stats.regen*adaptive;
    const speed = speedAt(last);
    const nextAttack = Math.max(last,busy) + Math.max(0,1-progress)/speed;
    const ready = Math.max(busy,castAllowed);
    let t = Math.min(f.seconds,Math.floor(last+1e-10)+1);
    for (const next of [nextAttack, missiles[0], mana >= unit.max_mana-1e-8 ? ready :
      regen ? Math.max(ready,Math.max(last,unlock)+(unit.max_mana-mana)/regen) : Infinity]) {
      if (next > last+1e-10 && next < t) t = next;
    }
    while (crits.length && crits[0][0] <= t-5+1e-10) critMass -= crits.shift()[1];
    mana += regen*Math.max(0,t-Math.max(last,unlock));
    progress += speed*Math.max(0,t-Math.max(last,busy));
    const stacks = 0.02*titan*Math.min(25,attacks);
    const ad = (adStart + 0.25*(!vayne && t>=f.gift) + stacks + 0.035*kraken*Math.min(15,attacks))*(1+0.15*n('Deathblade'));
    const ap = (apStart + 100*stacks + 20*n("Archangel's Staff")*Math.floor(t/5))*(1+0.15*n("Rabadon's Deathcap"));
    while (nextTick <= Math.min(t,burnEnd)+1e-9) {
      if (switched || f.target !== 'mixed' || nextTick < f.switchAt) {
        const hp = f.target !== 'backline' && !switched ? (f.tankHP ?? 3450) : (f.backHP ?? 1530);
        burnDamage += 0.01*hp;
      }
      nextTick++;
    }
    if (f.target === 'mixed' && !switched && t >= f.switchAt) {
      switched = true; sunderUntil = 0; nextTick = Infinity; burnEnd = 0;
    }
    const tank = f.target !== 'backline' && !switched;
    const armor = (tank ? f.tankArmor : f.backArmor)*(f.sunder || t<sunderUntil ? 0.7 : 1);
    const durability = (tank ? f.tankDurability : f.backDurability) || 0;
    const multiplier = (1-durability)* (1+stats.amp+0.15*n('Giant Slayer')*tank+0.05*flail*Math.min(4,critMass))*100/(100+armor);
    let count = 0, proc = 0;
    while (missiles.length && missiles[0] <= t+1e-8) {missiles.shift(); count++;}
    damage += count*(missileAD*ad+missileAP*ap/100)*multiplier*(precision ? crit : 1);
    if (precision) proc += count*chance;
    const hit = progress >= 1-1e-9 && t+1e-9 >= busy;
    if (hit) {
      progress -= 1; attacks++;
      if (!empowered && t+1e-9 >= unlock) mana += perHit;
      castAllowed = t+0.24/speed;
      let physicalHit = baseAD*ad*multiplier*crit;
      let trueHit = 0;
      if (vayne && empowered > 0) {
        empowered--;
        physicalHit = board.physical_per_shot[f.stars-1]*ad*multiplier*(precision ? crit : 1);
        trueHit = board.health_fraction[f.stars-1]*(tank ? f.tankHP : f.backHP);
      }
      damage += physicalHit;
      trueDamage += trueHit;
      if (vayne && f.ricochet) ricochet += (physicalHit + trueHit)*board.bounce_fraction;
      if (!vayne || !trueHit || precision) proc += chance;
    }
    if ((hit || count) && duration && !f.alliedBurn) {
      if (t > burnEnd+1e-9 || nextTick === Infinity) nextTick = t+1;
      burnEnd = t+duration;
    }
    if ((hit || count) && n('Last Whisper')) sunderUntil = t+3;
    if (flail && proc) {crits.push([t,proc]); critMass += proc;}
    if (mana >= unit.max_mana-1e-8 && t+1e-9 >= Math.max(busy,castAllowed)) {
      mana -= unit.max_mana;
      let castTime = unit.cast_seconds;
      if (vayne) {
        castTime = Math.max(0.26,unit.cast_seconds*unit.attack_speed/speedAt(t));
        empowered = 3;
      } else {
        const shots = 16 + Math.floor((Math.max(0,speedAt(t)/unit.attack_speed-1)+1e-8)/0.35);
        for (let i=0;i<shots;i++) missiles.push(t+0.56+i*(unit.cast_seconds-0.56)/(shots-1));
      }
      busy = t+castTime; unlock = vayne ? busy : t+unit.lock_seconds; progress = 0.84;
    }
    last = t;
  }
  if (breakdown) return {physical:damage/f.seconds, burn:burnDamage/f.seconds, nativeTrue:trueDamage/f.seconds, ricochet:ricochet/f.seconds};
  return (damage+burnDamage+trueDamage+ricochet)/f.seconds;
}
