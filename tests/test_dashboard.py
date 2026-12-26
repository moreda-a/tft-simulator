from dataclasses import replace
import json
import random
import shutil
import subprocess
import unittest
from pathlib import Path

from simulator import Build, Fight, ITEMS, JINX, VAYNE, simulate


class DashboardTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node is required for browser engine parity")
    def test_browser_damage_matches_python(self):
        rng = random.Random(19)
        cases, expected = [], []
        items = list(ITEMS)
        for i in range(250):
            names = [items[i % len(items)], *rng.choices(items, k=i % 3)]
            target = rng.choice(["tank", "mixed", "backline"])
            seconds = rng.choice([1, 5, 15, 20, 30, 60, 120])
            switch = rng.randint(1, seconds)
            config = dict(target=target, seconds=seconds, switchAt=switch, stars=rng.randint(1, 3),
                          gift=rng.randint(0, 30), tankArmor=150, backArmor=40,
                          tankHP=rng.randint(1000, 7000), backHP=1530, alliedBurn=i%4==0,
                          tankDurability=0.19, backDurability=0.05,
                          bigShot=rng.choice([False, True]), sunder=rng.choice([False, True]))
            fight = Fight(seconds=seconds, armor=40 if target == "backline" else 150,
                          tank_health=config["tankHP"], backline_health=config["backHP"], allied_burn=config["alliedBurn"],
                          tank_durability=.19, backline_durability=.05, tank=target != "backline", switch_second=switch if target == "mixed" else None,
                          backline_armor=40, stars=config["stars"], gift_second=config["gift"],
                          big_shot=config["bigShot"], allied_sunder=config["sunder"])
            for carry in ["jinx", "vayne"]:
                ricochet = carry == "vayne" and i % 3 == 0
                cases.append([names, dict(config, ricochet=ricochet), carry])
                expected.append(simulate(Build(names), replace(fight, carry=carry, ricochet=ricochet)).damage / seconds)
        script = Path(__file__).resolve().parents[1].joinpath("web/combat.js").read_text()
        script += """
const [items,units,cases] = JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(cases.map(([names,f,carry]) => damagePerSecond(names,items,units[carry],f))));
"""
        results = subprocess.check_output(["node", "-e", script], text=True,
                                          input=json.dumps([ITEMS, {"jinx": JINX, "vayne": VAYNE}, cases]))
        for case, got, want in zip(cases, json.loads(results), expected):
            self.assertAlmostEqual(got, want, places=6, msg=str(case))
