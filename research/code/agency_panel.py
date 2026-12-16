"""Reproducible reporting-interval linkage on the bounded FHWA extract.
No survey-level inference or lane matching. Uses the protocol in agency_design.md.
"""
import gzip,hashlib,json,csv
from collections import Counter,defaultdict
from decimal import Decimal as Dec
from statistics import mean,median
from pathlib import Path
from datetime import datetime
from bisect import bisect_right
from agency_fetch import windows
from analyze import read,write,save,D,hist,quant

scale=10000
def mp(s):
    n=Dec(s)*scale
    assert int(n)==n
    return int(n)
windows_i={k:(mp(b),mp(e)) for k,(b,e) in windows.items()}
to_si=.0254/1.609344
thresholds=[100,95,90,75,50]
rules=['exact','iou95','iou90','iou75','iou50','full']
def f(x):return round(x,7)
def inside(r):
    left,right=windows_i[r['route']]
    return 2*left<=r['b']+r['e']<2*right

def load():
    src=json.loads((D/'hpms_sources.json').read_bytes())
    # Compare parsed rows too, because some transport systems normalize line endings.
    raw=gzip.decompress((D/'hpms_events.csv.gz').read_bytes())
    assert hashlib.sha256(raw.replace(b'\r\n',b'\n')).hexdigest()==src['event_file_sha256']
    events=read('hpms_events')
    assert len(events)==sum(d['rows'] for d in src['views'][1:])
    pools=defaultdict(list)
    for k,r in enumerate(events,2):
        key=r['routeid']
        b,e=mp(r['beginpoint']),mp(r['endpoint'])
        yr=int(r['datayear'])
        assert r['stateid']=='48' and r['natroute_id']=='N_48_'+key and key in windows
        assert e-b==mp(r['sectionlength'])
        kind=r['dataitem']
        month=r['valuedate'][:7]
        m=datetime.strptime(month,'%Y-%m') if month else None
        exception=r['valuetext'].strip().upper() not in ('','NA','NULL')
        val=Dec(r['valuenumeric']) if r['valuenumeric'] else None
        if kind=='IRI' and val is not None:assert int(val)==val
        skip=''
        if e<=b:skip='length'
        elif kind=='IRI':
            if exception:skip='flagged'
            elif val is None or val<=0:skip='missing_or_nonpositive'
            elif not m or m.year!=yr:skip='missing_or_off_year'
        else:assert kind=='YEAR_LAST_IMPROVEMENT'
        entry=dict(row=k,b=b,e=e,route=key,yr=yr,kind=kind,month=month,
                   month_id=(m.year*12+m.month) if m else None,
                   work=(m.year if m and 1900<=m.year<=yr else None),
                   iri=int(val) if val is not None else None,exclude=skip)
        pools[yr,key,kind].append(entry)
    for key,rows in pools.items():
        rows.sort(key=lambda a:(a['b'],a['e'],a['row']))
        for i,r in enumerate(rows):
            for p in rows[i+1:]:
                if p['b']>=r['e']:break
                p['exclude']=r['exclude']='ambiguous'
    return pools

def metrics(cells,rule,restrict=None,demand_time=False):
    n=len(cells)
    length=sum(c['length_mi'] for c in cells)
    pairs=[c for c in cells if c[rule]!='' and (not restrict or restrict(c))
           and (not demand_time or c[rule+'_10_14m'])]
    k=len(pairs)
    total=sum(c['length_mi'] for c in pairs)
    usage=Counter(p for c in pairs for p in str(c[rule+'_sources']).split('|'))
    row=dict(rule=rule,eligible=n,matched=k,coverage=f(100*k/n),eligible_mi=f(length),matched_mi=f(total),
             length_coverage=f(100*total/length),source_rows=len(usage),reused_rows=sum(q>1 for q in usage.values()),
             links=sum(usage.values()),mae_ipm=None,bias_ipm=None,median_ae_ipm=None,p90_ae_ipm=None,
             length_mae_ipm=None,mae_m_km=None,bias_m_km=None,reference_median_mae_ipm=None)
    if k:
        err=[c[rule]-c['iri'] for c in pairs]
        ab=[abs(x) for x in err]
        med=[abs(c['prior_route_median']-c['iri']) for c in pairs]
        row.update(mae_ipm=f(mean(ab)),bias_ipm=f(mean(err)),median_ae_ipm=f(median(ab)),
                   p90_ae_ipm=quant(ab,.9),length_mae_ipm=f(sum(e*c['length_mi'] for e,c in zip(ab,pairs))/total),
                   mae_m_km=f(to_si*mean(ab)),bias_m_km=f(to_si*mean(err)),reference_median_mae_ipm=f(mean(med)))
    return row

def overlap(rows,endpoints,target):
    for p in rows[bisect_right(endpoints,target['b']):]:
        if p['b']>=target['e']:break
        d=min(target['e'],p['e'])-max(target['b'],p['b'])
        if d>0:yield p,d

