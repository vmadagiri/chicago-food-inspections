# 🍽️ Beyond the Fail Rate

**Exploring the story behind Chicago's food inspection statistics.**

[![Live Dashboard](https://img.shields.io/badge/Explore-Live_Dashboard-2E7D32?style=for-the-badge)](https://vmadagiri.github.io/chicago-food-inspections/)
![D3.js](https://img.shields.io/badge/D3.js-F9A03C?style=for-the-badge&logo=d3.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)

## About the Project

Is a higher food inspection failure rate always a sign of poorer food safety? Not necessarily.

**Beyond the Fail Rate** is an interactive dashboard that explores Chicago's food inspection outcomes, uncovering how inspection purpose, location, facility type, and income relate to recorded failure rates.

Built for **CS 5764: Information Visualization at Virginia Tech**, this project turns real government data into an accessible, interactive data story.

### [Explore the Live Dashboard](https://vmadagiri.github.io/chicago-food-inspections/)

No downloads or installations needed. Just click and explore!

## 📊 By the Numbers

| Metric | Value |
|---|---:|
| Scored inspections | 115,790 |
| First scheduled routine visits | 57,154 |
| ZIP codes | 62 |
| Citywide routine failure rate | 24.3% |
| Median time to scored follow-up* | 7 days |
| Interactive D3 views | 5 charts + ZIP map |
| Data coverage | 2019–November 2026 |

*Follow-up statistics come from the saved analysis notebook.

A **fail** means at least one violation was recorded at that visit. It is not a measure of illness or overall safety.

## 🔍 What Can You Explore?

The sections follow the site navigation: Explore ZIPs, Inspection types, After a fail, Context, and Methodology.

| Visualization | What You'll Discover |
|---|---|
| ZIP Code Explorer | How one ZIP's first scheduled routine visits compare with Chicago's benchmark, with optional facility and risk filters |
| ZIP Map | Click a ZIP to select it; optionally highlight ZIPs worth a closer look (above, within, or below Chicago's range) |
| More About This ZIP | Complaint fail rate, re-inspection count, years above Chicago's rate, and 2019 vs. 2025–26 rates |
| Inspection Types | How failure rates differ depending on why an inspection occurred |
| Re-inspection Outcomes | What happens after a recorded inspection failure |
| Inspection Trends | Routine failure rates and inspection counts per period (2025–26 is provisional) |
| Income Analysis | How household income relates to ZIP failure rates, with the selected ZIP highlighted |

Explore all 62 ZIP codes, filter by facility type and risk level, interact with chart tooltips, examine confidence intervals, and download charts or data as PNG and CSV files.

## 💡 What We Found

- **Inspection purpose matters:** Complaint inspections have a 33.0% failure rate compared with 24.3% for first scheduled routine visits. These rates reflect why places are inspected, not how strict inspectors are.
- **Context matters:** Inspection counts and confidence intervals help explain geographic differences.
- **Follow-ups are encouraging:** 88.2% of scored first re-inspections resulted in a pass or conditional pass.
- **Correlation isn't causation:** Household income explains about 22% of ZIP-to-ZIP variation in routine failure rates (58 ZIPs), and only about 10% within restaurants. It is an association, not a cause.

## Built With

- **Python & Pandas** — Data cleaning and statistical analysis
- **D3.js** — Five interactive SVG charts and a ZIP map (no map tiles or tokens)
- **HTML, CSS & JavaScript** — Responsive dashboard and interactive features
- **Jupyter Notebook** — Exploratory data analysis
- **GitHub Pages** — Public website hosting

The dashboard runs entirely in the browser using preprocessed JSON data, with no backend required.

## 📂 Data & Methodology

Our project uses real, publicly available data from:

- [Chicago Open Data — Food Inspections](https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5)
- [Chicago Open Data — ZIP Code Boundaries](https://data.cityofchicago.org/d/unjd-c2ca)
- [Census Reporter](https://censusreporter.org/) (ACS 2024 5-year household income)

We cleaned and standardized inspection records, grouped routine inspections by ZIP code, calculated 95% confidence intervals using 1,000 license-level bootstrap resamples, and incorporated household income estimates. The dashboard export was regenerated from a City extract retrieved December 1, 2026 (inspection-date cutoff November 20, 2026).

The dashboard export and saved notebook contain slightly different inspection totals. Follow-up results use the saved notebook. Recent inspection records are provisional, and all findings are descriptive rather than causal.

The City of Chicago does not guarantee the accuracy, completeness, or timeliness of its data. This analysis is our own and does not represent the City.

For more details, explore our [Analysis Notebook](notebooks/chicago_inspections_final.ipynb) and the dashboard's Methodology section.

## 🛠️ Run Locally

```sh
python -m http.server 8000
```

Then open [localhost:8000](http://localhost:8000/). To refresh the data (needs internet access, takes a few minutes):

```sh
python -m pip install -r requirements.txt
python scripts/prepare_data.py
```

## 📁 Repository Structure

| File | Purpose |
|---|---|
| `index.html` | Dashboard layout and story |
| `styles.css` | Styling and responsive design |
| `dashboard.js` | Interactive controls and data handling |
| `charts.js` | D3 charts and ZIP map |
| `data/` | Processed dataset (`dashboard.json`) and ZIP boundaries (`chicago_zips.geojson`) |
| `notebooks/` | Statistical analysis |
| `scripts/` | Data preparation |
| `vendor/` | Bundled libraries and fonts |

## Testing

The documented validation includes 158 automated browser tests and 2,480 ZIP and filter comparisons, covering accessibility, responsive layouts, data exports, and interactive functionality. The stakeholder requirements update was checked separately with a scripted browser test.

See [TESTING.md](TESTING.md) for detailed results and limitations.


**Virginia Tech | CS 5764 — Information Visualization**

- Vaishnavi Madagiri
- Nikhitha Khasnavis
- Gayatri Kamtala

---

**Good data tells a story. Great visualization helps people understand it.**

[Explore the Dashboard](https://vmadagiri.github.io/chicago-food-inspections/) · [Analysis Notebook](notebooks/chicago_inspections_final.ipynb) · [Testing Documentation](TESTING.md)
