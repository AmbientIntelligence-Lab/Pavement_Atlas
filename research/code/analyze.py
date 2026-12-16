"""Offline audit. Python standard library only. No changes to input CSVs."""
from pathlib import Path
import csv,json,math,re,hashlib,itertools,random,statistics,sys
from collections import Counter,defaultdict
from fractions import Fraction as F
from statistics import mean,median
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'data'
OUT=ROOT/'results';OUT.mkdir(exist_ok=True)
def read(n):
 import gzip
 p=D/(n+'.csv')
 with (p.open(encoding='utf-8-sig')if p.exists() else gzip.open(str(p)+'.gz','rt',encoding='utf-8-sig'))as f:
  return list(csv.DictReader(f))
def write(n,a):
 with (OUT/(n+'.csv')).open('w',newline='',encoding='utf8') as f:
  w=csv.DictWriter(f,fieldnames=list(a[0]));w.writeheader();w.writerows(a)
def save(n,r):
 (OUT/(n+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2,default=float)+'\n',encoding='utf8')
def pct(n,d):return round(100*n/d,4)
def fmt(x):return round(float(x),6)
def quant(x,t):
 y=sorted(x);k=t*(len(y)-1);lo=math.floor(k)
 return fmt(y[lo]+(k-lo)*(y[math.ceil(k)]-y[lo]))
def measures(y):
 return dict(n=len(y),mean=fmt(mean(y)),median=fmt(median(y)),q1=quant(y,.25),q3=quant(y,.75),minimum=fmt(min(y)),maximum=fmt(max(y)))
def hist(y):
 return dict(sorted(Counter(y).items()))
def score(vector,policy='domains'):
 groups=defaultdict(list)
 for k,v in vector.items():
  if (policy=='omit_'+k[0]) or (policy=='without_L4' and k=='L4'):continue
  groups[k[0]].append(v)
 n=len(groups);cnt=sum(len(a) for a in groups.values())
 weights={d:(F(len(a),cnt) if policy=='items' else F(1,n)) for d,a in groups.items()}
 if policy.startswith(('up_','down_')):
  d=policy.split('_')[1];t=F(6 if policy.startswith('up') else 4,5*n)
  weights={k:t if k==d else (1-t)/(n-1) for k in groups}
 assert sum(weights.values())==1
 lo=100*sum(weights[k]*F(vals.count('Y'),len(vals)) for k,vals in groups.items())
 hi=100-100*sum(weights[k]*F(vals.count('N'),len(vals)) for k,vals in groups.items())
 return lo,hi,100+lo-hi
def pairs(lo,hi):
 assert all(x<=y for x,y in zip(lo,hi))
 n=len(lo)*(len(lo)-1)//2
 strict=sum(x>y for x in lo for y in hi)
 ties=sum(i*(i-1)//2 for i in Counter(lo).values())
 return dict(pairs=n,strict_separation=strict,overlap=n-strict,tied_lower=ties)
