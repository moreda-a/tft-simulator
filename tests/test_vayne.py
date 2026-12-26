import unittest
from dataclasses import replace

from simulator import Build, Fight, simulate


class VayneTests(unittest.TestCase):
    def test_three_charges_per_cast_and_true_damage(self):
        fight = Fight(carry="vayne", ricochet=False, seconds=10, tank_health=2000, tank_durability=1)
        result = simulate(Build(), fight)
        self.assertEqual(result.casts, 1)
        self.assertAlmostEqual(result.native_true_damage, 3 * .025 * 2000)
        self.assertEqual(result.damage, result.native_true_damage)
        self.assertEqual(result.missiles, 0)

    def test_mana_resumes_after_third_empowered_attack(self):
        result = simulate(Build(), Fight(carry="vayne", seconds=30), trace=True)
        attacks = 0
        at_cast = []
        for _, event, _ in result.events:
            if event == "attack":
                attacks += 1
            elif event == "cast":
                at_cast.append(attacks)
        self.assertEqual(at_cast[:3], [5, 13, 21])

    def test_optional_trickshot_and_no_big_shot(self):
        fight = Fight(carry="vayne", ricochet=False)
        build = Build(["Deathblade"])
        base = simulate(build, fight)
        self.assertEqual(base.damage, simulate(build, replace(fight, big_shot=False, gift_second=0)).damage)
        bounced = simulate(build, Fight(carry="vayne"))
        self.assertEqual(bounced.damage, simulate(build, replace(fight, ricochet=True)).damage)
        self.assertAlmostEqual(bounced.ricochet_damage, base.damage*.22)
        self.assertAlmostEqual(bounced.damage, base.damage*1.22)
