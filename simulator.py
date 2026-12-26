"""Expected single-target damage in the Set 19 Ionic Spark board."""
import argparse
import json
import math
from collections import Counter, deque
from dataclasses import dataclass, field
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data" / "19.2b"
ITEMS = json.loads((DATA / "items.json").read_text())
CHAMPIONS = json.loads((DATA / "champions.json").read_text())
JINX = CHAMPIONS["Jinx"]
VAYNE = dict(CHAMPIONS["Vayne"], start_mana=0, profile="vayne",
             board=json.loads((DATA / "vayne_graves.json").read_text()))
BOARD = json.loads((DATA / "ionic_spark.json").read_text())


@dataclass(frozen=True)
class Fight:
    seconds: float = 20
    armor: float = 100
    tank: bool = True
    allied_sunder: bool = False
    gift_second: float = 12
    big_shot: bool = True
    stars: int = 2

    switch_second: float | None = None
    backline_armor: float = 40

    tank_health: float = 3450
    backline_health: float = 1530
    tank_durability: float = 0
    backline_durability: float = 0
    allied_burn: bool = False

    carry: str = "jinx"
    ricochet: bool | None = None

    def __post_init__(self):
        if self.carry not in ("jinx", "vayne"):
            raise ValueError("Unknown carry")
        if min(self.tank_health, self.backline_health) <= 0:
            raise ValueError("Maximum health must be positive")
        if not all(0 <= x <= 1 for x in (self.tank_durability, self.backline_durability)):
            raise ValueError("Durability must be between zero and one")
        if self.backline_armor < 0 or (self.switch_second is not None and not 0 <= self.switch_second <= self.seconds):
            raise ValueError("Invalid backline armor or switch time")
        if self.stars not in (1, 2, 3) or self.seconds <= 0 or self.armor < 0:
            raise ValueError("Invalid star level, duration or armor")
        if self.gift_second < 0:
            raise ValueError("Invalid gift time")


@dataclass
class Result:
    damage: float = 0
    native_true_damage: float = 0
    ricochet_damage: float = 0
    burn_damage: float = 0
    attacks: int = 0
    casts: int = 0
    missiles: int = 0
    events: list = field(default_factory=list)


class Build:
    def __init__(self, names=()):
        if len(names) > 3 or any(n not in ITEMS for n in names):
            raise ValueError(f"Expected up to three supported items: {names}")
        self.names = tuple(names)
        self.count = Counter(names)
        self.stats = Counter()
        for name in names:
            self.stats.update(ITEMS[name])


