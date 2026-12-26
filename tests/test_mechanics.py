import unittest

from simulator import Build, Fight, simulate


class MechanicsTests(unittest.TestCase):
    def test_first_volley(self):
        events = simulate(Build(), trace=True).events
        first = next(i for i, e in enumerate(events) if e[1] == "cast")
        self.assertEqual(first, 6)
        start, _, shots = events[first]
        self.assertAlmostEqual(start, 6.570, places=3)
        self.assertEqual(shots, 16)
        self.assertAlmostEqual(events[first+1][0]-start, .56)
        self.assertAlmostEqual(events[first+16][0]-start, 2.24)

    def test_gift_is_a_single_ad_grant(self):
        events = simulate(Build(), Fight(seconds=30, gift_second=4), trace=True).events
        for time, event, damage in events:
            if event == "attack":
                expected = 82.5*(1.32 + .25*(time >= 4))*1.1/2
                self.assertAlmostEqual(damage, expected, places=3)

    def test_precision_and_mitigation(self):
        for count, expected_crit in [(0, 1), (1, 1+.60*.4), (2, 1+.95*.5)]:
            build = Build(["Infinity Edge"]*count)
            for sunder, resistance in [(False, 100), (True, 70)]:
                events = simulate(build, Fight(allied_sunder=sunder, gift_second=60), True).events
                missile = next(d for _, k, d in events if k == "missile")
                raw = 68*(1.32+.35*count)+9
                self.assertAlmostEqual(missile, raw*expected_crit*100/(100+resistance), places=3)
