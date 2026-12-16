"""Check a PaveData 1.4 graph. Python >=3.10 and jsonschema[format-nongpl].

Run python code/check_profile.py file.json. Use the schema shipped with this version.
A valid graph can document a blocked or pending use. A positive state only
reports recorded conditions. It does not certify evidence, rights or fitness.
"""
from collections import defaultdict
from datetime import datetime
import json,math,sys
from pathlib import Path
from jsonschema import Draft202012Validator,FormatChecker

S=Path(__file__).resolve().parents[1]/'protocol'
SCHEMA=json.loads((S/'pavedata.schema.json').read_bytes())
Draft202012Validator.check_schema(SCHEMA)
VALIDATOR=Draft202012Validator(SCHEMA,format_checker=FormatChecker())
TARGETS={'distress':'fatigue_area','forecast':'IRI','maintenance':'inspection_priority'}
FUTURE={'forecast','maintenance'}
UNITS={'fatigue_area':'m2','IRI':'m/km','PCI':'points','pothole_count':'count','inspection_priority':'binary'}
MANDATORY={'distress':'section','forecast':'corridor','maintenance':'agency','dialogue':'dialogue_group'}
DAY=86400

def require(ok,note):
    if not ok:raise ValueError(note)

def dt(s):
    require(s is not None and len(s)>10,'instant required for timing check')
    d=datetime.fromisoformat(s.replace('Z','+00:00'))
    require(d.tzinfo is not None,'offset required')
    return d

def strict_load(p):
    def unique(pairs):
        require(len(pairs)==len(dict(pairs)),'duplicate JSON key')
        return dict(pairs)
    return json.loads(Path(p).read_bytes(),object_pairs_hook=unique)

def finite(v):
    if isinstance(v,list):
        for a in v:finite(a)
    elif isinstance(v,dict):
        for a in v.values():finite(a)
    elif isinstance(v,float):require(math.isfinite(v),'non-finite number')

def gate(identity,fit,rights,retrieval,independence,linkage,stage='benchmark',task=None):
    """Summarize recorded states. Structural evidence for a pass is checked in validate."""
    require(stage in {'inventory','reuse','benchmark','engineering'},'unknown stage')
    require(task is not None,'task required')
    values=[identity]
    if stage!='inventory':
        values.extend([fit,rights,{'complete':'pass','incomplete':'fail'}.get(retrieval,'pending')])
    if stage=='benchmark':values.append(independence)
    if stage=='engineering' or (stage=='benchmark' and (task in TARGETS or linkage!='na')):
        values.append(linkage)
    if 'fail' in values:return 'blocked'
    if any(v!='pass' for v in values):return 'pending'
    return 'conditions recorded'

def dag(links):
    checked=set()
    def visit(n,stack):
        if n in checked:return
        require(n not in stack,'lineage cycle')
        for par in links.get(n,[]):visit(par,stack|{n})
        checked.add(n)
    for i in links:visit(i,set())

def roadway(g):
    # A different version requires an explicit crosswalk before a pass.
    require(g['direction'] and g['lane'],'direction and lane required for spatial decision')
    return (g['agency'],g['network'],g['route'],g['direction'],g['lane'])

def comparable(g,h):
    return (g['network_version'],g['linear_reference'],g['crs'])==(h['network_version'],h['linear_reference'],h['crs'])

def intersects(g,h):
    if roadway(g)!=roadway(h):return False
    require(comparable(g,h),'section version or datum requires crosswalk')
    return min(g['end_m'],h['end_m'])>max(g['start_m'],h['start_m'])

def cross_partition_intervals(entries):
    # Half-open intervals. A mere common endpoint is allowed.
    by_road=defaultdict(list)
    for segment,role in entries:by_road[roadway(segment)].append((segment,role))
    for group in by_road.values():
        high={}
        for seg,role in sorted(group,key=lambda x:x[0]['start_m']):
            require(comparable(seg,group[0][0]),'section version or datum requires crosswalk')
            for other,y in high.items():
                if other!=role:require(y<=seg['start_m'],'overlapping section across partitions')
            high[role]=max(high.get(role,0),seg['end_m'])

