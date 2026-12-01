# Chicago Food Inspections

**Beyond the Fail Rate** is a static dashboard for comparing Chicago food inspection results in context. It opens with a ZIP lookup that puts one area’s first scheduled routine visits alongside Chicago’s rate using the same filters, with a clickable ZIP map for picking an area. The sections that follow explain why the reason for an inspection matters, what happened at the next visit after a failure, and how time and income add context.

**Team** · Nikhitha Khasnavis, Gayatri Kamtala, and Vaishnavi Madagiri  
**Course** · CS 5764 Information Visualization, Virginia Tech  
**GitHub Pages** · [vmadagiri.github.io/chicago-food-inspections](https://vmadagiri.github.io/chicago-food-inspections/)

## Run locally

Serve this directory over HTTP with any static file server. For example:

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). The site reads its bundled JSON and ZIP boundary GeoJSON over HTTP. GitHub Pages serves the same files from the repository root. D3 and both fonts are bundled under `vendor/`. The visitor’s browser renders the page, filters, charts, map, and exports without an API, map tiles, access tokens, build step, or Python backend.

## What the dashboard shows

Sections appear in the order of the site navigation: Explore ZIPs, Inspection types, After a fail, Context, and Methodology.

| View | How to read it |
| --- | --- |
| ZIP vs. Chicago | Select a ZIP and optionally open “Filter by facility type or risk level” to filter first scheduled routine visits. The Chicago benchmark includes the selected ZIP and uses the same facility and risk filters. The ZIP selection stays in place when no visits match. |
| More about this ZIP | Under the ZIP chart: the ZIP’s complaint-visit fail rate, re-inspection count, number of years above Chicago’s routine rate, and 2019 vs. 2025–26 routine rates. These figures cover all facility types and risk levels. Rates need at least 30 visits and years need at least 10. Any field missing from the export is hidden, and the block disappears with older exports. |
| ZIP map | Click a ZIP, or Tab into the map and press Enter, to select it. ZIPs use one neutral color by default, the selected ZIP is highlighted, and ZIPs with fewer than 30 matching visits are gray. The off-by-default “Show ZIPs worth a closer look” checkbox colors ZIPs whose 95% range is above, overlaps, or is below Chicago’s rate. ZIPs without a City boundary (60475, 60706, 60805) remain selectable from the dropdown. |
| Optional ZIP list | Search the active cohort in ZIP-code order. Each ZIP is a keyboard-operable control to its comparison. Low counts remain visible. Flags were checked for facility mix in the saved notebook; adjusting changed only 1 of 59 flags. |
| Inspection type | A compact chart of fail rates and counts across scored visits without a re-inspection label. The rates reflect why places are inspected, not how strict inspectors are. |
| First re-inspection | Read the share of scored first follow-ups ending in a pass, pass with conditions, or another Fail. The accompanying cohort details explain the 180-day eligibility window and time to follow-up. |
| Trend and counts | The top panel shows pooled routine fail rates; the bottom panel shows the number of inspections per period. Periods have different lengths, and 2025–26 is labeled provisional because late results may still post. |
| Income and routine fail rates | Compare ZIP-level income estimates and routine fail rates for ZIPs with a valid income join and at least 30 visits. Points carry small ZIP labels, the selected ZIP is outlined, and a dashed line marks the citywide rate for the chosen facility type. The caption reports R² computed from the plotted ZIPs (about 22% across all facilities and about 10% within restaurants in the current export). The solid line is a descriptive, unweighted least-squares fit. The pattern is an association, not a cause. |

Every chart carries the same definition under its caption: Fail = at least one violation recorded at that visit. It is not a measure of illness or overall safety.

All six views use D3 7.9.0 to create SVG marks from the bundled data, and the map uses `d3.geoPath` with a Mercator projection fitted to the ZIPs. Chart marks support pointer and keyboard tooltips. Tab to enter a chart and use arrows, Home, or End to move through its marks. Each view has a readable data table. The five charts each have a “Save chart ↗” print-width PNG export and a CSV download. The optional ZIP list downloads the rows matching the active filters and ZIP search.

## Dataset and provenance

