"""Compare hash partition policy across three visual tasks. No model learning."""
from analyze import D,write,save
from public_counts import visual_counts,TASKS,FOLDS
from collections import defaultdict,Counter
from itertools import combinations
import numpy as np

SEED=14911
DRAWS=1000
def f(x):return round(float(x),8)
def summarise(x,prior):
    a=np.asarray(x)
    return dict(fixed=f(prior),median=f(np.median(a)),p025=f(np.quantile(a,.025)),p975=f(np.quantile(a,.975)),
                q25=f(np.quantile(a,.25)),q75=f(np.quantile(a,.75)),minimum=f(a.min()),maximum=f(a.max()),
                below=int(np.sum(a<prior)),ties=int(np.sum(a==prior)),at_or_below=int(np.sum(a<=prior)))
def main():
    visual,roles=visual_counts()
    def assign(key):return roles[key]
    digests=sorted({r['group']for r in visual})
    position={k:i for i,k in enumerate(digests)}
    labels=sorted({r['category'] for r in visual if r['task']==TASKS[0]})
    number={k:i for i,k in enumerate(labels)}
    assert len(labels)==6
    n=len(digests)
    counts=np.zeros((n,len(labels)),dtype=np.int64)
    paths=np.zeros((n,3),dtype=np.int64)
    orig=np.zeros(len(labels),dtype=np.int64)
    sets=defaultdict(set)
    for r in visual:
        i=position[r['group']]
        sets[r['split']].add(r['group'])
        paths[i,TASKS.index(r['task'])]+=1
        if r['task']=='classification':
            j=number[r['category']]
            counts[i,j]+=1
            if r['split']=='test':orig[j]+=1
    assert np.all(counts.sum(1)>0) and np.all(orig>0)
    ref=orig/orig.sum()
    def metrics(test):
        c=counts[test].sum(0)
        comp=c/c.sum()
        return dict(groups=int(test.sum()),**{k:int(a) for k,a in zip(TASKS,paths[test].sum(0))},
                    negative_count=int(c[number['negative']]),potholes=int(c[number['pothole']]),
                    negative_share=f(comp[number['negative']]),tv=f(np.abs(ref-comp).sum()/2))
    fixed=metrics(np.array([assign(d)=='test' for d in digests]))
    rng=np.random.Generator(np.random.PCG64(SEED))
    draws=[]
    for _ in range(DRAWS):
        z=rng.random(n)
        # One draw per unique digest in lexicographic order. Every task shares its role.
        draws.append(metrics(z>=.9))
    distribution={k:summarise([d[k]for d in draws],v) for k,v in fixed.items()}
    write('partition_draws',[dict(replicate=i+1,**d)for i,d in enumerate(draws)])
    protected={'test':sets['test'],'val':sets['val']-sets['test'],
               'train':sets['train']-sets['test']-sets['val']}
    assert not any(a&b for a,b in combinations(protected.values(),2))
    assert set.union(*protected.values())==set(digests)
    keep=[]
    for t in TASKS:
        for part in FOLDS:
            a=[r for r in visual if r['task']==t and r['split']==part]
            b=[r for r in a if r['group'] in protected[part]]
            c=[r for r in a if part=='test' or r['group'] not in protected['test']]
            keep.append(dict(task=t,role=part,original=len(a),protect_test_only=len(c),
                             disjoint_all=len(b),lost=len(a)-len(b),retained_percent=f(100*len(b)/len(a))))
    write('protected_roles',keep)
    rules=[]
    for scenario in ['supplied','own_train_filtered','all_train_filtered','all_train_val_filtered','grouped_test']:
        own={r['group']for r in visual if r['task']==TASKS[0] and r['split']=='train'}
        skip={'supplied':set(),'own_train_filtered':own,'all_train_filtered':sets['train'],
              'all_train_val_filtered':sets['train']|sets['val'],'grouped_test':set()}[scenario]
        chosen=[r for r in visual if r['task']==TASKS[0] and r['group'] not in skip and
                (assign(r['group']) if scenario=='grouped_test' else r['split'])=='test']
        c=Counter(r['category'] for r in chosen)
        assert sorted(c)==labels
        neg=c['negative'];m=len(chosen);p=neg/m
        rules.append(dict(policy=scenario,n=m,negative=neg,pothole=c['pothole'],accuracy=f(p),
                          balanced_accuracy=f(1/len(labels)),macro_f1=f(2*p/(1+p)/len(labels)),
                          tv=f(sum(abs(c[k]/m-ref[number[k]])for k in labels)/2)))
    write('invariant_rule',rules)
    save('partition_sensitivity',dict(replicates=DRAWS,rng='PCG64',seed=SEED,distribution=distribution,
        protected_digests={k:len(v)for k,v in protected.items()},across_roles=0,decisions=keep,rule=rules))
    print(DRAWS,'grouped draws,',len(digests),'digests')
if __name__=='__main__':main()
