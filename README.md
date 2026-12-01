# Chicago Food Inspections

An interactive dashboard about Chicago food inspection results, with a focus on comparing routine inspections fairly across ZIP codes.

**Team:** Nikhitha Khasnavis, Gayatri Kamtala, Vaishnavi Madagiri  
**Course:** CS 5764 Information Visualization, Virginia Tech  
**Live website (after enabling GitHub Pages):** https://vmadagiri.github.io/chicago-food-inspections/

## What the dashboard shows

- How routine, complaint and license inspection results differ
- A ZIP lookup compared against the citywide routine inspection failure rate, with inspection counts, confidence intervals, and facility/risk filters when the full dataset is generated
- What happened at the first scored re-inspection after a failure
- How routine failure rates changed from 2019 through 2026
- How income and inspection rates relate, without treating income as the cause
- A downloadable ZIP comparison table and chart image

The main metric is **first routine canvass inspections**. A failure means a violation was recorded at a visit, not that a restaurant caused illness.

## Data status — important

`data/dashboard.json` initially contains **a preview snapshot** from the saved outputs of the submitted Colab notebook: citywide results, follow-up outcomes, time periods, income quartiles, and **16 example ZIPs**. These are real, notebook-derived values, not fabricated examples. The preview is **not a complete ZIP dataset**. The website clearly identifies this.

**Before the final class demo, generate the full dataset** using the original data sources:

```bash
python -m pip install -r requirements.txt
python scripts/prepare_data.py
```

This overwrites `data/dashboard.json` with all ZIPs and automatically changes the site to full-data mode. It needs internet access to download City of Chicago food inspection records and American Community Survey income data from Census Reporter. If Census Reporter cannot be reached, the script supports a `data/acs_zip.csv` fallback with `zip,median_income,income_moe` columns.

**Reproducibility note:** The notebook's reported results were generated through **November 20, 2026**. The script fixes inspection dates to that cutoff, but the city's data portal is continuously updated and can revise older records. The Census Reporter `latest` endpoint can also shift away from the notebook's ACS 2020–2024 release. Before presenting exact comparisons, check the generated totals against the notebook (115,552 scored inspections; 57,033 routine first inspections; 24.3% routine fail rate). If totals differ, state the refreshed extract date or use the team's frozen input files. Do not silently substitute a newer income release for ACS 2020–2024.

## Quick deployment to GitHub Pages

1. Generate the full JSON using the script, if possible.
2. Upload the contents of this folder into the existing `vmadagiri/chicago-food-inspections` GitHub repository (the HTML, CSS, JavaScript, `data/`, `scripts/`, and this README should be in the repository root).
3. In GitHub go to **Settings → Pages**.
4. Set **Build and deployment** to **Deploy from a branch**.
5. Choose **main** and **/(root)**, then click **Save**.
6. Open https://vmadagiri.github.io/chicago-food-inspections/ and verify the charts, ZIP selector and CSV download.

### Running locally

From the project folder:

```bash
python -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` as a local `file://` page may block JSON loading; use the local server instead.

## Methodology

This project follows the submitted [Colab notebook](notebooks/chicago_inspections_final.ipynb) and the stakeholder analyses. The ZIP comparison uses routine canvass first inspections and excludes follow-up or complaint inspections. For each ZIP with at least 30 routine visits, the preparation script computes a 95% establishment-resampled interval (1,000 bootstrap replicates with a fixed seed of 7), accounting for repeated visits to the same establishments. ZIPs with fewer than 30 scored routine visits are visible but labeled low-count.

The 180-day follow-up restriction and re-inspection outcomes follow the final notebook's reported analysis. The last four months of 2026 are provisional because the portal does not supply a posting date. ACS income is assigned at ZIP/ZCTA level and reflects residents, not individual businesses.

## Design choices

- **One ZIP compared with Chicago:** avoids a default neighborhood shame leaderboard.
- **Counts and ranges alongside percentages:** makes low sample sizes visible.
- **Re-inspection outcomes:** adds an important follow-up story instead of treating each failure as a final verdict.
- **Separate inspection categories:** avoids drawing misleading conclusions from different types of inspections.

## Sources

- [City of Chicago Food Inspections](https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5)
- [Census Reporter](https://censusreporter.org/) (ACS 2020–2024 in the submitted notebook)

## Known limitations and next steps

- The bootstrap snapshot contains only some ZIP records; run the preparation script before calling the ZIP analysis complete.
- A ZIP code is not a Chicago neighborhood, and inspections are not a random sample of restaurants.
- The portal may revise historical inspection records; reproducibility requires a frozen extract.
- Facility/risk filters activate after generating the complete dataset. Geographic mapping remains a future enhancement.
- This website is static and can be hosted by GitHub Pages without a Python backend.
