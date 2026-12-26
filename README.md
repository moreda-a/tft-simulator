# TFT simulator

Patch 19.2b snapshot from the Set 19 workbook. The importer accepts a JSON array of four row-major value ranges, in order: Calc data A24:AK118, Calc data A2:Q21, the Ionic Spark row of Comps 19 (A:CD), and Champion roster A1:G95. Run `python import_data.py ranges.json data/19.2b`. Only game data is exported. Null stats represent missing measurements.

Board reference: https://tftacademy.com/tierlist/comps/set-19-ionic-spark

## Run a fight

Python 3.10+ with no third-party packages.

```sh
python simulator.py "Guinsoo's Rageblade" "Last Whisper" "Infinity Edge" --trace
python -m unittest discover -s tests
```

The default fight uses two-star Jinx, 7 Ionic Spark, 2 Hitmaker and a single tank with 100 armor. Jinx is the Big Shot. The 7% attack-speed letters stack every four seconds. Her personalized 25% AD gift arrives at second 12. Gift order depends on relative item counts; use the Fight parameters to change it. There are no permanent consumables, augments, incoming damage, deaths, movement or crowd control. Gwen maintains burn on the target, so a second burn earns zero incremental damage. The board has no external Sunder in the default case.

The model uses star-specific unbuffed missile damage (45/68/350 physical from AD and 6/9/30 physical from AP) scaled by the respective stat modifiers. Basic attacks use 55 base AD with star multipliers. Crits use their expected value. Flail stacks and Nashor's bonus mana use expected crit procs; close build comparisons can change in a real fight. The first missile fires after 0.56 s; the remaining impacts are spread uniformly to 2.24 s. This spacing is a modeling assumption. Mana unlocks at 2.22 s. Jinx initially winds up for 16% of an attack period and needs 24% of a period after the hit before casting.

`calculator_items.json` preserves the workbook snapshot. `items.json` supplies the patch-specific offensive stats for the 35 fixed-recipe completed items. Survival-only effects have no damage value in this backline scenario. The randomized three-slot Thief's Gloves, artifacts, emblems, radiant items, and support items are outside the search.

### Mechanics references

- [Jinx stats, spell and traits](https://tft.tools/info/units/da_jinx19)
- [Attack-speed missile scaling](https://tft.ninja/sets/19/units/jinx)
- [Cast and lock durations](https://tftflow.com/champions/set19/jinx)
- [Attack and effect timings](https://tftraits.com/champions/jinx/)
- [Ionic Spark gift targeting](https://tftips.app/en/traits/19_ionicspark)
- [Patch 19.2b item stats and effects](https://www.littlebuddybot.com/en/19.2b/set/)
