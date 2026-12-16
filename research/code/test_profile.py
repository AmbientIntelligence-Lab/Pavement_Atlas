"""Exercise the reference graph and its counterexamples offline."""
from copy import deepcopy
from collections import Counter
from check_profile import validate,strict_load,require,gate,S

def suite():
    docs={k:strict_load(S/('example-'+k+'.json')) for k in (
        'hrp','linked','patch','dialogue','distress','forecast','maintenance')}
    tests=[]
    def check(name,doc,why=None,decision=None):
        try:
            result=validate(doc)
            v='accepted'
        except ValueError as e:v=str(e)
        require((v=='accepted')==(why is None) and (not why or why in v),'bad test '+name+' '+v)
        if decision is not None:require(result[0]['outcome']==decision,'wrong decision '+name)
        if v.startswith('schema '):v=' '.join(v.split(' ')[:2])
        tests.append(dict(test=name,expected='reject' if why else 'accept',observed=v,decision=decision or ''))
    for key,x in docs.items():
        check('reference '+key,x,decision={'linked':'pending','hrp':None}.get(key,'conditions recorded'))
    def change(k,path,v,expect,tag=None,decision=None):
        d=deepcopy(docs[k])
        node=d
        parts=path.split('.')
        for p in parts[:-1]:node=node[int(p) if p.isdigit() else p]
        node[parts[-1]]=v
        check(tag or (k+' '+path+' '+str(v)[:30]),d,expect,decision)
    for k,key,val,why in [
        ('surveys','value',None,'unrated'),('segments','end_m',998,'range'),
        ('surveys','unit','mm','unit'),('surveys','value',361,'area'),
        ('matches','segment','lane2','segment mismatch'),('matches','lag_days',1,'lag'),
        ('matches','overlap',.91,'incorrect overlap'),('captures','pose_accuracy_m',4,'position'),
        ('captures','clock',None,'time base'),('captures','release','absent','pointer'),
        ('items','derived_from',['i'],'cycle'),('sources','id','r','duplicate'),
        ('evaluations','basis',[],'schema'),('evaluations','references',['y2'],'unobserved'),
        ('items','kind','dialogue','dialogue structure'),('items','role_pattern','uua','schema'),
        ('findings','state','M','schema'),('matches','work_history','unknown','work history'),
        ('surveys','width_m',4.3,'width'),('surveys','value',float('nan'),'non-finite'),
        ('captures','available_at','2024-12-31T00:00:00Z','capture availability'),
        ('captures','support',None,'reference support')]:
        change('linked',k+'.0.'+key,val,why)
    change('linked','surveys.1.value',0,'unrated','unrated zero')
    d=deepcopy(docs['linked'])
    d['surveys'][1].update(status='observed',value=0)
    check('measured zero',d)
    change('linked','evaluations.0.tolerance.max_abs_lag_days',1,'time window')
    change('linked','evaluations.0.tolerance.min_overlap',.99,'overlap too small')
    change('linked','captures.0.support.start_m',1100,'range')
    change('linked','example',False,'synthetic evidence')
    change('distress','evaluations.0.split_units',['invented'],'schema','R7 unsupported split key')
    change('distress','evaluations.0.split_units',['capture'],'required split unit')
    change('distress','evaluations.0.linkage','na','requires linkage','R7 skipped linkage')
    change('distress','evaluations.0.independence','na','requires independence')
    change('distress','evaluations.0.references',[],'missing linking inputs','R7 missing references')
    change('distress','evaluations.0.inputs',['i1','i3'],'assigned input omitted')
    change('distress','evaluations.0.inputs',['i1','i2','i2','i3'],'schema')
    change('distress','matches.1.quality_flag','review','one accepted reference')
    change('distress','matches.2.quality_flag','reject','one accepted reference')
    change('distress','captures.2.support.segment','g1','overlapping section','R7 shared section key')
    d=deepcopy(docs['distress'])
    d['segments'][2].update(route='road1',corridor='corridor1',start_m=1090,end_m=1190)
    d['captures'][2]['support'].update(start_m=1091,end_m=1189)
    check('distinct section IDs, ten metres in common',d,'overlapping section')
    d['segments'][2].update(start_m=1100,end_m=1200)
    d['captures'][2]['support'].update(start_m=1101,end_m=1199)
    check('adjoining sections with common endpoint',d)
    d['segments'][2]['network_version']='redefined'
    check('versioned segmentation without crosswalk',d,'version or datum')
    d=deepcopy(docs['linked'])
    d['surveys'][0].update(metric='IRI',unit='m/km',value=2.0)
    check('R7 IRI for fatigue area',d,'incompatible task')
    d=deepcopy(docs['linked'])
    d['treatments']=[dict(id='work',segment='g',start='2025-04-07T00:00:00Z',end='2025-04-07T06:00:00Z',
                          action='example overlay',cost=None,currency=None,basis='s')]
    check('R7 intervening resurfacing',d,'treatment')
    d['treatments'][0].update(start='2025-04-01T00:00:00Z',end='2025-04-01T06:00:00Z')
    check('prior resurfacing',d)
    d['treatments'][0].update(start='2025-04-02T00:00:00Z')
    check('reversed work dates',d,'order')
    for field in ['capture','parent_group','sha256']:
        change('patch','items.2.'+field,docs['patch']['items'][0][field],'shared source')
    change('patch','items.1.derived_from',['i3'],'shared source','trainable derivative across tuning and test')
    for field in ['trip','vehicle','site','route','corridor','agency','section','sha256','parent_group']:
        d=deepcopy(docs['patch'])
        d['evaluations'][0]['split_units']=[field]
        if field in ['trip','vehicle','site']:
            d['captures'][2][field]=d['captures'][0][field]
        elif field in ['route','corridor','agency']:
            d['segments'][2][field]=d['segments'][0][field]
        elif field=='section':
            d['captures'][2]['support']['segment']='g1'
        else:d['items'][2][field]=d['items'][0][field]
        check('partition by '+field,d,'overlapping section' if field=='section' else 'shared')
    d=deepcopy(docs['patch'])
    unused=dict(d['items'][0],id='aux',split='unused')
    d['items'].append(unused)
    d['items'][2]['derived_from']=['aux']
    check('unused common ancestor',d,'shared source')
    change('patch','items.2.split','unused','missing partition')
    change('patch','items.0.split','unused','missing partition')
    change('dialogue','items.1.dialogue_group','dialogue3','shared source')
    change('dialogue','items.2.prompt_template','family1','shared prompt_template')
    change('dialogue','items.2.role_pattern','aua','schema')
    change('dialogue','evaluations.0.split_units',['dialogue_group'],'template protection')
    change('forecast','matches.2.origin','2026-04-07T12:00:00Z','forward time','R7 outcome before prediction')
    change('forecast','captures.2.available_at','2025-04-07T02:00:00Z','forward time')
    change('forecast','surveys.1.available_at','2025-05-01T00:00:00Z','tuning outcome')
    change('forecast','surveys.1.available_at','2025-04-06T12:00:00Z',None,'label available exactly at cutoff')
    change('forecast','evaluations.0.horizon_days',180,'forecast horizon')
    change('forecast','evaluations.0.information_cutoff',None,'cutoff and horizon')
    change('forecast','evaluations.0.information_cutoff','2025-04-05T00:00:00Z','wrong prediction origin')
    change('forecast','evaluations.0.tolerance.max_abs_lag_days',.5,'stale forecast')
    change('forecast','segments.2.corridor','corridor1','shared corridor')
    change('forecast','matches.1.work_history','unknown','work history')
    change('forecast','surveys.1.available_at',None,'availability')
    change('maintenance','segments.2.agency','agency1','shared agency')
    change('maintenance','evaluations.0.budget',None,'budget')
    change('maintenance','treatments',[],'treatment and cost')
    change('maintenance','treatments.0.currency',None,'currency')
    change('maintenance','treatments.0.segment','g3','treatment and cost')
    change('maintenance','surveys.1.value',2,'binary')
    change('maintenance','treatments.2.cost',None,'treatment and cost')
    for k,v,outcome in [('permission','pending','pending'),('fit','fail','blocked'),('linkage','fail','blocked'),
                        ('independence','pending','pending'),('independence','fail','blocked'),('linkage','pending','pending')]:
        change('forecast','evaluations.0.'+k,v,None,decision=outcome)
    d=deepcopy(docs['linked'])
    d['matches'][0]['work_history']='unknown'
    d['evaluations'][0].update(linkage='pending',permission='pass')
    check('unconfirmed work history recorded as pending',d,decision='pending')
    for k,outcome in [('drives','pending'),('hpms','pending'),('masks','blocked')]:
        docs[k]=strict_load(S/('example-'+k+'.json'))
        check('audited extract '+k,docs[k],decision=outcome)
    change('masks','evaluations.0.independence','pass','shared source')
    change('masks','annotations.0.release','external','bad releases')
    change('masks','annotations.0.item','absent','bad items')
    change('masks','annotations.0.basis',['not-cited'],'bad sources')
    change('masks','annotations.0.status','negative','convention')
    change('masks','annotations.0.status','missing','has content')
    change('masks','annotations.0.supersedes','a-1','incompatible annotation')
    change('masks','annotations.0.supersedes','a-0','cycle')
    d=deepcopy(docs['masks'])
    d['annotations'][0].update(status='negative',negative_rule='explicit review of the selected target')
    d['example']=True
    check('synthetic negative convention test',d,decision='blocked')
    change('hpms','surveys.0.date','2021-19','schema')
    change('hpms','surveys.0.date','2021-11',None,'another valid month',decision='pending')
    change('hpms','surveys.0.available_at','2022-09-01T00:00:00Z','instant required')
    change('hpms','evaluations.0.independence','pass','missing partition')
    change('hpms','evaluations.0.linkage','pass','linking inputs')
    change('linked','surveys.0.date','2025-04','instant required')
    change('linked','surveys.0.width_m',None,'width for fatigue area')
    change('linked','segments.0.width_m',None,'survey width unknown')
    change('linked','segments.0.lane',None,'direction and lane')
    change('linked','segments.0.direction',None,'direction and lane')
    change('forecast','segments.0.lane',None,'direction and lane')
    change('forecast','sources.0.checked','2025-04-04T00:00:00','schema')
    change('drives','captures.2.trip',docs['drives']['captures'][0]['trip'],'shared trip')
    change('drives','items.2.parent_group',docs['drives']['items'][0]['parent_group'],'shared source')
    return tests


if __name__=="__main__":
    tests=suite()
    counts=Counter(t["expected"] for t in tests)
    require(counts=={"accept":23,"reject":100},"unexpected test count")
    print("123 conformance checks passed, including 100 invalid controls.")
