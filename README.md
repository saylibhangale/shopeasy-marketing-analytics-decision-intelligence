# ShopEasy | Marketing Analytics & Decision Intelligence

[View case study](https://saylibhangale.github.io/shopeasy-marketing-analytics-decision-intelligence/) · [Explore dashboard](https://saylibhangale.github.io/shopeasy-marketing-analytics-decision-intelligence/dashboard.html) · [Automated checks](https://github.com/saylibhangale/shopeasy-marketing-analytics-decision-intelligence/actions)

**Clicks fell 84.6% from 2024 to 2025.** All twelve months had a lower click-through rate than the matching month in 2024. Checkout completion increased in seven months and fell in five. Investigate tracking and distribution across formats before redesigning checkout.

Where did engagement weaken, and which checkouts deserve a closer look? This interactive retail case study covers 20 sports products, 100 customers and 36 months from 2023 to 2025.

Open ShopEasy.html in a browser. The report works offline and includes its own DM Sans font. Choose a year or product, then move between Overview, Journey, Marketing, Customers, Sentiment, Products and Decisions. Click a product name to investigate checkout outcomes. Export CSV downloads the monthly numbers for the current selection.

## Findings and decisions

| Year | Views | Clicks | CTR | Purchase events | Checkout outcomes | Completion |
|---|---:|---:|---:|---:|---:|---:|
| 2023 | 6,375,723 | 1,604,365 | 25.16% | 82 | 291 | 28.18% |
| 2024 | 3,912,088 | 604,483 | 15.45% | 57 | 239 | 23.85% |
| 2025 | 1,476,779 | 93,113 | 6.31% | 59 | 244 | 24.18% |

1. **Investigate content performance first.** Both reach and clicks per view fell. From 2024 to 2025 checkout completion moved by only 0.33 percentage points. Verify tracking consistency, then compare creative variants within the same format and placement. Use CTR as the primary measure and monitor checkout completion separately.
2. **Test clearer checkout costs.** Basketball recorded 40 drop-offs in 47 outcomes. Swim Goggles had 36 in 41. Prioritize volume alongside rate. Test earlier delivery cost disclosure against the current checkout and record payment errors. These small samples do not identify the cause.
3. **Separate price concerns from quality feedback.** The phrase praising quality while questioning price appears 122 times. Another 113 reviews question value. Test clearer product comparisons before offering broad discounts. Repeated templates limit generalization to real reviews.
4. **Track repeat buying over equal periods.** 54 of 81 buyers purchased at least twice across three years. Use comparable follow-up windows before comparing yearly cohorts. A second purchase in the same month counts toward frequency but not later-month return activity.

The simulator holds 774 checkout outcomes fixed. A hypothetical 30% completion rate gives about 232 purchases, 34 above the recorded 198. This is a sensitivity calculation, not observed lift.

## Rebuild

Run from this directory with Python 3.10+ using only the standard library. Node.js is optional for rendering tests.

    python3 prepare.py  # only for a fresh checkout without source/ShopEasy.sqlite
    python3 build.py
    python3 -m unittest -v test_statistics
    node tests/dashboard.cjs

The source SQLite database opens read-only. The build uses an in-memory copy, validates the six modeled tables and regenerates the offline HTML, static site, CSV exports and annual analysis. The original data stays unchanged.

| File | Role |
|---|---|
| source/ShopEasy.sqlite | Working extract and initial audit inputs |
| model.sql | Event normalization, content parsing, date spine, product and customer dimensions |
| labels.txt | Auditable phrase-to-sentiment and topic mappings |
| analysis.sql | Annual totals, weighted rates and year-over-year differences using LAG |
| report.html | Dashboard template with embedded JavaScript and CSS |
| model/ and bi/ | CSV star schema, relationships and DAX definitions |
| tests/ | Build results, annual reconciliation and dashboard rendering tests |
| public/index.html | Project landing page and dashboard entry point |

For a Pages deployment use only the contents of public as the site artifact. The dashboard includes underlying educational data and anonymous customer IDs. Confirm redistribution rights before any public release. Keep the working database and CSV exports private.

## Measurement and limitations

Journey IDs represent individual actions. Normalizing case and removing repeated records retained 3,932 events from 4,011 rows. Average duration excludes 598 unknown values. The source gives no verified unit. The stage counts cannot trace a sequential session. Count purchases only among recorded checkout decisions for the completion metric.

CTR and interaction rate use sums across the selection. Content has no link to individual buyers. There is no spend or verified transaction revenue for ROI calculations. Review text uses whitespace normalization and an explicit dictionary for 22 templates. New phrases trigger validation failure. Labels are independent of star ratings.

Source data from [Ali Ahmad’s marketing analytics project](https://github.com/aliahmad-1987/DataAnalystPortfolioProject_PBI_SQL_Python_MarketingAnalytics), Episode 2 database backup, Git blob 207cac1f650fe31da71065f0df3db7e21d6d3a9d. The SQLite extract reads backup pages directly without log replay. It has passed local consistency checks but has not been reconciled with a live SQL Server restore. Customer names and email addresses were excluded.

DM Sans from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/dmsans) is included under the SIL Open Font License in assets/OFL.txt.

## Exploring the dashboard

- Select a date range to filter all three fact tables by day, including partial months. Compare uses matching dates a year earlier. All years defaults to a 2025 versus 2024 comparison when Compare is clicked. Select a point on a trend to open that whole month.
- Select a product bubble to focus the report. The matrix retains the full comparison set and scales the vertical axis to the observed range. Bubble size reflects checkout volume. Products lacking either denominator are excluded from the plot.
- Use Journey to compare recorded activities and adjust the hypothetical checkout target. Purchases also appear in checkout counts. The activity chart cannot show customer transitions without session identifiers.
- In Customers, first observed purchase within the selection defines the cohort. Hover a cell to see buyers and the denominator. A blank future period is marked with a dot.
- In Sentiment, select a ring segment or label and search customer comments. The explorer and phrase table share the sentiment filter. The search field narrows only the explorer. The campaign format filter affects the campaign table.
- Press / to search across the project. Use the expand control on a panel or switch to presentation mode and use the left and right arrow keys. Escape closes expanded panels.
- Export provides an offline executive summary, a monthly CSV and browser printing. The summary respects the date and product selection. The scenario uses the current target. The annual benchmark table always shows all three calendar years.
- The build embeds studio.js, decisions.js and studio.css in report.html and packages all required data and the font into the generated HTML. The test harness checks the rendered markup, numeric calculations and export content. Browser interactions are checked separately.

## Typography and smaller screens

Apple devices use the system typeface. Windows and other platforms use the embedded DM Sans Regular font. Dashboard headings, metric titles and table headers use 0.5px letter spacing. The same typeface rules apply to the offline executive report.

On narrow screens, tap a trend point once to see its value and again to open the month. Wide tables scroll inside their panels. Use the expand control for more room.

## Decision intelligence

Open Decisions for an executive summary, editable targets, ranked recommendations, performance alerts, contribution analysis and data quality. The report starts in light mode. The moon control changes the theme locally. Reset restores the illustrative targets and segment settings.

**How to read the time periods.** With All years selected, totals and target gaps use 2023–2025. Change analysis compares 2025 to 2024. A single year or custom range compares against the same dates one year earlier if available. There is no comparison for a range starting in 2023. Compare switches the top cards to prior-period differences.

**Planning assumptions.** The initial CTR, completion and star targets are 20%, 30% and 4/5. None is a company commitment. Adjusting a slider recalculates the gap and priority. The checkout slider is shared with Journey. For counts, round the expected count at the target to the nearest event and subtract observed events. Do not add hypothetical clicks and purchases together.

**Priority rules.** Rank by positive shortfall divided by target, with a 0.20 boost if the selected comparison shows a decline of at least two percentage points in the rate or 0.25 stars. A 20% click loss also triggers an alert. These configurable planning targets and fixed screening thresholds are judgment calls. They do not establish statistical significance.

**Change attribution.** Clicks declined by 511,370 from 2024 to 2025. Blog accounted for 133,102 fewer clicks, social media 129,111, video 128,500 and newsletter 120,657. All four fell. Check instrumentation and distribution before shifting spend. The volume contribution holds prior CTR constant. The remaining contribution applies the CTR difference to current views. Country and age views count purchase events because clicks lack customer IDs.

**Geography and activity.** The map and accessible country list filter the customer segment panel. Inactivity is measured at the end of the selection. Buyers at or above the chosen day threshold are separated first. Other buyers are classified by one, two or at least three purchases. A customer without a purchase in the selection is a separate category.

**Source.** The simplified country outlines in assets/europe.json use [Natural Earth 1:110m boundaries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson). Only the ten markets represented in the dataset are selectable.


## Statistical evidence and historical monitoring

The Decisions page includes a separate storewide panel. Choose a metric and year to see month-by-month changes and investigate flagged dates.

| Matched years | Metric | Lower months | Higher months | Tied | Median change | Adjusted p |
|---|---|---:|---:|---:|---:|---:|
| 2025 vs 2024 | CTR | 12 | 0 | 0 | −9.53 pp | 0.0020 |
| 2025 vs 2024 | Checkout | 5 | 7 | 0 | +3.28 pp | 1.0000 |
| 2024 vs 2023 | CTR | 12 | 0 | 0 | −9.42 pp | 0.0020 |
| 2024 vs 2023 | Checkout | 6 | 5 | 1 | −2.50 pp | 1.0000 |

The median monthly change gives each month equal weight. The annual rate divides the total count by its total denominator. Two-sided exact sign tests exclude ties and use a Bonferroni correction across four comparisons. Temporal dependence may violate independence. Treat the p-values as exploratory, particularly for this educational dataset.

Each anomaly screen uses the preceding twelve months. CTR uses a Theil–Sen line and three robust residual scales with a 0.5-point scale floor. Checkout uses a beta-binomial predictive model with a Jeffreys prior and a two-sided tail cutoff of 0.05. Repeated screening can yield false positives. The six signals include a November 2024 checkout low (0 purchases in 16 outcomes) and a September 2025 high (10 in 23). Check event capture before inferring changes in behavior.

## Continuous testing and deployment

The GitHub Actions workflow runs the model checks, Python statistical tests and Node rendering tests on pull requests and pushes to main. Publication requires a passing main build. The static site contains an embedded educational dataset. The original SQL Server backup, SQLite working database and generated CSV exports are excluded from the repository.

Fresh builds download the original public backup and verify its SHA-256 before extraction. A changed source stops the build. The extractor is specific to that backup. To build without a network connection, supply the original backup as ShopEasy.bak in the project root. Open public/index.html after building to view the landing page.
