"""Build the standalone Jinx calculator from the current Python simulator."""
import argparse
import base64
import itertools
import json
from pathlib import Path

from simulator import ITEMS, JINX, VAYNE

ROOT = Path(__file__).resolve().parent
def build_site(output):
    items = sorted(ITEMS)
    rows = []
    for slots in (1, 2, 3):
        for indices in itertools.combinations_with_replacement(range(len(items)), slots):
            rows.append(indices)
    data = {"items": items, "rules": ITEMS, "symbols": json.loads((ROOT / "web/unit-icons.json").read_text()), "unit": JINX, "rows": rows}
    data["vayne"] = VAYNE
    for asset in ["portrait", "ability", "splash"]:
        encoded = base64.b64encode((ROOT / "web" / f"vayne-{asset}.webp").read_bytes()).decode("ascii")
        data["symbols"][f"vayne-{asset}"] = "data:image/webp;base64," + encoded
    template = (ROOT / "web/index.html").read_text().replace(
        "__COMBAT_ENGINE__", (ROOT / "web/combat.js").read_text())
    for token, asset in [("__ITEM_ICONS__", "item-icons.webp"), ("__SPLASH__", "jinx-splash.webp")]:
        encoded = base64.b64encode((ROOT / "web" / asset).read_bytes()).decode("ascii")
        template = template.replace(token, "data:image/webp;base64," + encoded)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(template.replace("__BUILD_DATA__", json.dumps(data, separators=(",", ":"))))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist/index.html")
    build_site(parser.parse_args().output)
