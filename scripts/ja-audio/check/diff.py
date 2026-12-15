"""Step 4: per word, shown reading vs heard. arg: A"""
import json,difflib,collections,sys
D=json.load(open('node_modules/.ja-check/'+sys.argv[1]+'.json'))[0]; H=json.load(open('node_modules/.ja-check/'+sys.argv[1]+'_hyp.json'))
soft=[set('ーう'),set('ーい'),set('ーお'),set('ーえ'),set('ーあ')]
W=collections.defaultdict(list); n=0
for f,src,k,org in D:
    h=H[f]; k2=''.join(k)
    if h==k2: continue
    n+=1
    sm=difflib.SequenceMatcher(None,k2,h,autojunk=False)
    # word spans
    spans=[];i=0
    while i<len(k):
        j=i
        while j<len(k) and org[j]==org[i]: j+=1
        spans.append((i,j,org[i])); i=j
    ops=sm.get_opcodes()
    for i,j,w in spans:
        if not any('一'<=c<='鿿' or c.isdigit() for c in w): continue
        got='';bad=False
        for t,a,b,c,d in ops:
            if t=='equal':
                x,y=max(a,i),min(b,j)
                if x<y: got+=h[c+x-a:c+y-a]
            elif (a<j and b>i) or (a==b and i<a<j):
                bad=True; got+=h[c:d]
        if bad: W[(w,k2[i:j])].append((got,src))
print('clips differing',n,'of',len(D))
tot=collections.Counter()
for f,src,k,org in D:
    seen=set()
    i=0
    while i<len(k):
        j=i
        while j<len(k) and org[j]==org[i]: j+=1
        tot[(org[i],''.join(k[i:j]))]+=1; i=j
json.dump([[w,r,tot[(w,r)],v] for (w,r),v in W.items()],open('node_modules/.ja-check/'+sys.argv[1]+'_diff.json','w'),ensure_ascii=False)
for (w,r),v in sorted(W.items(),key=lambda x:(-len(x[1])/tot[x[0]],-len(x[1]))):
    g=collections.Counter(a for a,_ in v).most_common(2)
    print(f"{w} {r}→{'/'.join(a+('×'+str(c) if c>1 else '') for a,c in g)} {len(v)}/{tot[(w,r)]} 〔{v[0][1][:22]}〕")
