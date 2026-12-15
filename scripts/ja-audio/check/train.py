"""Step 2: train fold 0|1 (hears only the other half of the clips). args: fold epochs"""
import json,sys,time,numpy as np,torch,torch.nn as nn
torch.manual_seed(0); np.random.seed(0)
dev='mps'; D=json.load(open('node_modules/.ja-check/A.json'))[0]; Z=np.load('node_modules/.ja-check/A.npz'); X=Z['x']; N=Z['n']; O=np.concatenate([[0],np.cumsum(N)])
K=['_']+sorted({c for r in D for c in r[2]}); ix={c:i for i,c in enumerate(K)}
Y=[[ix[c] for c in r[2]] for r in D]
class Net(nn.Module):  # receptive field ~0.5 s: hears sounds, cannot learn whole words by heart
    def __init__(s,h=256):
        super().__init__(); s.i=nn.Sequential(nn.Conv1d(64,h,5,stride=2,padding=2),nn.BatchNorm1d(h),nn.GELU())
        s.b=nn.ModuleList([nn.Sequential(nn.Conv1d(h,h,5,padding=2*d,dilation=d,groups=8),nn.BatchNorm1d(h),nn.GELU(),nn.Dropout(.1),nn.Conv1d(h,h,1)) for d in (1,1,2,2,1,1)])
        s.o=nn.Conv1d(h,len(K),1)
    def forward(s,x):
        x=s.i(x)
        for b in s.b: x=x+b(x)
        return s.o(x).log_softmax(1)
def batch(ids):
    L=[int(N[i]) for i in ids]; T=max(L); a=np.zeros((len(ids),64,T),np.float32)
    for k,i in enumerate(ids): a[k,:,:L[k]]=X[O[i]:O[i+1]].T
    return torch.from_numpy(a).to(dev),torch.tensor([(l+1)//2 for l in L])
ctc=nn.CTCLoss(blank=0,reduction='none',zero_infinity=True)
fold=int(sys.argv[1]); EP=int(sys.argv[2])
# same sentence-ish texts could sit in both halves; split by hash of the text's first chars
h=np.array([sum(map(ord,r[1][:6]))%2 for r in D]); tr=np.where(h!=fold)[0]; te=np.where(h==fold)[0]
tr=np.array([i for i in tr if len(Y[i])*1.3<N[i]/2 and N[i]<1500])
net=Net().to(dev); B=24; steps=EP*len(tr)//B; opt=torch.optim.AdamW(net.parameters(),2e-3,weight_decay=.01); sch=torch.optim.lr_scheduler.OneCycleLR(opt,4e-3,total_steps=steps+50)
t=time.time()
for ep in range(EP):
    net.train(); s=tr[np.argsort(N[tr]+np.random.randint(0,40,len(tr)))]; bs=[s[i:i+B] for i in range(0,len(s),B)]; np.random.shuffle(bs); tot=0
    for ids in bs:
        if len(ids)<4: continue
        x,l=batch(ids); x=x+.05*torch.randn_like(x); p=net(x).permute(2,0,1).cpu().float(); tl=torch.tensor([len(Y[i]) for i in ids])
        loss=(ctc(p,torch.tensor([c for i in ids for c in Y[i]]),l,tl)/tl); loss=(loss if ep<4 else loss.clamp(max=3)).mean()
        opt.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(net.parameters(),1.); opt.step(); sch.step(); tot+=loss.item()
    print(fold,ep,round(tot/len(bs),4),round(time.time()-t),flush=True)
torch.save(net.state_dict(),f'node_modules/.ja-check/net{fold}.pt'); json.dump(K,open('node_modules/.ja-check/K.json','w'))
net.eval(); res={}
s=te[np.argsort(N[te])]
with torch.no_grad():
    for i in range(0,len(s),32):
        ids=s[i:i+32]; x,l=batch(ids); p=net(x).cpu().float(); g=p.argmax(1).numpy()
        for k,j in enumerate(ids):
            q=g[k][:l[k]]; res[D[j][0]]=''.join(K[c] for n,c in enumerate(q) if c and (n==0 or q[n-1]!=c))
json.dump(res,open(f'node_modules/.ja-check/hyp{fold}.json','w'),ensure_ascii=False)
def ed(a,b):
    p=list(range(len(b)+1))
    for i,c in enumerate(a,1):
        q=[i]
        for j,e in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(c!=e)))
        p=q
    return p[-1]
R={r[0]:''.join(r[2]) for r in D}; e=sum(ed(R[f],h) for f,h in res.items()); print('CER',e/sum(len(R[f]) for f in res),'exact',sum(R[f]==h for f,h in res.items())/len(res))