def partition(ev,samples,get,all_items):
    roles={a['split'] for a in samples}
    require({'train','test'}<=roles and 'unused' not in roles,'missing partition or unused input')
    units=set(ev['split_units'])
    task=ev['task']
    if task in MANDATORY:
        require(MANDATORY[task] in units,'required split unit '+MANDATORY[task])
    if task=='dialogue':
        require('prompt_template' in units and any(a['kind']=='dialogue' and a['split']=='test' for a in samples),
                'dialogue inputs and template protection required')
    # Trace connected ancestors including common unused parents. Also include
    # siblings when a shared ancestor or hash bridges two declared inputs.
    groups={}
    def root(p):
        groups.setdefault(p,p)
        while groups[p]!=p:
            groups[p]=groups[groups[p]]
            p=groups[p]
        return p
    def connect(p,q):
        groups[root(p)]=root(q)
    for a in all_items:
        for k in ['parent_group','capture','sha256','dialogue_group']:
            if a[k]:connect(('item',a['id']),(k,a[k]))
        for parent in a['derived_from']:connect(('item',a['id']),('item',parent))
    seen={}
    def check(field,value,role):
        require(value,'missing split group '+field)
        key=(field,value)
        require(seen.setdefault(key,role)==role,'shared '+field+' across partitions')
    covered=[]
    for a in samples:
        role=a['split']
        check('source, derivative or digest',root(('item',a['id'])),role)
        c=get('captures',a['capture'])
        for field in sorted(units):
            if field in ['sha256','capture','parent_group','dialogue_group','prompt_template']:
                if task=='dialogue' and field in {'dialogue_group','prompt_template'} and a['kind']!='dialogue':
                    continue
                check(field,a[field],role)
            elif field in ['trip','vehicle','site']:
                check(field,c[field],role)
            elif field in ['section','corridor','agency','route']:
                require(c['support'],'missing section for split')
                g=get('segments',c['support']['segment'])
                if field=='section':covered.append((g,role))
                elif field=='agency':check(field,g['agency'],role)
                elif field=='route':check(field,(g['agency'],g['network'],g['route']),role)
                else:check(field,(g['agency'],g['corridor']),role)
            else:raise ValueError('unknown split unit')
    # A disjoint corridor or agency must also keep its recorded sections apart.
    if task in TARGETS and 'section' not in units:
        for a in samples:
            c=get('captures',a['capture'])
            require(c['support'],'missing section for split')
            covered.append((get('segments',c['support']['segment']),a['split']))
    cross_partition_intervals(covered)
    # Guard against silently omitting an assigned input in a declared release.
    listed=set(ev['inputs'])
    for a in all_items:
        if a['release'] in ev['releases'] and a['split']!='unused':
            require(a['id'] in listed,'assigned input omitted')

def survey(y,g):
    measured=y['status']=='observed'
    require((y['value'] is not None)==measured,'unrated is not zero')
    if y['available_at']:require(dt(y['available_at'])>=dt(y['date']),'survey availability')
    metric=y['metric']
    if metric not in UNITS:return
    require(y['unit']==UNITS[metric],'unexpected unit')
    if not measured:return
    v=y['value']
    require(v>=0,'negative value')
    if metric=='PCI':require(v<=100,'PCI above range')
    if metric=='inspection_priority':require(v in (0,1),'binary priority')
    if metric=='pothole_count':require(int(v)==v,'noninteger count')
    if metric=='fatigue_area':
        require(y['width_m'] is not None,'width for fatigue area')
        require(v<=y['width_m']*(g['end_m']-g['start_m']),'area exceeds surveyed area')

