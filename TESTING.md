# Testing and acceptance checklist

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
| About the Data | Met | Documents sources, window, cleaning, exclusions, duplicate policy, income joins, interpretation limits, and the City disclaimer. The refresh script records retrieval and ACS metadata for future exports. |
| Separate dashboard statistics from frozen notebook results | Met for displayed evidence | Dashboard rates and counts checked against the bundled aggregates. Follow-up statistics, duplicate sensitivity, and notebook metadata checked against saved notebook output. The dashboard’s ACS release, original download date, and row-level extract remain unavailable. |
| Chart interpretation and conclusions | Met | Each chart has a nearby reading note. A short conclusion summarizes which comparisons the evidence supports. |
| Neutral ZIP design | Met | The one-ZIP comparison is primary. The optional list is ordered by ZIP code and uses descriptive range labels. The facility-mix note is identified as a saved notebook finding. |
| Readability, responsiveness, and keyboard access | Met within tested scope | Responsive layout, native controls, chart keyboard traversal, focus styles, data tables, automated axe checks, and mobile viewport checks. |
| Chart and CSV downloads | Met | Every chart exports PNG and CSV. The ZIP list exports the active filter and search results. |
| README and existing GitHub Pages deployment | Met locally | README reflects the full preaggregated export, bundled dependencies, offline serving, and optional refresh. The relative-path site passed static HTTP tests. No Git operations or remote deployment changes were performed. |
| Review requirements and notebook | Met | Reviewed the final requirements, the earlier dashboard requirements, the attached saved notebook, and the data supply script. |
| Full stakeholder stretch scope | Needs further work | The export supports pooled routine time periods and separate notebook follow-up outcomes. Refreshed fail rates by re-inspection type, ZIP-level violation and re-inspection workload views, ZIP trends by year, and like-for-like complaint vs. routine ZIP comparisons need more detailed source data. |
| Cross-browser and assistive technology verification | Needs further work | Real devices, Safari, Firefox, and manual screen-reader testing were outside the verified scope. |

## Changed files

- `index.html` and `styles.css` update the story, chart captions, methodology, and responsive, accessible interface.
- `dashboard.js` implements filter state, matching benchmarks, chart data tables, and downloads.
- `charts.js` adds the five D3 renderers. `vendor/` bundles D3 and the two original font families with licenses. `favicon.svg` adds a matching local site icon.
- `scripts/prepare_data.py` organizes the optional preparation workflow and records available provenance for future exports.
- `README.md` describes the live project structure and data. This file records the local review.

`data/dashboard.json`, the saved notebook, `.gitignore`, and `requirements.txt` match the source archive byte-for-byte. The data JSON’s SHA-256 is `2f9307f14a91197f3f0a8274272ada7dde25c571a2a007b8ee24edf11e4309ae`.
