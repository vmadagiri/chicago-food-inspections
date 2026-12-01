# Testing and acceptance checklist

## Stakeholder requirements update (December 1, 2026)

**Tested December 1, 2026** · Desktop Google Chrome in headless mode, driven over the DevTools protocol by a scripted check · `python -m http.server 8000` at the site root.

This round covers the stakeholder requirements changes: page order and navigation, compact inspection-type chart, collapsible filters, the fail definition under every chart, the City data disclaimer, plain “scheduled routine visit” wording, “Save chart ↗” labels, the trend counts panel with provisional 2025–26, the income chart changes, the clickable ZIP map, the “More about this ZIP” block, and the regenerated export. It was a targeted scripted check, not a rerun of the full suite below.

| Check | Result |
| --- | --- |
| Console and requests | Passed. No console errors or warnings, uncaught exceptions, HTTP errors, or failed requests, with both the previous and the regenerated `data/dashboard.json`. |
| Page structure | Passed. Section order is explore, story, follow-up, patterns, conclusions, methods. Navigation reads Explore ZIPs, Inspection types, After a fail, Context, Methodology. Hero metrics show “—” and fill from `data.meta`. |
| Captions and notes | Passed. Six figures each have a `.def-note` definition. The inspection-type chart renders 210 pixels tall with the “why places are inspected” caption. The ZIP list note reads “Flags were checked for facility mix; adjusting changed only 1 of 59 flags.” The disclaimer appears in the footer and Methodology. |
| Filters panel | Passed. `details.filters-panel` wraps `.extra-filters`. Switching to Restaurant updates the ZIP chart and map context; reset restores All. |
| Exports | Partly checked. All five “Save chart ↗” buttons are present and enabled after load. PNG and CSV files were not reopened in this round. |
| Trend | Passed. The counts panel and “Provisional” labels on 2025–26 render, and the table marks 2025–26 as provisional. |
| Income chart | Passed. 58 points with ZIP labels, the citywide dashed line, and the outlined selected ZIP. The caption reports about 22% R² for 58 ZIPs (all facilities) and about 10% for 57 ZIPs (restaurants). Choosing a ZIP from the dropdown or the map redraws the highlight. ZIP 60475 gets a “not plotted” note. |
| ZIP map | Passed. 59 boundaries draw with neutral fills and the highlighted selected ZIP. A click on 60614 and Enter on a focused 60657 each set `#zip-select`, retitle the ZIP chart, and keep focus on the map. The checkbox switches to above / within / below colors and legend. 60475, 60706, and 60805 have no boundary, are listed in the caption, and stay selectable. |
| More about this ZIP | Passed. Hidden with the previous export, which lacks the fields. With the regenerated export, ZIP 60617 shows five fields; fields with null values are omitted. |
| Layout | Passed at 1,280 and 390 CSS pixels: full-page screenshots reviewed, no page-level horizontal overflow. |
| Refresh script | Passed. An offline smoke test with synthetic records produced the new per-ZIP fields, including nulls below 30 visits. A live run regenerated the export; its totals, ZIPs, rates, ranges, flags, and filtered slices match the previous export. |

Not rechecked in this round: the exhaustive 2,480 ZIP–filter combinations, axe accessibility scans, the other viewport widths, PNG and CSV contents, and external links.

## Earlier release checks

The results below were recorded for the previous version, before the requirements update.

**Tested December 1, 2026** · Chrome for Testing 158.0.8127.88 with Playwright · Static HTTP at a project subpath, with third-party requests blocked during browser tests.

## Browser results

| Check | Result |
| --- | --- |
| Five charts | Passed. Verified D3-bound SVG marks, axes on the four Cartesian charts, default mark counts, keyboard and pointer tooltips, and expandable data tables. |
| ZIP, facility, and risk controls | Passed. Tested 62 ZIPs across all 40 facility–risk choices, for 2,480 comparisons. Checked city rates and counts, ZIP counts and licenses, plotted values, six empty cohorts, 1,159 no-visit ZIP states, and 689 low-count states. Checked reset, ZIP search, no search results, and keyboard activation of a ZIP from the comparison table. |
| Income facility control | Passed. Tested all eight choices, plotted ZIP counts, the no-eligible-ZIP state for Bar / liquor, and the default cohort of 58 ZIPs with 55,923 visits. |
| Exports | Passed. Opened and validated five PNGs at 1,640 pixels wide and counted records in all five chart CSVs. Tested the ZIP list CSV with the full list and a search. Checked filtered ZIP chart and CSV downloads and the outputs for a zero-visit cohort. |
| Navigation and links | Passed. Activated all internal anchors, including the skip link, and verified the local notebook served successfully. The original City, Census Reporter, and GitHub source URLs each returned HTTP 200. |
| Layout and accessibility | Passed within the tested scope. Checked 320, 390, 768, 850, 1,024, and 1,440 CSS pixels. No page-level horizontal overflow with the ZIP table open or closed. Checked the compact ZIP chart and opening on mobile and the desktop trend and income charts visually. Automated axe checks found zero WCAG 2.0/2.1 A/AA rule violations on the default desktop and mobile views. |
| Static page and console | Passed. The page loaded below a project path with no third-party runtime requests, failed requests, console errors, warnings, or uncaught JavaScript errors. |
| Optional refresh script | Passed an offline smoke test with controlled inputs. Verified deduplication and exclusions, cutoff behavior, cohort calculations, bootstrap bounds, JSON serialization, ACS release recording, and mixed-release rejection. The historical export was kept byte-for-byte and the live refresh was not run. |