def linkage(ev,samples,refs,get,x):
    task=ev['task']
    require(task in TARGETS,'task has no implemented engineering target')
    tol=ev['tolerance']
    require(samples and refs and tol,'missing linking inputs')
    if task in FUTURE:
        require(ev['information_cutoff'] and ev['horizon_days'],'forecast cutoff and horizon required')
        cutoff=dt(ev['information_cutoff'])
        if task=='maintenance':require(ev['budget'],'missing decision budget')
    else:require(ev['horizon_days'] is None and ev['information_cutoff'] is None,'contemporaneous task has no horizon')
    for y in refs:
        require(y['status']=='observed','unobserved target')
        require(y['metric']==TARGETS[task],'incompatible task and survey target')
    lookup=defaultdict(list)
    inputs,targets=set(ev['inputs']),set(ev['references'])
    for m in x['matches']:
        if m['quality_flag']=='accepted' and m['item'] in inputs and m['survey'] in targets:
            lookup[m['item']].append(m)
    used=set()
    for a in samples:
        links=lookup[a['id']]
        require(len(links)==1,'expected one accepted reference per input')
        m=links[0]
        y=get('surveys',m['survey'])
        g=get('segments',y['segment'])
        used.add(y['id'])
        cap=get('captures',a['capture'])
        support=cap['support']
        require(support and support['segment']==g['id'],'capture and reference support mismatch')
        roadway(g)
        length=g['end_m']-g['start_m']
        fraction=max(0,min(support['end_m'],g['end_m'])-max(support['start_m'],g['start_m']))/length
        require(abs(m['overlap']-fraction)<1e-6,'incorrect overlap')
        require(fraction>=tol['min_overlap'],'overlap too small')
        require(cap['pose_accuracy_m'] is not None and cap['pose_accuracy_m']<=tol['max_position_error_m'],
                'position tolerance')
        require(m['work_history']=='documented','work history uncertain')
        time,observed=dt(cap['time']),dt(y['date'])
        jobs=[job for job in x['treatments'] if intersects(get('segments',job['segment']),g)]
        if task in FUTURE:
            require(m['origin'] and cap['available_at'] and y['available_at'],'missing time of origin or availability')
            origin=dt(m['origin'])
            require(time<=dt(cap['available_at'])<=origin<observed,'forward time violated')
            require(abs((observed-origin).total_seconds()/DAY-ev['horizon_days'])<1e-5,'forecast horizon')
            require((origin-time).total_seconds()/DAY<=tol['max_abs_lag_days'],'stale forecast input')
            if ev['claim']=='benchmark' and a['split'] in ['train','val']:
                require(dt(y['available_at'])<=cutoff,'training or tuning outcome unavailable at cutoff')
            else:require(origin==cutoff,'wrong prediction origin')
            if task=='maintenance':
                require(any(dt(job['end'])<=origin and job['cost'] is not None for job in jobs),
                        'missing prior treatment and cost context')
        else:
            require(m['origin'] is None,'unexpected origin')
            require(abs(m['lag_days'])<=tol['max_abs_lag_days'],'time window')
            require(g['width_m'] is not None and y['width_m'] is not None,'survey width unknown')
            require(abs(g['width_m']-y['width_m'])<1e-6,'survey width needs reconciliation')
            for job in jobs:
                require(dt(job['end'])<min(time,observed) or dt(job['start'])>max(time,observed),
                        'intervening or concurrent treatment')
    require(used==targets,'reference without an accepted input')


