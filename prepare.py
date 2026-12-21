"""Prepare a clean checkout. All inputs are public educational data and the font.
Only the exact tested backup is accepted. No SQL Server processes are started.
"""
import hashlib
from pathlib import Path
from urllib.request import urlopen

for folder in ('assets','tests','source','model','public'):
    Path(folder).mkdir(exist_ok=True)
# GitHub web uploads can be flat. Also support a conventional nested checkout.
for f,folder in [('font.ttf','assets'),('OFL.txt','assets'),('europe.json','assets'),('dashboard.cjs','tests')]:
    if Path(f).exists():
        (Path(folder)/f).write_bytes(Path(f).read_bytes())
url=('https://raw.githubusercontent.com/aliahmad-1987/'
     'DataAnalystPortfolioProject_PBI_SQL_Python_MarketingAnalytics/main/'
     'Episode%202%20-%20PortfolioProject_MarketingAnalytics.bak')
if Path('ShopEasy.bak').is_file():
    d=Path('ShopEasy.bak').read_bytes()
else:
    with urlopen(url, timeout=60) as response:
        d=response.read(5951489)
if hashlib.sha256(d).hexdigest()!='dfb48ab57327c03567f37ee806a81d4f58367386548e15c15d582b20c10fb5de':
    raise ValueError('Unexpected source version. Review the upstream dataset before rebuilding.')
if Path('source/ShopEasy.sqlite').exists():
    raise SystemExit('Use a fresh checkout or run build.py with your existing extract.')
# Backup-specific page layout. Skip forwarding stubs and read each relocated row once.
import struct,collections
g=collections.defaultdict(list)
u=lambda b,i:struct.unpack_from('<H',b,i)[0]
for i in range(0,len(d)-8191,8192):
 p=d[i:i+8192]
 if p[:2]==b'\1\1' and 0<u(p,22)<800:
  g[int.from_bytes(p[24:28],'little')].append(p)
def rows(k):
 for p in g[k]:
  for j in range(1,u(p,22)+1):
   r=p[u(p,8192-j*2):]
   if r[0] in [48,50]:
    n=u(r,2);a=n+2+(u(r,n)+7)//8
    z=u(r,a);idx=[a+2+2*z]+[u(r,a+2+2*l)&32767 for l in range(z)]
    yield r,[r[i:j].decode('utf-16le','ignore' if k==41 else 'strict') for i,j in zip(idx,idx[1:])]
import sqlite3,datetime,os,hashlib
def dt(r,i):return datetime.date.fromordinal(1+int.from_bytes(r[i:i+3],'little')).isoformat()
def num(r,i):return struct.unpack_from('<d',r,i)[0]
db=sqlite3.connect(':memory:')
def table(k,name,schema,f):
 data=[f(r,v) for r,v in rows(k)]
 db.execute(f'create table {name} ({schema})')
 db.executemany('insert into '+name+' values ('+','.join('?'*len(data[0]))+')',data)
 print(name,len(data))
table(223,'geography','GeographyID integer primary key, Country text, City text',lambda r,v:(r[4],*v))
table(222,'customers','CustomerID integer primary key, Gender text, Age integer, GeographyID integer references geography',lambda r,v:(r[4],v[2],r[5],r[6]))
table(225,'products','ProductID integer primary key, ProductName text, Category text, Price real',lambda r,v:(r[4],v[0],v[1],num(r,5)))
table(226,'customer_journey','JourneyID integer, CustomerID integer references customers, ProductID integer references products, VisitDate text, Stage text, Action text, Duration real',lambda r,v:(u(r,4),r[6],r[7],dt(r,8),*v[:2],None if r[21]&64 else num(r,11)))
table(227,'customer_reviews','ReviewID integer primary key, CustomerID integer references customers, ProductID integer references products, ReviewDate text, Rating integer, ReviewText text',lambda r,v:(u(r,4),r[6],r[7],dt(r,8),r[11],v[0]))
table(228,'engagement_data','EngagementID integer primary key, ContentID integer, ContentType text, Likes integer, EngagementDate text, CampaignID integer, ProductID integer references products, ViewsClicksCombined text',lambda r,v:(u(r,4),r[6],v[0],u(r,11),dt(r,13),r[16],r[17],v[1]))
assert not db.execute('pragma foreign_key_check').fetchall()
assert all(v[1]==str(u(r,7))+'-'+str(u(r,9)) for r,v in rows(228))
db.commit()
db.execute("vacuum into 'source/ShopEasy.sqlite'")
