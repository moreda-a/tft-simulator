# TFT simulator

Patch 19.2b snapshot from the Set 19 workbook. The importer accepts a JSON array of four row-major value ranges, in order: Calc data A24:AK118, Calc data A2:Q21, the Ionic Spark row of Comps 19 (A:CD), and Champion roster A1:G95. Run `python import_data.py ranges.json data/19.2b`. Only game data is exported. Null stats represent missing measurements.

Board reference: https://tftacademy.com/tierlist/comps/set-19-ionic-spark