def build():
    pools=load()
    quality=[]
    for (yr,route,kind),a in sorted(pools.items()):
        quality.append(dict(year=yr,route=route,kind=kind,rows=len(a),
                            midpoint_in_window=sum(inside(q) for q in a),excluded=sum(bool(q['exclude']) for q in a),
                            invalid_improvement_year=sum(q['work'] is None for q in a) if kind!='IRI' else 0))
    cells=[]
    def series(yr,route,kind='IRI'):
        a=[p for p in pools[yr,route,kind] if not p['exclude']]
        assert all(p['e']<=q['b'] for p,q in zip(a,a[1:]))
        return a,[p['e'] for p in a]
    for year in (2022,2023,2024):
        for route in windows:
            now=series(year,route)[0]
            past,ends=series(year-1,route)
            jobs,wends=series(year,route,'YEAR_LAST_IMPROVEMENT')
            typical=median(p['iri'] for p in past if inside(p))
            for t in now:
                if not inside(t):continue
                possible=list(overlap(past,ends,t))
                length=t['e']-t['b']
                covered=sum(d for p,d in possible)
                assert covered<=length
                # Rational comparisons at thresholds, including exact ties.
                from fractions import Fraction
                ratios=[Fraction(d,length+p['e']-p['b']-d) for p,d in possible]
                best=max(ratios,default=Fraction(0))
                chosen=[pair for pair,z in zip(possible,ratios) if z==best]
                jobs_here=list(overlap(jobs,wends,t))
                years={p['work'] for p,d in jobs_here}
                valid_job=sum(d for p,d in jobs_here)==length and len(years)==1 and None not in years
                yr=next(iter(years)) if valid_job else ''
                stratum='unknown' if yr=='' else 'either survey year' if yr>=year-1 else 'earlier year on file'
                cell=dict(target_row=t['row'],route=route,year=year,month=t['month'],
                          from_mi=t['b']/scale,to_mi=t['e']/scale,length_mi=length/scale,
                          iri=t['iri'],prior_route_median=typical,prior_covered=f(covered/length),
                          max_iou=f(float(best)),tied_best=int(len(chosen)>1),work_year=yr,history=stratum)
                for rule in rules:
                    if rule=='full':sources=possible if covered==length else []
                    else:
                        th=100 if rule=='exact' else int(rule[3:])
                        sources=chosen if len(chosen)==1 and 100*best>=th else []
                    value=sum(p['iri']*d for p,d in sources)/sum(d for p,d in sources) if sources else ''
                    gaps=[t['month_id']-p['month_id'] for p,d in sources]
                    assert all(g>0 for g in gaps)
                    cell[rule]=value
                    cell[rule+'_sources']='|'.join(str(p['row']) for p,d in sources)
                    cell[rule+'_10_14m']=int(all(10<=g<=14 for g in gaps)) if sources else ''
                    if rule=='full':
                        cell['min_gap']=min(gaps,default='')
                        cell['max_gap']=max(gaps,default='')
                if cell['exact']!='':
                    assert all(cell[r]==cell['exact'] for r in rules)
                cells.append(cell)
    cohorts=[('pooled',cells)]
    for yr in (2022,2023,2024):
        block=[c for c in cells if c['year']==yr]
        cohorts.append((str(yr),block))
        for route in windows:cohorts.append((str(yr)+' '+route,[c for c in block if c['route']==route]))
    for route in windows:
        cohorts.append((route,[c for c in cells if c['route']==route]))
        cohorts.append(('exclude '+route,[c for c in cells if c['route']!=route]))
    stats=[]
    for label,a in cohorts:
        for rule in rules:
            stats.append(dict(cohort=label,subset='all',**metrics(a,rule)))
            stats.append(dict(cohort=label,subset='10–14 months',**metrics(a,rule,demand_time=True)))
        stats.append(dict(cohort=label,subset='additional over exact',**metrics(a,'full',lambda c:c['exact']=='')))
        stats.append(dict(cohort=label,subset='common with exact',**metrics(a,'full',lambda c:c['exact']!='')))
        stats.append(dict(cohort=label,subset='additional over exact',**metrics(a,'iou95',lambda c:c['exact']=='')))
    gaps=[c for c in cells if c['full']!='']
    report=dict(events=sum(q['rows'] for q in quality),IRI=sum(q['rows'] for q in quality if q['kind']=='IRI'),
         invalid_work=sum(q['invalid_improvement_year']for q in quality),target_history=hist(c['history'] for c in cells),
         window_count=len(cells),excluded=sum(q['excluded']for q in quality),
         tied_best=sum(c['tied_best'] for c in cells),overlapping_prior=hist(len(str(c['full_sources']).split('|')) for c in gaps),
         full_min_gap_months=min(c['min_gap']for c in gaps),full_max_gap_months=max(c['max_gap']for c in gaps),
         common=hist('yes' if c['exact']!='' else 'no' for c in gaps),
         weighted_multi_months=sum(c['min_gap']!=c['max_gap'] for c in gaps),
         pooled=stats[:15])
    write('agency_audit',quality)
    write('agency_links',cells)
    write('agency_sensitivity',stats)
    save('agency',report)
    print(report['events'],'events.',len(cells),'eligible targets.')
if __name__=='__main__':build()