def simulate(build, fight=Fight(), trace=False):
    """Advance the attack clock, mana lock, gift effects and missile impacts."""
    vayne = fight.carry == "vayne"
    unit = VAYNE if vayne else JINX
    empowered = 0
    if not vayne and not {"7 Ionic Spark", "2 Hitmaker"}.issubset(BOARD["traits"]):
        raise ValueError("Scenario requires seven Ionic Spark and two Hitmaker")
    c, s = build.count, build.stats
    result = Result()
    precision = c["Infinity Edge"] + c["Jeweled Gauntlet"]
    total_crit = 0.25 + s["crit"]
    chance = min(1, total_crit)
    crit_bonus = 0.4 + 0.1 * max(0, precision - 1) + max(0, total_crit - 1)
    crit = 1 + chance * crit_bonus
    ability_crit = crit if precision else 1
    adaptive = 1 + 0.15 * c["Adaptive Helm"]
    starting_ad = (1 if vayne else 1.12 + 0.20 * fight.big_shot) + s["ad"] + 0.36*c["Hand Of Justice"] + 0.1*c["Adaptive Helm"]
    starting_ap = 100 + s["ap"] + 36*c["Hand Of Justice"] + 10*c["Adaptive Helm"]
    base_amp = 1 + s["amp"]
    mana = unit["start_mana"] + 10*c["Blue Buff"] + 20*c["Protector's Vow"]
    per_attack = adaptive*(10 + 5*c["Spear of Shojin"] + (2 + 2*chance)*c["Nashor's Tooth"])
    base_ad = unit["attack_damage"] * (1, 1.5, 2.25)[fight.stars-1]
    missile_ad = (45, 68, 350)[fight.stars-1]
    missile_ap = (6, 9, 30)[fight.stars-1]
    kraken, titan = c["Kraken's Fury"], c["Titan's Resolve"]
    speed_per_sec = 0.07*c["Guinsoo's Rageblade"] + 0.03*c["Quicksilver"]
    flail = c["Striker's Flail"]
    # Expected crit mass in a five-second window approximates Flail stacks.
    recent_crits = deque()
    crit_mass = 0.0
    pending = deque()
    attack_progress = 0.84
    busy_until = mana_unlock = cast_allowed = sunder_until = 0.0
    last = 0.0
    switched = False
    burn_duration = 10 if c["Morellonomicon"] else 5 if c["Red Buff"] else 0
    next_tick, burn_end = math.inf, 0.0
    def attack_speed(at):
        whole_seconds = math.floor(at+1e-10)
        speed_bonus = (s["speed"] + speed_per_sec*whole_seconds + (0 if vayne else 0.07*(whole_seconds//4))
                       + 0.15*kraken*(result.attacks >= 15))
        return min(5, unit["attack_speed"]*(1+speed_bonus))

    while last < fight.seconds-1e-10:
        whole_seconds = math.floor(last+1e-10)
        speed = attack_speed(last)
        # Integrate only to the next state change. Whole seconds cover all
        # periodic item and letter buffs, including multiples of four/five.
        next_attack = max(last, busy_until) + max(0, 1-attack_progress)/speed
        times = [fight.seconds, whole_seconds+1, next_attack]
        regen = 0 if empowered else s["regen"]*adaptive
        ready = max(busy_until, cast_allowed)
        if mana >= unit["max_mana"]-1e-8:
            times.append(ready)
        elif regen:
            times.append(max(ready, max(last, mana_unlock)+(unit["max_mana"]-mana)/regen))
        if pending:
            times.append(pending[0])
        t = min(time for time in times if time > last+1e-10)
        while recent_crits and recent_crits[0][0] <= t-5+1e-10:
            crit_mass -= recent_crits.popleft()[1]
        mana += regen*max(0, t-max(last, mana_unlock))
        attack_progress += speed*max(0, t-max(last, busy_until))
        titan_bonus = 0.02*titan*min(25, result.attacks)
        ad = (starting_ad + 0.25*(not vayne and t >= fight.gift_second) + titan_bonus
              + 0.035*kraken*min(15, result.attacks))*(1+0.15*c["Deathblade"])
        ap = (starting_ap + 100*titan_bonus + 20*c["Archangel's Staff"]*int(t//5))*(1+0.15*c["Rabadon's Deathcap"])
        # Resolve completed one-second ticks before the next hit refreshes Burn.
        while next_tick <= min(t, burn_end) + 1e-9:
            if switched or fight.switch_second is None or next_tick < fight.switch_second:
                health = fight.tank_health if fight.tank and not switched else fight.backline_health
                tick_damage = 0.01 * health
                result.damage += tick_damage
                result.burn_damage += tick_damage
                if trace:
                    result.events.append((round(next_tick, 3), "burn", tick_damage))
            next_tick += 1
        if fight.switch_second is not None and t >= fight.switch_second and not switched:
            switched = True
            next_tick, burn_end = math.inf, 0.0
            sunder_until = 0.0
        target_armor = fight.backline_armor if switched else fight.armor
        tank_amp = 0.15*c["Giant Slayer"] if fight.tank and not switched else 0.0
        armor = target_armor*(0.7 if fight.allied_sunder or t < sunder_until else 1)
        multiplier = (base_amp + tank_amp + 0.05*flail*min(4, crit_mass))*100/(100+armor)
        durability = fight.tank_durability if fight.tank and not switched else fight.backline_durability
        multiplier *= 1 - durability
        hits = []
        if pending and pending[0] <= t+1e-8:
            count = 0
            while pending and pending[0] <= t+1e-8:
                pending.popleft()
                count += 1
            damage = count*(missile_ad*ad + missile_ap*ap/100)*multiplier*ability_crit
            result.missiles += count
            hits.append(("missile", damage, count*chance if precision else 0))
        if attack_progress >= 1-1e-9 and t+1e-9 >= busy_until:
            attack_progress -= 1
            result.attacks += 1
            if not empowered and t+1e-9 >= mana_unlock:
                mana += per_attack
            cast_allowed = t + 0.24/speed
            physical = base_ad*ad*multiplier*crit
            true_hit = 0
            proc = chance
            if empowered:
                empowered -= 1
                physical = unit["board"]["physical_per_shot"][fight.stars-1]*ad*multiplier*ability_crit
                health = fight.tank_health if fight.tank and not switched else fight.backline_health
                true_hit = unit["board"]["health_fraction"][fight.stars-1]*health
                result.native_true_damage += true_hit
                proc = chance if precision else 0
            hit_damage = physical + true_hit
            if vayne and fight.ricochet is not False:
                bounce = hit_damage*unit["board"]["bounce_fraction"]
                result.ricochet_damage += bounce
                hit_damage += bounce
            hits.append(("attack", hit_damage, proc))
        if hits and burn_duration and not fight.allied_burn:
            if t > burn_end + 1e-9 or math.isinf(next_tick):
                next_tick = t + 1
            burn_end = t + burn_duration
        for event, damage, proc in hits:
            result.damage += damage
            if c["Last Whisper"]:
                sunder_until = t+3
            if flail and proc:
                recent_crits.append((t, proc))
                crit_mass += proc
            if trace:
                result.events.append((round(t, 3), event, round(damage, 3)))
        if mana >= unit["max_mana"]-1e-8 and t+1e-9 >= max(busy_until, cast_allowed):
            mana -= unit["max_mana"]
            result.casts += 1
            if vayne:
                empowered = shots = 3
                end = max(.26, unit["cast_seconds"]*unit["attack_speed"]/attack_speed(t))
                mana_unlock = t+end
            else:
                speed_at_cast = max(0, attack_speed(t)/unit["attack_speed"]-1)
                shots = 16 + int((speed_at_cast+1e-8)/0.35)
                end = unit["cast_seconds"]
                pending.extend(t+0.56+i*(end-0.56)/(shots-1) for i in range(shots))
                mana_unlock = t+unit["lock_seconds"]
            busy_until = t+end
            attack_progress = 0.84
            if trace:
                result.events.append((round(t, 3), "cast", shots))
        last = t
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("items", nargs="*")
    parser.add_argument("--seconds", type=float, default=20)
    parser.add_argument("--armor", type=float, default=100)
    parser.add_argument("--stars", type=int, default=2)
    parser.add_argument("--trace", action="store_true")
    args = parser.parse_args()
    fight = Fight(seconds=args.seconds, armor=args.armor, stars=args.stars)
    result = simulate(Build(args.items), fight, args.trace)
    for event in result.events:
        print(*event, sep="\t")
    print(f"{result.damage:.1f} damage | {result.damage/fight.seconds:.1f} DPS | "
          f"{result.attacks} attacks | {result.casts} casts | {result.missiles} missiles landed")
