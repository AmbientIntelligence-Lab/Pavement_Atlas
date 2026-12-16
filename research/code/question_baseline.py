"""Out-of-fold lexical baselines on single-turn rows, grouped by image.
Use only training references. No image, pixel label or free response is read.
Tie-break by first training row, no match for missing template.
"""
from analyze import D,write,save
from collections import Counter,defaultdict
from statistics import mean
import json,gzip
def main():
    x=json.loads(gzip.decompress((D/'question_groups.json.gz').read_bytes()))
    names=x['names']
    rows=[r[:5] for r in x['rows']]
    assert len(rows)==10360 and len(set(row[1] for row in rows))==835
    results=[]
    for test in range(10):
        valid=(test-1)%10
        seen=defaultdict(Counter)
        popular=Counter()
        train=set()
        for f,image,t,a,c in rows:
            if f not in [test,valid]:
                seen[t][a]+=1;popular[a]+=1
                train.add(image)
        winner={t:v.most_common(1)[0][0]for t,v in seen.items()}
        common=popular.most_common(1)[0][0]
        for f,image,t,a,c in rows:
            if f!=test:continue
            assert image not in train
            results.append(dict(fold=f,cat=c,image=image,t=t,a=a,global_match=int(common==a),
                         match=int(winner.get(t)==a),covered=int(t in winner),
                         any_answer=int(a in popular),pair_seen=int(a in seen.get(t,{}))))
    assert len(results)==len(rows)
    def summary(key,idx,values):
        hits=defaultdict(list)
        for r in values:hits[r['image']].append(r['match'])
        n=len(values)
        fields={k:sum(r[k]for r in values) for k in ['global_match','match','covered','any_answer','pair_seen']}
        return dict(kind=key,level=idx,description=names.get(idx,idx),
                    rows=n,images=len(hits),templates=len(set(r['t'] for r in values)),**fields,
                    answer_distinct=len(set(r['a']for r in values)),
                    rate=round(fields['match']/n,9),image_mean=round(mean(mean(v)for v in hits.values()),9))
    grouped=[summary('all','all',results)]
    for key in ['cat','fold']:
        for idx in sorted(set(r[key] for r in results)):
            grouped.append(summary(key,idx,[r for r in results if r[key]==idx]))
    assert grouped[-1]['match']==238 and grouped[-1]['rows']==820
    write('question_baseline',grouped)
    print(grouped[0])
if __name__=='__main__':main()
