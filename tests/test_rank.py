import unittest
from rank import rank
from simulator import Build, Fight, simulate


class RankingTests(unittest.TestCase):
    def test_combinations(self):
        pool = ["Deathblade", "Last Whisper"]
        rows = rank(Fight(), 2, pool=pool)
        self.assertEqual(len(rows), 3)
        self.assertGreaterEqual(rows[0][0], rows[1][0])
        self.assertEqual(len(rank(Fight(), 2, distinct=True, pool=pool)), 1)
        self.assertEqual(len(rank(Fight(), 2, required=["Deathblade"], pool=pool)), 2)

    def test_team_sunder_is_nonstacking(self):
        b = Build(["Last Whisper"])
        without = simulate(b, Fight()).damage
        with_ally = simulate(b, Fight(allied_sunder=True)).damage
        self.assertGreater(with_ally, without)
        self.assertLess(with_ally / without, 1.02)

    def test_fight_cutoff(self):
        b = Build(["Guinsoo's Rageblade"])
        sequence = simulate(b, trace=True)
        t = next(e[0] for e in sequence.events if e[1] == "cast")
        self.assertEqual(simulate(b, Fight(seconds=t+.55)).missiles, 0)
        self.assertEqual(simulate(b, Fight(seconds=t+.57)).missiles, 1)
