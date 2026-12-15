"""Step 3: transcribe every clip with the fold that never heard it. arg: A"""
import json,sys,time,numpy as np,torch,torch.nn as nn
torch.manual_seed(0); np.random.seed(0)
dev='mps'; D=json.load(open('node_modules/.ja-check/'+sys.argv[1]+'.json'))[0]; Z=np.load('node_modules/.ja-check/'+sys.argv[1]+'.npz'); X=Z['x']; N=Z['n']; O=np.concatenate([[0],np.cumsum(N)])
K=json.load(open('node_modules/.ja-check/K.json'))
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
h=np.array([sum(map(ord,r[1][:6]))%2 for r in D]); H={}
for fold in (0,1):
    net=Net().to(dev); net.load_state_dict(torch.load(f'node_modules/.ja-check/net{fold}.pt')); net.eval(); te=np.where(h==fold)[0]; s=te[np.argsort(N[te])]
    with torch.no_grad():
        for i in range(0,len(s),32):
            ids=s[i:i+32]; x,l=batch(ids); g=net(x).argmax(1).cpu().numpy()
            for k,j in enumerate(ids):
                q=g[k][:l[k]]; H[D[j][0]]=''.join(K[c] for n,c in enumerate(q) if c and (n==0 or q[n-1]!=c))
json.dump(H,open('node_modules/.ja-check/'+sys.argv[1]+'_hyp.json','w'),ensure_ascii=False)
print('exact',sum(''.join(r[2])==H[r[0]] for r in D),'of',len(D))
