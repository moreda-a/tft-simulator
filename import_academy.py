"""Normalize a Set 19 Academy tier page, guide tabs and TFT Tools unit pages.

Input layout: tier.html, comp/<guide-slug>, unit/<lowercase-api-id>.
The tier HTML contains Academy's embedded /api/tierlist/comps?set=19 response.
"""
import argparse
import json
from pathlib import Path
import re

from lxml import html

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data/19.2b"


def normalized(value):
    return re.sub(r"[^a-z0-9]", "", value.lower())


def import_snapshot(source):
    tier = html.parse(str(source / "tier.html"))
    payload = json.loads(tier.xpath('//script[@data-sveltekit-fetched and contains(@data-url,"tierlist/comps")]/text()')[0])
    guides = json.loads(payload["body"])["guides"]
    listed = {a.split("/")[-1] for a in tier.xpath('//a[contains(@href,"/tierlist/comps/set-19-")]/@href')}
    roster = json.loads((DATA / "champions.json").read_text())
    names = {normalized(name): name for name in roster}
    ids = sorted({u["apiName"] for g in guides for u in g["finalComp"]})
    item_names = {normalized(i): i for i in json.loads((DATA / "items.json").read_text())}
    labels = {"TFT19_Demonvision_InfernalIdol":"Infernal Idol","TFT19_Maracas":"Maracas","TFT19_Ukelele":"Ukulele","DA_Nunu19":"Nunu & Willump","DA_Seraphine19_Indie":"Seraphine"}
    units = {}
    for index, key in enumerate(ids):
        name = labels.get(key) or names[normalized(key.replace("DA_", "").replace("19", ""))]
        entry = dict(roster.get(name, {}), name=name, icon=index, api=key)
        if name in roster:
            page = (source / "unit" / key.lower()).read_text()
            match = re.search(r'ability:"([^"]*)",desc:".*?",stats:\$R\[\d+\]=\{([^}]+)', page)
            if not match:
                raise ValueError(f"Missing ability record for {name}")
            stats = dict(pair.split(":") for pair in match[2].split(","))
            entry.update(ability=match[1], start_mana=float(stats["initialMana"]), max_mana=float(stats["mana"]), range=int(stats["range"]))
            description = re.search(r'ability:"[^"]*",desc:"(.*?)",stats:', page)[1].replace(r"\x3C", "<")
            scaling = []
            for damage_type, expression in re.findall(r"<color(physical|magic|true)>(.*?)</color\1>", description):
                coefficients = []
                for numbers, stat in re.findall(r"(\d+(?:\.\d+)?(?:/\d+(?:\.\d+)?){2,3})\s*%i:scale(\w+)%", expression):
                    coefficients.append([stat, [float(n) for n in numbers.split("/")[:3]]])
                row = dict(type=damage_type, terms=coefficients)
                if coefficients and row not in scaling:
                    scaling.append(row)
            if name == "Jax" and scaling:
                scaling[0]["terms"][0][1] = [190, 285, 450]
            entry["scaling"] = scaling
            dom = html.fromstring(page)
            traits = dom.xpath('//div[contains(@class,"absolute text-lg")]//img/@alt')
            if traits: entry["traits"] = traits
        units[key] = entry
    boards = []
    for g in guides:
        slug = g["compSlug"]
        dom = html.parse(str(source / "comp" / slug))
        tabs = [u.split("/")[-1] for u in dom.xpath('//a[contains(@class,"rounded-t-lg")]/@href')]
        board = []
        for u in g["finalComp"]:
            items = [item_names.get(normalized(k.removeprefix("DA_")), k) for k in u["items"]]
            board.append(dict(id=u["apiName"], stars=u["stars"], items=items, pos=u.get("boardIndex", 0)))
        boards.append(dict(slug=slug, title=g["title"].strip(), tier=g["tier"], style=g["style"],
                           featured=g["mainChampion"]["apiName"], units=board, tabs=tabs, listed=slug in listed,
                           grade={9:"A",10:"B",11:"C"}.get(g["sticker"]) if g["tier"]=="X" else None,
                           augment=(g.get("mainAugment") or {}).get("apiName"), updated=g["updated"][:10],
                           alternatives=[dict(id=u["apiName"],items=u["items"]) for u in g["altBuilds"]]))
    return dict(units=units, boards=boards)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    (DATA / "academy.json").write_text(json.dumps(import_snapshot(args.source), ensure_ascii=False, indent=1)+"\n")
