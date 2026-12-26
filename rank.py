"""Rank carry builds, with optional component and teammate constraints."""
import argparse
import csv
import itertools
import sys

from simulator import ITEMS, Build, Fight, simulate


def rank(fight, slots, distinct=False, pool=None, required=()):
    if slots not in (1, 2, 3) or len(required) > slots:
        raise ValueError("Choose one to three slots and no more required items than slots")
    pool = sorted(ITEMS if pool is None else pool)
    combinations = itertools.combinations if distinct else itertools.combinations_with_replacement
    results = []
    for build in combinations(pool, slots):
        if any(build.count(n) < required.count(n) for n in required):
            continue
        # Different copies of nonstacking debuffs never apply multiple debuffs.
        result = simulate(Build(build), fight)
        results.append((result.damage / fight.seconds, build, result))
    return sorted(results, key=lambda entry: (-entry[0], entry[1]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--carry", choices=("jinx", "vayne"), default="jinx")
    parser.add_argument("--ricochet", action=argparse.BooleanOptionalAction, default=None)
    parser.add_argument("--seconds", type=float, default=20)
    parser.add_argument("--armor", type=float, default=100)
    parser.add_argument("--stars", type=int, default=2)
    parser.add_argument("--sunder", action="store_true", help="An ally supplies permanent Sunder")
    parser.add_argument("--non-tank", action="store_true")
    parser.add_argument("--gift", type=float, default=12)
    parser.add_argument("--no-big-shot", action="store_true")
    parser.add_argument("--distinct", action="store_true")
    parser.add_argument("--require", choices=sorted(ITEMS), action="append", default=[])
    parser.add_argument("--slots", type=int, choices=(1, 2, 3), nargs="+", default=[1, 2, 3])
    parser.add_argument("--top", type=int, default=5)
    args = parser.parse_args()
    fight = Fight(args.seconds, args.armor, not args.non_tank, args.sunder,
                  args.gift, not args.no_big_shot, args.stars, carry=args.carry, ricochet=args.ricochet)
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["slots", "rank", "items", "damage", "dps", "attacks", "casts", "missiles"])
    for slots in args.slots:
        if slots < len(args.require):
            continue
        rows = rank(fight, slots, args.distinct, required=args.require)
        for place, (dps, build, result) in enumerate(rows[:args.top], 1):
            writer.writerow([slots, place, " + ".join(build), round(result.damage, 2),
                             round(dps, 2), result.attacks, result.casts, result.missiles])
