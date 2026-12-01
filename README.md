# 🍽️ Beyond the Fail Rate

**Exploring the story behind Chicago's food inspection statistics.**

[![Live Dashboard](https://img.shields.io/badge/Explore-Live_Dashboard-2E7D32?style=for-the-badge)](https://vmadagiri.github.io/chicago-food-inspections/)
![D3.js](https://img.shields.io/badge/D3.js-F9A03C?style=for-the-badge&logo=d3.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)

## 👋 About the Project

Is a higher food inspection failure rate always a sign of poorer food safety? Not necessarily.

**Beyond the Fail Rate** is an interactive dashboard that explores Chicago's food inspection outcomes, uncovering how inspection purpose, location, facility type, and income relate to recorded failure rates.

Built for **CS 5764: Information Visualization at Virginia Tech**, this project turns real government data into an accessible, interactive data story.

### [🚀 Explore the Live Dashboard](https://vmadagiri.github.io/chicago-food-inspections/)

No downloads or installations needed. Just click and explore!

## 📊 By the Numbers

| Metric | Value |
|---|---:|
| Scored inspections | 115,790 |
| Routine first inspections | 57,154 |
| ZIP codes | 62 |
| Citywide routine failure rate | 24.3% |
| Median time to scored follow-up* | 7 days |
| Interactive D3 visualizations | 5 |
| Data coverage | 2019–November 2026 |

*Follow-up statistics come from the saved analysis notebook.

## 🔍 What Can You Explore?

| Visualization | What You'll Discover |
|---|---|
| Inspection Types | How failure rates differ depending on why an inspection occurred |
| ZIP Code Explorer | How individual ZIP codes compare with Chicago's benchmark |
| Re-inspection Outcomes | What happens after a recorded inspection failure |
| Inspection Trends | How failure rates and inspection volumes change over time |
| Income Analysis | How household income relates to geographic inspection patterns |

Explore all 62 ZIP codes, filter by facility type and risk level, interact with chart tooltips, examine confidence intervals, and download charts or data as PNG and CSV files.

## 💡 What We Found

- **Inspection purpose matters:** Complaint inspections have a 33.0% failure rate compared with 24.3% for routine first inspections.
- **Context matters:** Inspection counts and confidence intervals help explain geographic differences.
- **Follow-ups are encouraging:** 88.2% of scored first re-inspections resulted in a pass or conditional pass.
- **Correlation isn't causation:** Household income provides additional context but does not establish the cause of inspection failures.

## 🛠️ Built With

- **Python & Pandas** — Data cleaning and statistical analysis
- **D3.js** — Five interactive SVG visualizations
- **HTML, CSS & JavaScript** — Responsive dashboard and interactive features
- **Jupyter Notebook** — Exploratory data analysis
- **GitHub Pages** — Public website hosting

The dashboard runs entirely in the browser using preprocessed JSON data, with no backend required.

## 📂 Data & Methodology

Our project uses real, publicly available data from:

- [Chicago Open Data — Food Inspections](https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5)
- [Census Reporter](https://censusreporter.org/)

We cleaned and standardized inspection records, grouped routine inspections by ZIP code, calculated 95% confidence intervals using 1,000 license-level bootstrap resamples, and incorporated household income estimates.

The dashboard export and saved notebook contain slightly different inspection totals. Follow-up results use the saved notebook, and the bundled income dataset's ACS release is unspecified. Recent inspection records are provisional, and all findings are descriptive rather than causal.

For more details, explore our [Analysis Notebook](notebooks/chicago_inspections_final.ipynb) and the dashboard's About the Data section.

## 📁 Repository Structure

| File | Purpose |
|---|---|
| `index.html` | Dashboard layout and story |
| `styles.css` | Styling and responsive design |
| `dashboard.js` | Interactive controls and data handling |
| `charts.js` | D3 visualizations |
| `data/` | Processed dataset |
| `notebooks/` | Statistical analysis |
| `scripts/` | Data preparation |
| `vendor/` | Bundled libraries and fonts |

## ✅ Testing

The documented validation includes 158 automated browser tests and 2,480 ZIP and filter comparisons, covering accessibility, responsive layouts, data exports, and interactive functionality.

See [TESTING.md](TESTING.md) for detailed results and limitations.

## 👩‍💻 Meet the Team

**Virginia Tech | CS 5764 — Information Visualization**

- [Vaishnavi Madagiri](https://github.com/vmadagiri)
- Nikhitha Khasnavis
- Gayatri Kamtala

---

**Good data tells a story. Great visualization helps people understand it.**

[Explore the Dashboard](https://vmadagiri.github.io/chicago-food-inspections/) · [Analysis Notebook](notebooks/chicago_inspections_final.ipynb) · [Testing Documentation](TESTING.md)
