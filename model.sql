-- One recorded action per journey ID in this extract. Preserve unknown durations.
CREATE VIEW Events AS
WITH normalized AS (
 SELECT DISTINCT JourneyID,CustomerID,ProductID,VisitDate AS Date,
        upper(trim(Stage)) AS Stage,trim(Action) AS Action,Duration
 FROM customer_journey
)
SELECT *, CASE WHEN Stage='CHECKOUT' AND Action IN ('Drop-off','Purchase') THEN 1 ELSE 0 END AS Outcome,
 CASE WHEN Stage='CHECKOUT' AND Action='Purchase' THEN 1 ELSE 0 END AS Purchase
FROM normalized;
CREATE VIEW Content AS
SELECT EngagementID,ContentID,CampaignID,ProductID,EngagementDate AS Date,
 CASE lower(trim(ContentType)) WHEN 'socialmedia' THEN 'Social media'
 WHEN 'newsletter' THEN 'Newsletter' WHEN 'blog' THEN 'Blog' WHEN 'video' THEN 'Video' END AS Format,
 CAST(substr(ViewsClicksCombined,1,instr(ViewsClicksCombined,'-')-1) AS INTEGER) AS Views,
 CAST(substr(ViewsClicksCombined,instr(ViewsClicksCombined,'-')+1) AS INTEGER) AS Clicks,Likes
FROM engagement_data;
CREATE VIEW People AS
SELECT CustomerID,Age,Gender,Country,City FROM customers JOIN geography USING(GeographyID);
CREATE VIEW Items AS SELECT ProductID,ProductName,Price,Category FROM products;
CREATE VIEW Feedback AS
SELECT ReviewID,CustomerID,ProductID,ReviewDate AS Date,Rating,normalize(ReviewText) AS Phrase,
Sentiment,Topic FROM customer_reviews LEFT JOIN Labels ON normalize(ReviewText)=Labels.Text;
CREATE VIEW Calendar AS
WITH RECURSIVE days(d) AS (SELECT '2023-01-01' UNION ALL SELECT date(d,'+1 day') FROM days WHERE d<'2025-12-31')
SELECT d AS Date,substr(d,1,4) AS Year,substr(d,1,7) AS Month FROM days;
