# Odometer word list

Builds `data/odometer.json` (lifetime counts for ~4,250 English words).

Method: per-million frequency of word + plural in SUBTLEX-US (npm `subtlex-word-frequencies`) and wordfreq (pip `wordfreq`),
geometric mean, times ~438M lifetime words (16,000/day, Mehl et al. 2007, x 365.25 x 75). Words where the two sources differ
by more than 3.5x are dropped (v2: all word forms, build2.py + export2.py). Rounded to 2 significant figures.

Steps (scratch folder with `npm i subtlex-word-frequencies human-names`, `pip install wordfreq nltk inflect`, WordNet in ~/nltk_data,
and the LDNOOBW `en` list saved as `badwords_en.txt`; `names.json` = human-names allEn):
1. `python3 build.py`  -> cands.json (WordNet nouns, filters, estimates)
2. `python3 select.py 99999` -> sel.json (manual `remove.txt`, gerunds, plurals, British spellings)
3. keep only reviewed words: `review.txt` (hand-checked tier 1), `keep2.txt`, `name_ok.txt`, `force.txt` -> final_nouns.json
4. `python3 export.py` -> odometer.json (+ curated spoken words from `spoken.txt`, minus `drop_final.txt`)
Check: `node dev/tests/odometer.js`. UI: `dev/tests/ui/odo.js`.

`drop_final.txt` also removes film/news-inflated themes (police, war, kings, swords, hospitals…): subtitles overstate them.
Data licence: derived from wordfreq (CC BY-SA 4.0), so data/odometer.json is CC BY-SA 4.0 (credited in the help dialog).
