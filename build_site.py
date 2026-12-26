"""Build the standalone Jinx calculator from the current Python simulator."""
import argparse
import base64
import itertools
import json
from pathlib import Path

from simulator import Build, Fight, ITEMS, simulate

ROOT = Path(__file__).resolve().parent
SCENARIOS = {
    "tank": Fight(armor=150),
    "mixed5": Fight(armor=150, switch_second=5),
    "mixed10": Fight(armor=150, switch_second=10),
    "mixed15": Fight(armor=150, switch_second=15),
    "backline": Fight(armor=40, tank=False),
}


def build_site(output):
    items = sorted(ITEMS)
    rows = []
    for slots in (1, 2, 3):
        for indices in itertools.combinations_with_replacement(range(len(items)), slots):
            build = Build([items[i] for i in indices])
            scores = [round(simulate(build, fight).damage / fight.seconds, 5)
                      for fight in SCENARIOS.values()]
            rows.append([indices, scores])
    data = {"items": items, "scenarios": list(SCENARIOS), "rows": rows}
    template = (ROOT / "web/index.html").read_text()
    for token, asset in [("__ITEM_ICONS__", "item-icons.webp"), ("__SPLASH__", "jinx-splash.webp")]:
        encoded = base64.b64encode((ROOT / "web" / asset).read_bytes()).decode("ascii")
        template = template.replace(token, "data:image/webp;base64," + encoded)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(template.replace("__BUILD_DATA__", json.dumps(data, separators=(",", ":"))))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist/index.html")
    build_site(parser.parse_args().output)
