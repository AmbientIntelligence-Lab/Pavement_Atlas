"""Recalculate the two principal agency comparisons by independent SQLite joins."""
import sqlite3, csv, math,sys,json
from pathlib import Path
P=Path(__file__).resolve().parents[1]
db=sqlite3.connect(':memory:')
db.executescript("""
create table iri (rowid integer primary key,yr integer,rd text,b integer,e integer,v real);
""")
import gzip
with gzip.open(P/'data/hpms_events.csv.gz','rt',encoding='utf8') as fp:
 for k,r in enumerate(csv.DictReader(fp),2):
    if r['dataitem']=='IRI':
        assert int(r['datayear'])==int(r['valuedate'][:4]) and r['valuetext'] in ('NA','NULL') and float(r['valuenumeric'])>0
        db.execute('insert into iri values(?,?,?,?,?,?)',(k,int(r['datayear']),r['routeid'],round(10000*float(r['beginpoint'])),round(10000*float(r['endpoint'])),float(r['valuenumeric'])))
db.executescript("""
create table route(rd text primary key,low integer,high integer);
insert into route values ('IH0010-KG',5449210,5944040),('IH0035-KG',1330360,1733870),('IH0037-KG',1189350,1431530);
create index road on iri (yr,rd,b,e);
create table tgt as select i.* from iri i join route r on r.rd=i.rd and i.b+i.e>=2*r.low and i.b+i.e<2*r.high and i.yr>2021;
create table exact as select t.*,p.v pred from tgt t join iri p on t.rd=p.rd and t.yr=p.yr+1 and t.b=p.b and t.e=p.e;
create table candidates as select t.rowid target,p.rowid source,p.v prior,(min(t.e,p.e)-max(t.b,p.b)) len from tgt t join iri p on p.rd=t.rd and p.yr=t.yr-1 and p.e>t.b and p.b<t.e;
create table allocation as select t.*,sum(prior*len)/sum(len) pred from tgt t join candidates c on c.target=t.rowid group by t.rowid having sum(len)=t.e-t.b;
""")
assert not db.execute('select 1 from iri i join iri p on p.yr=i.yr and p.rd=i.rd and p.b<i.e and p.e>i.b and i.rowid<>p.rowid limit 1').fetchall()
with (P/'results/agency_links.csv').open(encoding='utf8') as fp:
 rows={int(r['target_row']):r for r in csv.DictReader(fp)}
assert len(rows)==db.execute('select count(*) from tgt').fetchone()[0]
assert not db.execute('select 1 from exact e left join allocation a on e.rowid=a.rowid where a.rowid is null or e.pred<>a.pred limit 1').fetchall()
for nm,k in [('exact','exact'),('allocation','full')]:
 matched={key:pred for key,pred in db.execute(f'select rowid,pred from {nm}')}
 for rowid,r in rows.items():
    if rowid in matched: assert math.isclose(matched[rowid],float(r[k]),abs_tol=1e-10)
    else: assert r[k]==''
 result=db.execute(f'select count(*),avg(abs(pred-v)),avg(pred-v),sum(abs(pred-v)*(e-b))/sum(e-b) from {nm}').fetchone()
 print(k,result)
print('Both implementations matched all',len(rows),'target identities, membership and predictions.')
