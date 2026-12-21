"""Matched-month rate comparisons and forward-only monitoring for ShopEasy."""
from collections import defaultdict
from math import comb, exp, lgamma
from statistics import median
from fractions import Fraction


def sign_test(changes):
    """Exact two-sided sign test. Ties carry no directional information."""
    up = sum(v > 0 for v in changes)
    down = sum(v < 0 for v in changes)
    n = up + down
    prob = 2 * sum(comb(n, i) for i in range(min(up, down)+1)) / 2**n if n else None
    return dict(up=up, down=down, ties=len(changes)-n,
                p=min(prob, 1) if n else None)


def log_beta(a, b):
    return lgamma(a) + lgamma(b) - lgamma(a+b)


def predictive(k, n, successes, total):
    """Equal-tail beta-binomial check with a Jeffreys Beta(1/2,1/2) prior."""
    a = successes + .5
    b = total - successes + .5
    probs = [comb(n,i)*exp(log_beta(a+i,b+n-i)-log_beta(a,b)) for i in range(n+1)]
    return min(1.0, 2*min(sum(probs[:k+1]),sum(probs[k:])))


def robust_trend(series):
    """Theil-Sen fit in percentage points. Guard against tiny residual scales."""
    slope = median((v-w)/(i-j) for i,v in enumerate(series) for j,w in enumerate(series[:i]))
    intercept = median(v-slope*i for i,v in enumerate(series))
    mad = median(abs(v-intercept-slope*i) for i,v in enumerate(series))
    return min(100,max(0,intercept+slope*len(series))), max(.5,1.4826*mad)


def monitor(series, kind):
    alerts = []
    for i in range(12,len(series)):
        month,k,n = series[i]
        history = series[i-12:i]
        if not n or not all(t[2] for t in history):
            continue
        actual = 100*k/n
        if kind=='CTR':
            expected, scale = robust_trend([100*v/m for _,v,m in history])
            score = abs(actual-expected)/scale
            flag = score >= 3
        else:
            count = sum(row[1] for row in history)
            total = sum(row[2] for row in history)
            expected = 100*(count+.5)/(total+1)
            score = predictive(k,n,count,total)
            flag = score < .05
        alerts.append(dict(month=month,metric=kind,count=k,total=n,actual=actual,
                           expected=expected,score=score,flag=flag))
    return alerts


def analyze(data):
    pairs,signals = [],[]
    for name,records in [
        ('CTR',((r[0],r[4],r[3]) for r in data['m'])),
        ('Checkout',((r[0],int(r[4]=='Purchase'),1) for r in data['e']
                     if r[3]=='CHECKOUT' and r[4] in ('Purchase','Drop-off')))]:
        buckets=defaultdict(lambda:[0,0])
        for m,num,den in records:
            buckets[m][0]+=num
            buckets[m][1]+=den
        series=[(m,*buckets[m]) for m in sorted(buckets)]
        if len(series)!=36 or min(n for _,_,n in series)<=0:
            raise ValueError('Expected 36 complete monthly buckets for '+name)
        signals.extend(monitor(series,name))
        for yr in [2024,2025]:
            def rate(y,m):
                return Fraction(*buckets[f'{y}-{m:02d}'])
            diffs=[rate(yr,m)-rate(yr-1,m) for m in range(1,13)]
            pairs.append(dict(year=yr,metric=name,median=float(100*median(diffs)),
                              changes=[float(100*x) for x in diffs],**sign_test(diffs)))
    for row in pairs:
        row['adjusted']=min(1,row['p']*len(pairs)) if row['p'] is not None else None
    return dict(pairs=pairs,signals=signals)
