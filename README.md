# Chicago Food Inspections

**Beyond the Fail Rate** is a static dashboard for comparing Chicago food inspection results in context. Its opening story explains why the reason for an inspection matters. The ZIP lookup puts one area’s routine first visits alongside Chicago’s rate using the same filters.

**Team** · Nikhitha Khasnavis, Gayatri Kamtala, and Vaishnavi Madagiri  
**Course** · CS 5764 Information Visualization, Virginia Tech  
**GitHub Pages** · [vmadagiri.github.io/chicago-food-inspections](https://vmadagiri.github.io/chicago-food-inspections/)

## Run locally

Serve this directory over HTTP with any static file server. For example:

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). The site reads its bundled JSON over HTTP. GitHub Pages serves the same files from the repository root. D3 and both fonts are bundled under `vendor/`. The visitor’s browser renders the page, filters, charts, and exports without an API, build step, or Python backend.

## What the dashboard shows

| View | How to read it |
| --- | --- |
| Inspection type | Compare fail rates and counts across scored visits without a re-inspection label. Complaint and routine visits start for different reasons. |
| ZIP vs. Chicago | Select a ZIP and optionally filter routine first visits by facility and risk. The Chicago benchmark includes the selected ZIP and uses the same facility and risk filters. The ZIP selection stays in place when no visits match. |
| Optional ZIP list | Search the active cohort in ZIP-code order. Each ZIP is a keyboard-operable control to its comparison. Low counts remain visible. |
| First re-inspection | Read the share of scored first follow-ups ending in a pass, pass with conditions, or another Fail. The accompanying cohort details explain the 180-day eligibility window and time to follow-up. |
| Trend and counts | Compare pooled routine fail rates and inspection volumes. Periods have different lengths, and the shaded final period includes provisional months. |
| Income and routine fail rates | Compare ZIP-level income estimates and routine fail rates for ZIPs with a valid income join and at least 30 visits. The optional facility selector changes the displayed cohorts. The line is a descriptive, unweighted least-squares fit across displayed ZIPs. |

Each of the five charts uses D3 7.9.0 to create SVG marks from the bundled data. Chart points support pointer and keyboard tooltips. Tab to enter a chart and use arrows, Home, or End to move through its marks. Each chart also has a readable data table, a print-width PNG export, and CSV download. The optional ZIP list downloads the rows matching the active filters and ZIP search.

## Dataset and provenance

| Evidence | Scope |
| --- | --- |
| Bundled dashboard export | `data/dashboard.json` contains the complete set of preaggregated chart and filter summaries for this dashboard. It covers 115,790 scored inspections in the study window from 2019 through the November 20, 2026 inspection-date cutoff. The export includes 57,154 routine first visits across 62 ZIPs and a 24.32% citywide routine fail rate. It stores 33 nonempty filtered slices. The unfiltered slice is stored in the top-level ZIP summaries. |
| Saved [analysis notebook](notebooks/chicago_inspections_final.ipynb) | The notebook saved 115,552 scored inspections and 57,033 routine first visits from January 2, 2019 through November 20, 2026. Its follow-up analysis covered 24,916 eligible failures with a full 180-day window. The follow-up percentages and median time remain frozen notebook results. |
| Income join | Dashboard income uses Census Reporter’s ACS B19013 household income estimate and margin of error matched by five-digit ZIP/ZCTA. The export matches 61 of 62 routine ZIPs. The 1,227 routine visits in unmatched ZIP 60666 remain in the ZIP and citywide rates. The dashboard export does not identify its ACS release. The notebook’s saved output identifies ACS 2024 five-year for that run. |

The bundled export is byte-for-byte the supplied dashboard data. Its retrieval date and original row-level extract were not included. Chicago can revise records with inspection dates before the cutoff. Exact historical reconciliation would require the raw inputs from both runs.

### Cleaning and interpretation

- The export script drops exact duplicate rows, keeps the first row for a repeated inspection ID, limits the dates and city, and requires a usable five-digit ZIP. It keeps Pass, Pass with Conditions, and Fail. It excludes unscored results and non-inspection records and groups inspection type, facility type, and risk.
- The saved notebook found zero exact duplicate or repeated-ID records and retained 114 possible same-license, same-day, same-type near-duplicate rows. Removing those flagged rows left the notebook’s rounded routine rate unchanged. The bundled dashboard export does not store the equivalent audit counts.
- ZIP counts are scored routine visits. Distinct licenses serve as an establishment proxy. ZIP ranges are 95% percentile bootstrap intervals based on 1,000 resamples grouped by license. Visits with missing licenses remain in the point rate but do not enter those resamples. ZIPs with fewer than 30 visits get a low-count label. Chicago’s benchmark is a point estimate. The type and period aggregates do not contain cluster-level inputs for additional intervals.
- A Fail is a City result for a single scored visit. Inspection selection, changes in inspection practice, and reporting delays can influence patterns. The last four months of the study window are provisional. The next scored re-inspection describes the recorded next visit. Income is an area-level estimate about residents, with a margin of error. It does not establish a causal relationship.
- The City of Chicago does not guarantee the accuracy or completeness of the data. [Chicago Food Inspections](https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5) · [Census Reporter](https://censusreporter.org/)

### Optional data refresh

The source preparation script needs internet access and the packages in `requirements.txt`. Running it replaces the JSON with a new extract using the configured inspection-date window. The current website is ready to serve with the existing export.

```sh
python -m pip install -r requirements.txt
python scripts/prepare_data.py
```

The script records the City retrieval time and the ACS release reported by Census Reporter, when available. It rejects mixed Census Reporter releases. An optional `data/acs_zip.csv` fallback requires `zip,median_income,income_moe` columns. Its release is left unspecified. Review totals, date coverage, filter slices, and source metadata before publishing a refreshed JSON. The saved follow-up figures require a separate notebook analysis to update.

## Project files

- `index.html` and `styles.css` define the story, controls, layout, and accessibility styles.
- `dashboard.js` loads the JSON, manages the filters, renders accessible data tables, and handles downloads.
- `charts.js` contains the D3 renderers shared by the website and PNG exports.
- `data/dashboard.json` contains the bundled dashboard export.
- `notebooks/` preserves the saved analysis. `scripts/` holds the optional refresh tool.
- `vendor/` contains D3 and the original font families’ assets with their licenses.
- [Testing and acceptance checklist](TESTING.md) records the validation results and open items.
