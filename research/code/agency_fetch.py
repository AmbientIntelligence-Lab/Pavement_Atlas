"""Acquire only the specified HPMS windows, ~0.001% of each annual table.
Explicit network operation. Run python code/agency_fetch.py /path/to/new/folder
Keep the frozen analytical inputs intact. No key needed for these short queries.
"""
from pathlib import Path
from decimal import Decimal as Dec
from datetime import datetime,timezone
import json,csv,sys,hashlib,urllib.parse,urllib.request,time

views=['trfk-mhda','fsfq-kawt','8gz6-23ex','4wpf-u82y']
base='https://data.transportation.gov/resource/'
columns='datayear,stateid,routeid,beginpoint,endpoint,dataitem,sectionlength,valuenumeric,valuetext,valuedate,natroute_id'
windows={'IH0010-KG':('544.921','594.404'),'IH0035-KG':('133.036','173.387'),'IH0037-KG':('118.935','143.153')}
def collect(out):
    out=Path(out)
    out.mkdir(exist_ok=True,parents=True)
    if (out/'hpms_events.csv').exists():raise FileExistsError('Use an empty destination')
    logs=[]
    def fetch(id,**fields):
        url=base+id+'.json?'+urllib.parse.urlencode({'$'+k:v for k,v in fields.items()})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(url,timeout=60) as p:raw=p.read(3_000_001)
                break
            except OSError:
                if attempt==2:raise
                time.sleep(1+2*attempt)
        if len(raw)>3_000_000:raise ValueError('size limit')
        rows=json.loads(raw)
        if len(rows)>=fields['limit']:raise ValueError('limit reached, investigate before proceeding')
        logs.append(dict(id=id,url=url,rows=len(rows),sha256=hashlib.sha256(raw).hexdigest(),
                         checked=datetime.now(timezone.utc).isoformat(timespec='seconds')))
        (out/(id+'_response.json')).write_bytes(raw)
        return rows
    keys='route_id,route_number,facility_type,county_id,routename'
    spatial=fetch('42um-tgh5',select=keys+',min(begin_point) as b,max(end_point) as e,count(*) as n',group=keys,
                  where='stateid=48 AND county_id=29 AND f_system=1 AND route_number in (10,35,37)',
                  order='route_number,route_id,b',limit=300)
    if len(spatial)!=3 or {q['route_id']:(q['b'],q['e']) for q in spatial}!=windows:
        raise ValueError('Window definitions changed')
    cond=' OR '.join(f"(routeid='{r}' AND endpoint>{Dec(b)-Dec('.5')} AND beginpoint<{Dec(e)+Dec('.5')})" for r,(b,e) in windows.items())
    where="stateid=48 AND dataitem IN ('IRI','YEAR_LAST_IMPROVEMENT') AND ("+cond+")"
    data=[]
    for year,id in enumerate(views,2021):
        j=fetch(id,select=columns,where=where,
                order='routeid,dataitem,beginpoint,endpoint,valuedate,valuenumeric,valuetext',limit=6500)
        if not j or any(int(r['datayear'])!=year or int(r['stateid'])!=48 for r in j):
            raise ValueError('Wrong year or state')
        print(year,len(j),flush=True)
        data.extend(j)
    with (out/'hpms_events.csv').open('w',encoding='utf8',newline='') as fp:
        w=csv.DictWriter(fp,fieldnames=columns.split(','),lineterminator='\n')
        w.writeheader()
        w.writerows(data)
    log=dict(views=logs,event_file_sha256=hashlib.sha256((out/'hpms_events.csv').read_bytes()).hexdigest(),
             agency='Federal Highway Administration, Office of Highway Policy Information',
             source='HPMS Spatial All Sections 2024 and Roadway Events Data 2021–2024',
             terms='Public Domain U.S. Government per data.transportation.gov view metadata')
    (out/'hpms_sources.json').write_text(json.dumps(log,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('Provide a fresh destination, outside the frozen data.')
    collect(sys.argv[1])