def validate(x):
    finite(x)
    err=next(VALIDATOR.iter_errors(x),None)
    if err:raise ValueError('schema '+err.json_path+' '+err.message[:125])
    sets={k:{i['id']:i for i in v} for k,v in x.items() if isinstance(v,list)}
    flat=[r['id'] for v in x.values() if isinstance(v,list) for r in v]
    flat.extend(c['id'] for r in x['releases'] for c in r['counts'])
    require(len(flat)==len(set(flat)),'duplicate identifier')
    def get(k,p):
        require(p in sets[k],'bad '+k+' pointer')
        return sets[k][p]
    def evidence(r):
        for s in (r['basis'] if isinstance(r['basis'],list) else [r['basis']]):get('sources',s)
    for s in x['sources']:
        dt(s['checked'])
        if not x['example']:require(s['basis']!='synthetic' and s['reviewer_role']!='simulation','synthetic evidence')
    for f in x['findings']:
        require(f['subject'] in flat,'finding subject')
        evidence(f)
        if f['supersedes'] is not None:
            a=get('findings',f['supersedes'])
            require((a['criterion'],a['subject'])==(f['criterion'],f['subject']),'scope of revision')
    dag({f['id']:[f['supersedes']] for f in x['findings'] if f['supersedes']})
    for r in x['releases']:
        for n in r['counts']:
            evidence(n)
            require(x['example'] or n['kind']!='synthetic','synthetic count')
        for parent in r['lineage']:
            get('releases',parent['parent'])
            evidence(parent)
            require(parent['parent']!=r['id'],'self link')
    dag({r['id']:[p['parent'] for p in r['lineage'] if p['relation'] in ('derives','subset','supersedes','component')] for r in x['releases']})
    for g in x['segments']:require(g['start_m']<g['end_m'],'segment range')
    for c in x['captures']:
        get('releases',c['release'])
        if c['time'] is not None:
            dt(c['time'])
            require(c['clock'],'missing time base')
        if c['available_at']:
            require(c['time'] and dt(c['available_at'])>=dt(c['time']),'capture availability')
        s=c['support']
        if s:
            g=get('segments',s['segment'])
            require(s['start_m']<s['end_m'],'capture range')
            require(s['end_m']>g['start_m'] and g['end_m']>s['start_m'],'disjoint capture support')
    for y in x['surveys']:
        evidence(y)
        if len(y['date'])!=7:dt(y['date'])
        else:datetime.fromisoformat(y['date']+'-01')
        survey(y,get('segments',y['segment']))
    for t in x['treatments']:
        get('segments',t['segment'])
        evidence(t)
        require(dt(t['start'])<=dt(t['end']),'treatment order')
        require(t['cost'] is None or t['currency'],'missing currency')
    for a in x['items']:
        require(get('captures',a['capture'])['release']==a['release'],'mixed release')
        if a['kind']=='dialogue':require(a['dialogue_group'] and a['role_pattern'] and a['prompt_template'],'dialogue structure')
        for parent in a['derived_from']:get('items',parent)
    dag({r['id']:r['derived_from'] for r in x['items']})
    # Alternative annotations can coexist. A supersession requires the same item,
    # encoding family and scheme. Changes of taxonomy require a new statement.
    for r in x.get('annotations',[]):
        evidence(r)
        get('releases',r['release'])
        get('items',r['item'])
        if r['status']=='negative':require(r['negative_rule'],'negative annotation without explicit convention')
        if r['status']=='missing':require(r['sha256'] is None,'missing annotation has content')
        if r['supersedes'] is not None:
            prev=get('annotations',r['supersedes'])
            require(all(r[k]==prev[k] for k in ('item','kind','scheme')),'incompatible annotation revision')
    dag({r['id']:[r['supersedes']] for r in x.get('annotations',[]) if r['supersedes']})
    for m in x['matches']:
        evidence(m)
        a=get('items',m['item'])
        y=get('surveys',m['survey'])
        c=get('captures',a['capture'])
        require(m['segment']==y['segment'],'segment mismatch')
        require(c['time'] and abs((dt(y['date'])-dt(c['time'])).total_seconds()/DAY-m['lag_days'])<1e-5,
                'incorrect lag')
    outcomes=[]
    for ev in x['evaluations']:
        evidence(ev)
        rel=[get('releases',k) for k in ev['releases']]
        samples=[get('items',k) for k in ev['inputs']]
        refs=[get('surveys',k) for k in ev['references']]
        require(all(a['release'] in ev['releases'] for a in samples),'input release not declared')
        task,claim=ev['task'],ev['claim']
        if claim=='engineering':require(task in TARGETS,'task has no implemented engineering target')
        if claim=='benchmark':require(ev['independence']!='na','benchmark requires independence')
        if claim=='engineering' or (claim=='benchmark' and task in TARGETS):
            require(ev['linkage']!='na','engineering target requires linkage')
        if ev['independence']=='pass':
            require(claim=='benchmark','record independent tests as benchmarks')
            partition(ev,samples,get,x['items'])
        if ev['linkage']=='pass':
            require(claim in {'benchmark','engineering'},'linkage requires an engineering use')
            linkage(ev,samples,refs,get,x)
        status=[gate(ev['identity'],ev['fit'],ev['permission'],r['retrieval'],ev['independence'],
                     ev['linkage'],claim,task) for r in rel]
        outcome='blocked' if 'blocked' in status else 'pending' if 'pending' in status else 'conditions recorded'
        outcomes.append(dict(evaluation=ev['id'],example=x['example'],outcome=outcome,
                             decisions=dict(zip(ev['releases'],status))))
    return outcomes

if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('Usage: python code/check_profile.py file.json')
    try:print(json.dumps({'structure':'valid','evaluations':validate(strict_load(sys.argv[1]))},indent=2))
    except (ValueError,OSError) as e:raise SystemExit('Invalid input: '+str(e))
