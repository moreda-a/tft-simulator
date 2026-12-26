import unittest

from simulator import BOARD, Build, Fight, simulate


class JinxTests(unittest.TestCase):
    def test_board(self):
        self.assertIn("Jinx", BOARD["champions"])

    def test_first_attack(self):
        result = simulate(Build(), Fight(seconds=.2), trace=True)
        self.assertEqual(result.attacks, 1)
        self.assertAlmostEqual(result.damage, 82.5*1.32*1.1/2)

    def test_lock_and_missiles(self):
        result = simulate(Build(), trace=True)
        casts = [t for t, kind, _ in result.events if kind == "cast"]
        for t in casts:
            self.assertFalse(any(t < at < t+2.24 for at, kind, _ in result.events if kind == "attack"))
        self.assertEqual(round(sum(v for _, k, v in result.events if k != "cast")), round(result.damage))

    def test_sunder(self):
        for allies in (False, True):
            result = simulate(Build(["Last Whisper"]), Fight(allied_sunder=allies))
            self.assertGreater(result.damage, 0)

    def test_no_free_completed_cast(self):
        result = simulate(Build(), trace=True)
        first = next(t for t, kind, _ in result.events if kind == "cast")
        self.assertEqual(simulate(Build(), Fight(seconds=first+.3)).missiles, 0)
