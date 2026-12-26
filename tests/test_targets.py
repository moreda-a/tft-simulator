import unittest

from simulator import Build, Fight, simulate


class TargetSwitchTests(unittest.TestCase):
    def test_switch_during_barrage(self):
        build = Build(["Giant Slayer", "Last Whisper", "Guinsoo's Rageblade"])
        def events(**settings):
            return simulate(build, Fight(**settings), trace=True).events

        tank = events(armor=150)
        back = events(armor=40, tank=False)
        hits = [t for t, kind, _ in tank if kind == "missile"]
        switch = (hits[0] + hits[1]) / 2
        mixed = events(armor=150, switch_second=switch)
        self.assertEqual([(t, k) for t, k, _ in tank], [(t, k) for t, k, _ in mixed])
        before = [e for e in mixed if e[0] < switch]
        self.assertEqual(before, tank[:len(before)])
        first = len(before)
        # New target is unsundered on its first hit, then Last Whisper applies.
        self.assertAlmostEqual(mixed[first][2], back[first][2]*128/140, places=2)
        self.assertEqual(mixed[first+1:], back[first+1:])

    def test_immediate_switch(self):
        build = Build(["Giant Slayer"])
        self.assertEqual(simulate(build, Fight(switch_second=0)).damage,
                         simulate(build, Fight(armor=40, tank=False)).damage)
