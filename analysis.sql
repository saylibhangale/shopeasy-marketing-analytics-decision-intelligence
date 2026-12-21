-- Run against the in-memory database after model.sql in build.py.
-- Summarize facts separately to avoid multiplying clicks by checkout counts.
WITH clicks_by_year AS (
 SELECT substr(Date,1,4) AS yr, SUM(Clicks) AS clicks, SUM(Views) AS views
 FROM Content GROUP BY 1
), orders_by_year AS (
 SELECT substr(Date,1,4) AS yr, SUM(Purchase) AS purchases, SUM(Outcome) AS outcomes
 FROM Events GROUP BY 1
), kpis AS (
 SELECT yr,views,clicks,100.0*clicks/NULLIF(views,0) AS ctr_pct,
        purchases,outcomes,100.0*purchases/NULLIF(outcomes,0) AS completion_pct
 FROM clicks_by_year JOIN orders_by_year USING(yr)
)
SELECT yr, views, clicks, ROUND(ctr_pct,2) AS ctr_pct,
 ROUND(ctr_pct-LAG(ctr_pct) OVER(ORDER BY yr),2) AS ctr_change_pp,
 purchases, outcomes, ROUND(completion_pct,2) AS completion_pct FROM kpis ORDER BY yr;
