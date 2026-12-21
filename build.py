"""Rebuild the offline report and BI exports using only Python's standard library."""
import base64, csv, json, os, re, sqlite3
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
db=sqlite3.connect(':memory:')
with sqlite3.connect('file:source/ShopEasy.sqlite?mode=ro',uri=True) as src:
    src.backup(db)
db.create_function('normalize',1,lambda x:' '.join(x.split()))
db.execute('CREATE TABLE Labels(Sentiment TEXT, Topic TEXT, Text TEXT PRIMARY KEY)')
db.executemany('INSERT INTO Labels VALUES(?,?,?)',[s.split('|') for s in Path('labels.txt').read_text().splitlines()])
db.executescript(Path('model.sql').read_text())
def rows(q):
    return db.execute(q).fetchall()
checks=[]
def check(name,actual,expected):
    if actual!=expected: raise ValueError((name,actual,expected))
    checks.append(f'PASS  {name}  {actual}')
check('Integrity',rows('pragma integrity_check'),[('ok',)])
check('Foreign keys',rows('pragma foreign_key_check'),[])
check('Raw events',rows('select count(*) from customer_journey')[0][0],4011)
check('Unique events, outcomes, purchases, unknown durations',rows('select count(distinct JourneyID),sum(Outcome),sum(Purchase),sum(Duration is null) from Events')[0],(3932,774,198,598))
check('Invalid content pairs',sum(not re.fullmatch('[0-9]+-[0-9]+',s) for s, in rows('select ViewsClicksCombined from engagement_data')),0)
check('Views, clicks, invalid formats and clicks',rows('select sum(Views),sum(Clicks),sum(Format is null or Clicks>Views) from Content')[0],(11764590,2301961,0))
check('Labels, missing labels, invalid ratings',rows('select count(distinct Phrase),sum(Sentiment is null),sum(Rating not between 1 and 5) from Feedback')[0],(22,0,0))
data={}
for table,count in dict(Events=3932,Content=4623,Feedback=1363,People=100,Items=20,Calendar=1096).items():
    cur=db.execute('SELECT * FROM '+table)
    values=cur.fetchall()
    check(table+' count',len(values),count)
    check(table+' keys',len({r[0] for r in values}),count)
    if table in ('Events','Content','Feedback'):
        check(table+' dates',rows('select count(*) from '+table+' where Date not in (select Date from Calendar) or Date is null')[0][0],0)
    with open('model/'+table+'.csv','w',newline='',encoding='utf-8') as out:
        w=csv.writer(out);w.writerow([c[0] for c in cur.description]);w.writerows(values)
data['e']=rows('select substr(Date,1,7),ProductID,CustomerID,Stage,Action,Duration,Date from Events')
data['m']=rows('select substr(Date,1,7),ProductID,Format,Views,Clicks,Likes,CampaignID,Date from Content')
data['r']=rows('select substr(Date,1,7),ProductID,Rating,Sentiment,Topic,Phrase,Date from Feedback')
data['p']=dict(rows('select ProductID,ProductName from Items'))
data['c']={i:[country,age,gender] for i,country,age,gender in rows('select CustomerID,Country,Age,Gender from People')}
Path('tests/results.txt').write_text('\n'.join(checks)+'\n')
data['map']=json.loads(Path('assets/europe.json').read_text())
data['checks']=checks
data['raw']=rows('select count(*) from customer_journey')[0][0]
data['exact']=data['raw']-rows('select count(*) from (select distinct * from customer_journey)')[0][0]
from statistics_report import analyze
data['study']=analyze(data)
Path('tests/statistics.json').write_text(json.dumps(data['study'],indent=2)+'\n')
template=Path('report.html').read_text().replace('@@CSS@@',Path('studio.css').read_text()).replace('@@JS@@',Path('studio.js').read_text()+'\n'+Path('decisions.js').read_text())
for key,val in {'DATA':json.dumps(data,separators=(',',':')).replace('</','<\\/'),'FONT':base64.b64encode(Path('assets/font.ttf').read_bytes()).decode(),'LICENSE':Path('assets/OFL.txt').read_text()}.items():
    template=template.replace('@@'+key+'@@',val)
Path('ShopEasy.html').write_text(template)
print(len(checks),'checks passed')
Path('public').mkdir(exist_ok=True)
Path('public/dashboard.html').write_text(template)
cur=db.execute(Path('analysis.sql').read_text())
with open('tests/annual.csv','w',newline='') as f:
    writer=csv.writer(f)
    writer.writerow([c[0] for c in cur.description])
    writer.writerows(cur)

# Draw the actual 36 monthly CTRs in the static portfolio preview.
def preview():
    records=rows("SELECT substr(Date,1,7),100.0*sum(Clicks)/sum(Views) FROM Content GROUP BY 1 ORDER BY 1")
    x=lambda i:48+434*i/35
    y=lambda v:210-v*6
    pts=' '.join(f'{x(i):.2f},{y(v):.2f}' for i,(_,v) in enumerate(records))
    grid=''.join(f'<path d="M48 {y(v)}H482" stroke="#d5e2f4" stroke-dasharray="4 4"/><text x="3" y="{y(v)+4}">{v}%</text>' for v in [0,10,20,30])
    years=''.join(f'<text x="{x(i)}" y="234">{m[:4]}</text>' for i,(m,_) in enumerate(records) if i%12==0)
    dots=''.join(f'<circle cx="{x(i)}" cy="{y(v)}" r="3.6" fill="white" stroke="#397bde" stroke-width="2"><title>{m} · {v:.2f}%</title></circle>' for i,(m,v) in enumerate(records))
    return f'<svg viewBox="0 0 500 244" role="img" aria-label="Monthly CTR fell from 29.3% to 2.7% over 36 months">{grid}<polygon fill="#8fc3ff40" points="48,210 {pts} 482,210"/><polyline points="{pts}" stroke="#397bde" stroke-width="3" fill="none"/>{dots}{years}</svg>'

repo='https://github.com/'+os.getenv('GITHUB_REPOSITORY','saylibhangale/shopeasy-marketing-analytics-decision-intelligence')
Path('public/index.html').write_text(Path('landing.html').read_text().replace('@@REPO@@',repo).replace('@@PLOT@@',preview()))
Path('public/font.ttf').write_bytes(Path('assets/font.ttf').read_bytes())
Path('public/OFL.txt').write_bytes(Path('assets/OFL.txt').read_bytes())
