"""Post-review sensitivity to a translation of the prior linear reference."""
from agency_panel import load,inside,overlap,windows,scale,f,mean,median
from analyze import save,write,OUT
from collections import defaultdict
import csv
def simulate():
    offsets=[-500,-100,0,100,500]
    pools=load()
    cells=[]
    for yr in (2022,2023,2024):
        for route in windows:
            base=pools[yr-1,route,'IRI']
            ends=[x['e'] for x in base]
            for t in pools[yr,route,'IRI']:
                if not inside(t):continue
                row=dict(row=t['row'],iri=t['iri'],year=yr,route=route)
                for off in offsets:
                    x=dict(t,b=t['b']-off,e=t['e']-off)
                    obs=list(overlap(base,ends,x))
                    span=sum(d for p,d in obs)
                    row[off]=sum(d*p['iri'] for p,d in obs)/span if span==t['e']-t['b'] else None
                cells.append(row)
    with (OUT/'agency_links.csv').open(encoding='utf8') as fp:
        results={int(r['target_row']):r for r in csv.DictReader(fp)}
    assert len(cells)==len(results)
    strata=defaultdict(lambda:{'exact':[],'new':[]})
    for c in cells:
        r=results[c['row']]
        assert c[0]==(float(r['full']) if r['full'] else None)
        if r['full']:
            strata[c['year'],c['route']]['exact' if r['exact'] else 'new'].append(abs(c[0]-c['iri']))
    common=[c for c in cells if all(c[o]!=None for o in offsets)]
    scenarios=[]
    for off in offsets:
        a=[abs(c[off]-c['iri']) for c in common]
        scenarios.append(dict(shift_mi=off/scale,matched=sum(c[off]!=None for c in cells),common_n=len(a),
                          mae_ipm=f(mean(a)),median_ae_ipm=f(median(a)),prediction_shift_ipm=f(mean(abs(c[off]-c[0])for c in common))))
    by=[]
    for (yr,rd),vals in strata.items():
        if vals['new'] and vals['exact']:
            by.append(dict(year=yr,route=rd,n_exact=len(vals['exact']),n_new=len(vals['new']),
                           exact=f(mean(vals['exact'])),new=f(mean(vals['new'])),difference=f(mean(vals['new'])-mean(vals['exact']))))
    save('agency_stress',dict(strata=by,scenarios=scenarios))
    print('Coverage checked in',len(scenarios),'chainage scenarios.')
if __name__=='__main__':simulate()