## Acceptance criteria

| Requirement | Status | Evidence or remaining work |
| --- | --- | --- |
| Genuine D3 inspection-type and ZIP comparisons | Met | Both create SVGs from D3 selections, bound data, scales, and axes. The three supporting charts also render with D3. |
| Preserve the ZIP, facility, and risk controls | Met | One stable ZIP selection with 62 options, same-cohort Chicago benchmark, and explicit empty states for city and ZIP. |
| Chart titles, axes, units, legends, tooltips, counts, and uncertainty | Partially met | The charts explain units, marks, and sample sizes. ZIP intervals appear where supplied. The bundled summary lacks establishment-level inputs for new citywide, inspection-type, and period intervals. The follow-up notebook gives the eligible count and rounded scored share. It does not print the exact scored follow-up count. |
| Authored opening story | Met | Leads with the reason to use routine first visits and shows complaint and routine percentages from the bundled export before the controls. |
| About the Data | Met | The Methodology section documents sources, window, cleaning, exclusions, duplicate policy, income joins, ZIP boundaries, interpretation limits, and the City disclaimer, which also appears in the footer. The export records retrieval time and ACS 2024 5-year. |
| Separate dashboard statistics from frozen notebook results | Met for displayed evidence | Dashboard rates and counts checked against the bundled aggregates. Follow-up statistics, duplicate sensitivity, and notebook metadata checked against saved notebook output. The dashboard’s ACS release, original download date, and row-level extract remain unavailable. |
| Chart interpretation and conclusions | Met | Each chart has a nearby reading note. A short conclusion summarizes which comparisons the evidence supports. |
| Neutral ZIP design | Met | The one-ZIP comparison is primary. The optional list is ordered by ZIP code and uses descriptive range labels. The facility-mix note is identified as a saved notebook finding. |
| Readability, responsiveness, and keyboard access | Met within tested scope | Responsive layout, native controls, chart keyboard traversal, focus styles, data tables, automated axe checks, and mobile viewport checks. |
| Chart and CSV downloads | Met | Every chart exports PNG (“Save chart ↗”) and CSV. The ZIP list exports the active filter and search results. The ZIP map has a data table but no export. |
| README and existing GitHub Pages deployment | Met locally | README describes the regenerated export, ZIP boundaries, map, per-ZIP extras, bundled dependencies, offline serving, and optional refresh. Changes are committed on the `dashboard-requirements-update` branch and not pushed. |
| Review requirements and notebook | Met | Reviewed the final requirements, the earlier dashboard requirements, the attached saved notebook, and the data supply script. |
| Full stakeholder stretch scope | Partially met | The export now adds ZIP-level complaint fail rates, re-inspection counts, routine rates by year, and 2019 vs. 2025–26 rates, shown in “More about this ZIP”. Refreshed fail rates by re-inspection type, violation-level views, and complaint vs. routine comparisons within facility types still need more detailed source data. |
| Cross-browser and assistive technology verification | Needs further work | Real devices, Safari, Firefox, and manual screen-reader testing were outside the verified scope. |

## Changed files

- `index.html` and `styles.css` reorder the sections and navigation and add the filters panel, fail definitions, disclaimers, map panel, and “More about this ZIP” block.
- `dashboard.js` adds shared ZIP selection across the dropdown, table, and map, plus the map model, income R² and captions, and the per-ZIP extras.
- `charts.js` has six D3 renderers: the compact inspection-type chart, ZIP comparison, outcomes, trend with counts and provisional labels, income with labels, highlight, and citywide line, and the ZIP map.
- `scripts/prepare_data.py` adds the per-ZIP complaint, re-inspection, yearly, and 2019 / 2025–26 fields.
- `data/dashboard.json` was regenerated from a December 1, 2026 City extract. `data/chicago_zips.geojson` adds the simplified City ZIP boundaries.
- `README.md` describes the live project structure and data. This file records the local review.

The saved notebook, `.gitignore`, and `requirements.txt` are unchanged. SHA-256 of `data/dashboard.json`: `387605e1246d29e87906d6bf34bcb2f1039722236fdeb8d1fe566bcae1012f9a`. SHA-256 of `data/chicago_zips.geojson`: `b84bd1baa083cf4fc7e6b53359c50915a77c7b8e928ffa287fd668205d6a5177`.
