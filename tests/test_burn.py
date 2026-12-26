import unittest
from dataclasses import replace

from simulator import Build, Fight, simulate


class BurnTests(unittest.TestCase):
    def test_health_and_mitigation(self):
        fight = Fight(seconds=5, tank_health=2000)
        build = Build(["Red Buff"])
        plain = simulate(build, fight)
        sturdy = simulate(build, replace(fight, tank_health=4000, tank_durability=.5))
        self.assertEqual(plain.burn_damage, 80)
        self.assertEqual(sturdy.burn_damage, 160)
        self.assertAlmostEqual(sturdy.damage-160, (plain.damage-80)*.5)
        self.assertEqual(simulate(build, replace(fight, allied_burn=True)).burn_damage, 0)

    def test_refresh_and_switch(self):
        fight = Fight(seconds=5, tank_health=2000, backline_health=1000, switch_second=2.5)
        result = simulate(Build(["Red Buff","Morellonomicon"]), fight, trace=True)
        ticks = [d for _, event, d in result.events if event == "burn"]
        self.assertEqual(ticks[:2], [20,20])
        self.assertTrue(1 <= ticks.count(10) <= 2)
        self.assertEqual(sum(ticks), result.burn_damage)