| Evidence | Scope |
| --- | --- |
| Bundled dashboard export | `data/dashboard.json` was regenerated with `scripts/prepare_data.py` from a City extract retrieved December 1, 2026, using the November 20, 2026 inspection-date cutoff. It covers 115,790 scored inspections from January 2, 2019 through November 20, 2026, including 57,154 first scheduled routine visits across 62 ZIPs and a 24.32% citywide routine fail rate. It stores 33 nonempty filtered slices. The unfiltered slice is stored in the top-level ZIP summaries, which also carry the per-ZIP complaint, re-inspection, and yearly fields. |
| Saved [analysis notebook](notebooks/chicago_inspections_final.ipynb) | The notebook saved 115,552 scored inspections and 57,033 routine first visits from January 2, 2019 through November 20, 2026. Its follow-up analysis covered 24,916 eligible failures with a full 180-day window. The follow-up percentages and median time remain frozen notebook results. |
| Income join | Dashboard income uses Census Reporter’s ACS B19013 household income estimate and margin of error matched by five-digit ZIP/ZCTA. The export records the release as ACS 2024 5-year. It matches 61 of 62 routine ZIPs. The 1,227 routine visits in unmatched ZIP 60666 remain in the ZIP and citywide rates. |
| ZIP boundaries | `data/chicago_zips.geojson` comes from the City of Chicago’s [ZIP code boundaries](https://data.cityofchicago.org/d/unjd-c2ca) (dataset unjd-c2ca), with 59 ZIPs. Only the `zip` property is kept, each feature’s `id` is the ZIP, and coordinates are rounded to three decimals. |

The regenerated export matched the previously bundled export on every total, ZIP count, rate, range, flag, inspection-type, year, period, and filtered-slice figure. It adds the per-ZIP fields, a `fails` count on slice rows, and source metadata. It no longer includes the unused `income_quartiles` and `notes` keys. Chicago can revise records with inspection dates before the cutoff, so a later refresh may differ.

### Cleaning and interpretation

- The export script drops exact duplicate rows, keeps the first row for a repeated inspection ID, limits the dates and city, and requires a usable five-digit ZIP. It keeps Pass, Pass with Conditions, and Fail. It excludes unscored results and non-inspection records and groups inspection type, facility type, and risk. “Canvass” inspections are shown as scheduled routine visits.
- The saved notebook found zero exact duplicate or repeated-ID records and retained 114 possible same-license, same-day, same-type near-duplicate rows. Removing those flagged rows left the notebook’s rounded routine rate unchanged. The bundled dashboard export does not store the equivalent audit counts.
- ZIP counts are scored routine visits. Distinct licenses serve as an establishment proxy. ZIP ranges are 95% percentile bootstrap intervals based on 1,000 resamples grouped by license. Visits with missing licenses remain in the point rate but do not enter those resamples. ZIPs with fewer than 30 visits get a low-count label. Chicago’s benchmark is a point estimate. The type and period aggregates do not contain cluster-level inputs for additional intervals.
- Per-ZIP extras: `complaint_rate` uses first complaint visits; `reinspections` counts scored re-inspection visits; `years` lists routine rates for years with at least 10 visits; `years_above` counts those years in which the ZIP’s rate exceeded Chicago’s routine rate for the same year; `rate_2019` and `rate_recent` (2025–26) come with their visit counts. Rates are null below 30 visits.
- A Fail is a City result for a single scored visit. Inspection selection, changes in inspection practice, and reporting delays can influence patterns. The last four months of the study window are provisional. The next scored re-inspection describes the recorded next visit. Income is an area-level estimate about residents, with a margin of error. It does not establish a causal relationship.
- The City of Chicago does not guarantee the accuracy, completeness, or timeliness of the data, and this analysis is the team’s own rather than the City’s. The disclaimer also appears in the site footer and Methodology section. [Chicago Food Inspections](https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5) · [Census Reporter](https://censusreporter.org/)

### Optional data refresh

The source preparation script needs internet access and the packages in `requirements.txt`. Running it replaces the JSON with a new extract using the configured inspection-date window. A run takes a few minutes, mostly to download the City feed.

```sh
python -m pip install -r requirements.txt
python scripts/prepare_data.py
```

The script records the City retrieval time and the ACS release reported by Census Reporter, when available. It rejects mixed Census Reporter releases. An optional `data/acs_zip.csv` fallback requires `zip,median_income,income_moe` columns. Its release is left unspecified. Review totals, date coverage, filter slices, and source metadata before publishing a refreshed JSON. The saved follow-up figures require a separate notebook analysis to update. The ZIP boundary file is not refreshed by the script.

## Project files

- `index.html` and `styles.css` define the sections, controls, layout, and accessibility styles.
- `dashboard.js` loads the JSON and boundaries, manages ZIP selection and filters, renders accessible data tables, and handles downloads.
- `charts.js` contains the D3 renderers (five charts and the ZIP map) shared by the website and PNG exports.
- `data/dashboard.json` contains the bundled dashboard export. `data/chicago_zips.geojson` contains the simplified ZIP boundaries.
- `notebooks/` preserves the saved analysis. `scripts/` holds the optional refresh tool.
- `vendor/` contains D3 and the original font families’ assets with their licenses.
- [Testing and acceptance checklist](TESTING.md) records the validation results and open items.
