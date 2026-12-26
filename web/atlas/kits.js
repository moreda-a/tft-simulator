// A kit fires on an attack, completed cast or timed event. Damage helpers take
// raw damage per target, number hit and whether that packet is an ability.
const kits = {};
function kit(name, note, handlers) { kits[name] = {note, ...handlers}; }
kit('Qiyana','One extra enemy in line at two targets. Ring colors are averaged equally, including the random gold effect.',{
 cast(s){const hit=s.dual([210,315,475],[30,45,70]);s.phys(hit*(1+(s.n-1)*.5)*1.067);s.mana+=10/3;}
});
kit('Draven','The vortex is one shared pool over three seconds. Extra targets do not multiply that pool.',{
 cast(s){s.phys(s.adHit([155,235,370]));s.dot('physical',s.dual([125,190,300],[15,25,35])*3,3);}
});
kit("Kai'Sa",'Every third attack fires three missiles. Casts permanently raise attack speed.',{
 attack(s){if(s.attacks%3===0)s.phys(3*s.dual([35,53,85],[6,9,15]));}, cast(s){s.asRamp+=.15;}
});
kit('Jax','EDM adds two beams when active. Each beam gets one hit and the bash stacks attack speed.',{
 cast(s){s.magic(s.apHit([190,285,450]));if(s.traits.EDM)s.magic(s.apHit([42,63,100]),2);s.asRamp+=.15;}
});
kit('Kayle','Uses the 19.2 patch duration of 4.5 seconds. Swords count actual attacks during the buff, and rain only lands if the window finishes.',{
 attack(s){s.magic(s.apHit([45,67,500]));if(s.t<s.buffEnd)s.swords++;},cast(s){s.buffEnd=s.t+4.5;s.swords=0;},
 tick(s){if(s.buffEnd>0 && s.t>=s.buffEnd){s.magic(s.apHit([180,270,2000]),s.n);s.magic(s.swords*s.apHit([45,68,480]));s.buffEnd=0;}},
 speed(s){return s.t<s.buffEnd?.8:0;},lockBuff:true,castTime:.25
});
kit('Aurora','The two highest-HP targets take the strong blast. Other enemies in the line take the smaller hit.',{
 cast(s){s.magic(s.apHit([320,480,2000]),Math.min(2,s.n));s.magic(s.apHit([95,145,1500]),Math.max(0,s.n-2));}
});
kit('Ahri','Fox-fires ramp from six to fourteen. Flow splits the fox-fire pool and adds a heart on the primary target.',{
 cast(s){const fires=Math.min(14,6+(s.casts-1)*s.val([2,2,4]));s.magic(fires*s.apHit([27,40,400]));if(fires===14)s.magic(s.apHit([235,350,2000]));}
});
kit('Aphelios','Bias starts five Chakrams. Assumes one split-bolt hit per primary bolt; bolt overlap is position-sensitive.',{
 attack(s){const chak=Math.min(15,Math.floor(s.attacks/4)+(s.f.bias?5:0));s.phys(chak*s.adHit([9,14,200]));},
 cast(s){s.phys(1.15*s.dual([315,475,8000],[60,90,300]),Math.min(3,s.n));s.buffEnd=s.t+4;},
 speed(s){return s.t<s.buffEnd?.75:0;}
});
kit('Lulu','Includes extra allied damage from alternating buffs. Whimsy assumes an ally with the selected attack rate and 100 base AD; Growth hits nearby enemies for five seconds.',{
 cast(s){const dmg=s.apHit([20,30,45]);if(s.casts%2){const bonus=(.35+s.apHit([45,55,65])/100)/2;s.dot('magic',5*s.f.allyAS*(1+bonus)*dmg,5);s.dot('physical',5*s.f.allyAS*bonus*100,5);}
 else s.dot('magic',5*dmg*s.n,5);}
});
kit('Ashe','Six empowered attacks replace basic hits. Mana stays locked through the volley in this estimate.',{
 cast(s){s.charges=6;}, attack(s){if(s.charges){s.phys(3*s.adHit([35,53,80]));s.charges--;return true;}}, speed(s){return s.charges?.30+.20*s.ap:0;},lockCharges:true,castTime:.25
});
kit('Jinx','Missiles are a fixed pool shared across nearby enemies. Additional targets do not multiply the pool.',{
 cast(s){const shots=16+Math.floor((s.speed/s.unit.attack_speed-1+1e-8)/.35);s.dot('physical',shots*s.dual([45,68,350],[6,9,30]),1.68,.56);},castAtStart:true
});
kit('Gwen','Snip has a per-target hit plus one split pool. A single target refunds 50 mana; cone splash also applies on attacks.',{
 attack(s){s.magic(s.apHit([60,90,1000]));s.magic(s.apHit([22,35,500]),s.n-1);},
 cast(s){s.magic(s.apHit([90,135,4000]),s.n);s.magic(s.apHit([870,1375,8000]));if(s.n===1)s.mana+=50;}
});
kit('Xayah','Feathers reduce armor one at a time on the primary target. Changing targets resets armor loss.',{
 cast(s){for(let i=0;i<s.val([30,30,60]);i++){s.phys(s.dual([23,35,150],[3,5,16]));s.armorLoss++;}}
});
kit('Jhin','Violins build over four-shot sequences. Bonus attack speed converts to AD; from sequence four onward the violins persist. Reload timing and piercing are estimates.',{
 attack(s){s.strings++;const fourth=s.attacks%4===0;let hit=s.strings*s.adHit([25,38,124])+(fourth?s.dual([80,120,744],[14,21,104]):0);s.phys(hit*(s.attacks>=13?1+.4*(s.n-1):1));if(fourth && s.attacks<13)s.strings=0;return true;},noCast:true
});
kit('Zeri','Six piercing lasers each ignore 35% armor. Enemy coverage uses the targets-hit setting.',{
 cast(s){s.phys(6*s.dual([125,190,1000],[30,45,500]),s.n,.35);}
});
kit('Graves','Two empowered attacks replace autos. Five pellets are allocated across the cone; extra targets do not duplicate them. No kill resets.',{
 cast(s){s.charges=2;},attack(s){if(s.charges){s.phys(5*s.dual([42,63,325],[5,7,35]));s.charges--;return true;}},speed(s){return s.charges?1.25:0;},lockCharges:true,castTime:.25
});
kit('Malzahar','Two-second beam and four area pulses. Native Shred stays on for four seconds after the final pulse.',{
 cast(s){s.shredEnd=s.t+6;s.dot('magic',s.apHit([275,415,660])+4*s.apHit([36,54,86])*s.n,2);},castAtStart:true
});
kit('Senna','Every other cast detonates the mark and adds 8% damage amp. Changing target drops the mark. Kill procs are excluded.',{
 cast(s){s.phys(s.dual([175,265,450],[25,35,60])*(s.mark?1.5:1));if(s.mark)s.ampRamp+=.08;s.mark=!s.mark;}
});
kit('Mel','Thirty missiles share targets. Each three stacks on a target add 5% ability damage on later missiles. Switching resets stacks.',{
 cast(s){const hit=s.apHit([19,29,200]),n=Math.min(3,s.n);for(let i=0;i<s.val([30,30,60]);i++){s.magic(hit*(1+.05*Math.floor(s.blues[i%n]/3)));s.blues[i%n]++;}}
});
kit('Viego','Starts with ten swords. Prior takedowns can add swords; the fight assumes no further kills.',{
 cast(s){s.phys((10+Math.floor(s.f.prior/8))*s.dual([26,40,63],[3,5,7]));}
});
kit('Sona','No basic attacks. A three-second pulse grants mana and hits up to three enemies. AD and AS convert to AP at an assumed 1:1. The wave has one shared pool.',{
 noAttack:true,period:3,pulse(s){if(!s.manaLocked)s.mana+=(s.val([30,30,100])+s.bonusMana)*s.manaMultiplier;s.magic(s.apHit([120,180,1000]),Math.min(s.val([3,3,10]),s.n));},
 cast(s){s.magic(s.apHit([1750,2750,9999999]));}
});
kit('Bard','Horn unequipped for damage. Each successive target takes 30% less, down to a 25% floor.',{
 cast(s){for(let i=0;i<s.n;i++)s.magic(s.apHit([265,400,690])*Math.max(.25,.7**i));}
});
kit('Evelynn','The primary hit and semicircle splash ignore 35% MR. Untargetability and the survival value of items are outside the DPS score.',{
 cast(s){s.magic(s.apHit([230,345,550]),1,.35);s.magic(s.apHit([90,135,215]),s.n-1,.35);}
});
kit('Yuumi','Discs lower MR over time. Uses five discs to topple per the unit data; the main and secondary pools each receive 45%. Retargeting clears the stack.',{
 cast(s){const hit=s.apHit([200,300,1500]);s.magic(hit);s.discs++;s.discDamage+=hit;if(s.discs===5){s.magic(s.discDamage*.45*(s.n>1?2:1));s.discs=s.discDamage=0;}}
});
kit('Mordekaiser','The first claw transforms basic attacks into AP slams. Survivability, pulls and lifesteal do not add DPS.',{
 once:true,cast(s){s.magic(s.apHit([100,150,800])*(Math.min(4,s.n)*1.25+Math.max(0,s.n-4)));},
 attack(s){if(s.casts){s.magic(s.apHit([315,500,3000]));s.magic(s.apHit([70,105,1500]),s.n-1);return true;}}
});
kit('Ziggs','AP on every auto plus a full-strength primary bomb and weaker splash.',{
 attack(s){s.magic(s.apHit([33,50,75]));},cast(s){s.magic(s.apHit([155,235,355]));s.magic(s.apHit([70,105,160]),s.n-1);}
});
kit('Renata Glasc','Toxin stacks independently over 15 seconds. Only ticks within the fight count; two stacks on the primary and one on up to two neighbors.',{
 cast(s){s.dot('magic',s.apHit([175,260,600])*(2+Math.min(2,s.n-1)),15);}
});
kit('Akali (True Damage)','Slash gains 50% against tanks. The bomb is split, so extra targets do not increase its total.',{
 cast(s){s.magic(s.apHit([550,835,9999])*(s.tank?1.5:1)+s.apHit([560,875,9999]));}
});
kit('Ezreal','Primary explosion plus 33% splash per nearby enemy. Bias increases detonation damage; wider third casts use the same targets setting.',{
 cast(s){s.phys(s.dual([200,300,460],[30,45,70])*(1+.33*(s.n-1))*(s.f.bias?1.25:1));}
});
kit('Akali (K/DA)','Every third cast ignites painted enemies. Assumes the same line remains painted and vulnerable after first contact.',{
 cast(s){s.phys(s.dual([70,105,5000],[10,15,999])*(s.casts%3===0?4.25:1)*(s.casts>1?1.08:1),s.n);}
});
kit('Kayn','Line slash hits the selected enemies. With Bias, assumes Shadow Assassin activates at the selected trigger time.',{
 cast(s){s.phys(s.dual([105,160,240],[15,25,45]),s.n);}
});
kit('Karthus','Single target. No kill-triggered recasts in the baseline; this can undervalue burst against a weakened backline.',{
 cast(s){s.magic(s.apHit([440,660,1000]));}
});
kit('Zac','Leap hits adjacent enemies after a two-second charge. Incoming hits and the value of healing are excluded.',{
 cast(s){s.magic(s.apHit([250,375,3500]),s.n);},castTime:2
});
kit('Vayne','All three empowered hits are mana-locked. True damage scales with target HP. Board-specific Trickshot is applied to eligible damage.',{
 cast(s){s.charges=3;},attack(s){if(s.charges){s.phys(s.adHit([175,265,2400]));s.trueHit(s.hp*s.val([.015,.025,.2]));s.charges--;return true;}},lockCharges:true,castTime:.4
});
kit('Alune','Spotlight plus one shared splash pool. Bias adds five blasts. Overkill redistribution is excluded.',{cast(s){s.magic(s.apHit([315,475,2250])+s.apHit([340,510,2750])+(s.f.bias?5*s.apHit([35,52,72]):0));}});
kit('Briar','Dash damages nearby enemies, then three fast attacks replace normal hits. Mana is assumed locked during the flurry.',{
 cast(s){s.phys(s.adHit([95,145,230]),s.n);s.charges=3;},attack(s){if(s.charges){s.phys(s.adHit([83,125,210]));s.charges--;return true;}},speed(s){return s.charges?2:0;},lockCharges:true
});
kit('Janna','Each dragon selects one enemy. After the fourth cast the storm deals damage over 45 seconds; only time inside the fight counts.',{
 cast(s){s.magic(s.apHit([155,250,9999]),Math.min(3,s.n));if(s.casts===s.val([4,4,1]))s.dot('magic',s.apHit([1950,3000,9000])*s.n,45);}
});
kit('Katarina','Twirl hits adjacent enemies; the finisher hits one. Captivate uptime is approximated by the Classical bonus.',{cast(s){s.magic(s.apHit([120,180,285]),s.n);s.magic(s.apHit([240,360,610]));}});
kit('Lee Sin','Starts with a two-part combo. Subsequent casts add a move. Assumes the same primary target retains marks until switching.',{
 cast(s){const base=s.dual([200,320,9900],[15,20,660]);for(let i=0;i<s.casts+1;i++){if(i%3===2){s.phys(2.25*base);if(s.mark)s.trueHit(9*base);s.mark=true;}else s.phys(base*(i%3?1.35:1)*(1+(i%3?.5:.4)*(s.n-1)));}}
});
kit('Lucian','Two shots per cast. Active Encore adds reduced projectile damage.',{cast(s){s.phys(2*s.dual([90,135,205],[8,12,18]));}});
kit('Neeko','Three streams land on the primary. No bonus permanent AP from previous kills.',{cast(s){s.magic(3*s.apHit([74,110,165]));}});
kit('Nidalee','Models human-form spear and three flower impacts. Cougar form and exact flower overlap can change the ranking.',{cast(s){s.magic(s.apHit([360,540,8000])+3*s.apHit([80,120,500]));}});
kit('Nunu & Willump','No standard auto. Assumes the disco ball contacts the selected enemies once per second; actual pathing matters.',{noAttack:true,period:1,pulse(s){s.magic(s.apHit([120,180,1500])*(1+s.casts*.30),s.n);},cast(){}});
kit('Pyke','Dash hits the primary and the X hits additional enemies. Execute and free casts when enemies fall low are excluded.',{cast(s){s.phys(s.adHit([300,470,8000]));s.phys(s.adHit([90,135,1000]),s.n-1);}});
kit('Rakan','Feathers are split across targets. This scores only the selected Rakan, excluding duplicate units and shields.',{cast(s){s.magic(s.val([8,8,32])*s.apHit([125,210,2400]));}});
kit('Seraphine','Credits the main 2.5-second stream. Additional notes from Rising Star and Superstar need separate hit testing.',{castAtStart:true,cast(s){s.dot('magic',s.apHit([520,780,1150]),2.5);}});
kit('Smeech','Casts on a four-second clock and averages 2.5 Beats per attack. Emblem economy and incoming damage are excluded.',{noCast:true,period:4,pulse(s){s.phys(s.adHit([225,350,6600]),s.n);s.phys(4*(s.adHit([215,330,2600])+s.beats*s.adHit([10,15,350])));s.beats=0;s.casts++;},attack(s){s.beats+=s.f.stars===3?7:2.5;}});
kit('Taliyah','Three rocks normally. Every third cast becomes an area hit that scales with target max HP.',{cast(s){if(s.casts%s.val([3,3,1])===0)s.magic(s.apHit([160,240,2000])+s.hp*s.ap*s.val([.03,.04,.5]),s.n);else s.magic(3*s.apHit([200,300,2000]));}});
kit('Vi','Five slams and one more with EDM. Incoming damage and shields do not contribute to the score.',{cast(s){const n=s.val([5,5,40])+(s.traits.EDM?1:0);s.phys(n*s.adHit([130,200,8000]));s.phys(n*s.adHit([35,55,500]),s.n-1);}});
kit('Vladimir','Hits up to three enemies. On chandelier casts, assumes other targets are one hex from the center.',{cast(s){s.magic(s.apHit([110,165,1500]),Math.min(s.n,3));if(s.casts%s.val([5,5,1])===0)s.magic(s.apHit([400,640,9999])*(1+.9*(s.n-1)));}});
kit('Yasuo','Line thrust normally. Every third cast uses the knock-up and area slam.',{cast(s){if(s.casts%3){s.phys(s.adHit([180,270,1400]),s.n);}else{s.phys(s.adHit([400,600,2500]));s.phys(s.dual([180,270,2000],[30,45,200]),s.n);}}});
kit('Galio','Single-target stun. Jazz augments may increase his damage, but shields and time bought for allies are excluded.',{cast(s){s.magic(s.apHit([120,180,300]));}});
kit('Elise:hero','Bite Marks uses a 30-mana bite and the patched 40% tank bonus. No kill-chain recasts in the baseline.',{cost:30,cast(s){s.magic(s.apHit([250,375,600])*(s.tank?1.4:1));}});
kit('Annie:hero','Annie rides Tibbers throughout the fight and gains 4 AP per second. Her cone Burn is replaced. The secondary bolts hit up to two enemies.',{cost:30,cast(s){s.magic(s.apHit([190,285,475]));s.magic(s.apHit([60,90,145]),Math.min(2,s.n-1));}});
kit('Kennen:hero','Lightning adds two true damage per prior kill. Starts at zero kills; adjust under Fight assumptions. Hero cast timing and 40-mana cost are estimates.',{cost:40,cast(s){s.magic(s.apHit([25,35,60]),s.n);s.magic(s.apHit([90,135,215]),s.n);s.trueHit(2*s.f.prior*s.n);}});
kit('Lillia:hero','Dream Dust stacks over 16 seconds. Assumes every landing reaches the selected number of enemies. Hero cast timing and 40 mana are estimates.',{cost:40,cast(s){s.magic(s.apHit([20,30,45]),s.n);s.dot('magic',s.apHit([215,325,500])*s.n,16);}});
kit('Olaf:hero','The first cast empowers three attacks; successive casts add one axe. Uses patched damage. Assumes mana lock until the last axe.',{cost:50,lockCharges:true,cast(s){s.charges=2+s.casts;},attack(s){if(s.charges){s.phys(s.adHit([165,250,400]));s.charges--;return true;}}});
kit('Sett:hero','Punch Line uses 35 mana. Bias boosts tank damage. Executes and knockback chains depend on other units and are excluded.',{cost:35,cast(s){s.phys(s.adHit([355,535,850])*(s.f.bias&&s.tank?1.45:1));}});
kit('Renekton:hero','Lifeguard waits for an endangered ally. The trigger time sets his opening AD bonus and entry splash. Hero mana cost is estimated at 50.',{cost:50,cast(s){s.phys(6*s.adHit([50,75,130]));}});
