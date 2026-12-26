"""Import four ordered, values-only ranges from a private sheet export."""
import argparse
import json
from pathlib import Path


def write(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def migrate(ranges, output):
    champions, items, comp_rows, roster = ranges
    board = next(r for r in comp_rows if r[0] == "Ionic Spark")
    lookup = {r[0]: r for r in roster[1:]}
    keys = {1: "start_mana", 2: "max_mana", 3: "role", 6: "cast_seconds",
            8: "attack_speed", 9: "attack_damage", 10: "armor", 11: "mr",
            12: "health", 21: "timing_status", 25: "lock_seconds", 26: "release_rule"}
    records = {}
    for row in champions[1:]:
        record = {k: row[i] if len(row) > i and row[i] != "" else None
                  for i, k in keys.items()}
        unit = lookup[row[0]]
        records[row[0]] = dict(record, cost=unit[1], traits=[t for t in unit[3:6] if t])
    output.mkdir(parents=True, exist_ok=True)
    write(output / "champions.json", records)
    write(output / "calculator_items.json",
          {r[0]: dict(zip(items[0][1:], r[1:])) for r in items[1:]})
    write(output / "ionic_spark.json",
          {"name": board[0], "champions": [s.removeprefix("🔒 ") for s in board[31:56:2] if s],
           "traits": [t for t in board[56:68] if t]})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ranges", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    migrate(json.loads(args.ranges.read_text()), args.output)
