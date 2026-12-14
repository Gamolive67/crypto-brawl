#!/usr/bin/env python3
import argparse,glob,json,os,pickle,shutil,zipfile
from pathlib import Path
import numpy as np, cv2
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ndi
from config import *

ROOT=Path(__file__).resolve().parents[2]; RAW=ROOT/'assets-raw'; CACHE=ROOT/'.cache'
ap=argparse.ArgumentParser()
ap.add_argument('--only');ap.add_argument('--no-upscale',action='store_true');ap.add_argument('--tolerance',type=float)
ap.add_argument('--preview-only',action='store_true');ap.add_argument('--zip',default=str(ROOT/'Pic.zip'))
A=ap.parse_args()
OUT=(ROOT/'.cache/preview_out') if A.preview_only else ROOT/'assets/processed'; REP=ROOT/'reports'
for d in [CACHE,REP/'previews',OUT/'backgrounds',OUT/'parallax',OUT/'atlases',OUT/'logos',ROOT/'reference']: d.mkdir(parents=True,exist_ok=True)

def unpack():
    if all((RAW/f'{n}.png').exists() for n in NAMES): return
    RAW.mkdir(exist_ok=True); tmp=CACHE/'unzip'; zipfile.ZipFile(A.zip).extractall(tmp)
    fs=sorted(tmp.rglob('*.png'),key=lambda p:p.name); assert len(fs)==28,f'expected 28 PNGs, got {len(fs)}'
    for f,n in zip(fs,NAMES):
        shutil.copy(f,RAW/f'{n}.png')
        if n.startswith('ref_'): shutil.copy(f,ROOT/'reference'/f'{n}.png')
def load(n): return np.array(Image.open(RAW/f'{n}.png').convert('RGB'))
def lab(a): return cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
def rgba(rgb,al): return np.dstack([rgb,np.clip(al,0,255).astype(np.uint8)]).astype(np.uint8)
def upscale(a,k):
    if A.no_upscale or k==1: return a
    im=Image.fromarray(a); im=im.resize((im.width*k,im.height*k),Image.LANCZOS)
    return np.array(im.filter(ImageFilter.UnsharpMask(radius=k*.6,percent=60,threshold=3)))
def resize(img,s):
    """premultiplied-alpha resize"""
    h,w=img.shape[:2]; nw,nh=max(1,round(w*s)),max(1,round(h*s))
    f=img.astype(np.float32); f[...,:3]*=f[...,3:]/255
    f=cv2.resize(f,(nw,nh),interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_LANCZOS4)
    al=np.clip(f[...,3],0,255)
    rgb=np.where(al[...,None]>0.5,f[...,:3]*255/np.maximum(al[...,None],.5),0)
    return np.dstack([np.clip(rgb,0,255),al]).round().astype(np.uint8)
def edge_flood(cand,seed):
    l,_=ndi.label(cand); ids=np.unique(l[seed&cand]); return np.isin(l,ids[ids>0])
def border(shape,top_only=False):
    m=np.zeros(shape,bool); m[0]=True
    if not top_only: m[-1]=m[:,0]=m[:,-1]=True
    return m
def color_to_alpha(a,bg,floor=.035):
    p=a.astype(np.float32)/255; b=np.array(bg,np.float32)/255
    d=np.where(p>b,(p-b)/np.maximum(1-b,1e-3),(b-p)/np.maximum(b,1e-3))
    al=np.clip((d.max(2)-floor)/(1-floor),0,1)
    c=(p-b)/np.maximum(al,1e-3)[...,None]+b
    return rgba(np.clip(c,0,1)*255,al*255)
def corner_bg(a):
    return np.median(np.concatenate([a[:8,:8],a[:8,-8:],a[-8:,:8],a[-8:,-8:]]).reshape(-1,3),axis=0)
def bbox(al,t=12):
    ys,xs=np.where(al>t)
    return (int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1) if len(xs) else None

# ---------- atlases ----------
def save_atlas(name,frames):
    """frames: list of (name, rgba, pivot_xy or None). Trimmed shelf packing, multipage."""
    for f in glob.glob(str(OUT/'atlases'/f'{name}.*'))+glob.glob(str(OUT/'atlases'/f'{name}__*')): os.remove(f)
    items=[]
    for n,img,pv in frames:
        h,w=img.shape[:2]; bb=bbox(img[...,3],2) or (0,0,1,1)
        items.append((n,img[bb[1]:bb[3],bb[0]:bb[2]],bb,(w,h),pv))
    items.sort(key=lambda t:-t[1].shape[0])
    M=2048;pages=[[]];x=y=rh=0
    for it in items:
        h,w=it[1].shape[:2]
        assert w<=M and h<=M,f'{it[0]} larger than 2048'
        if x+w>M: x=0;y+=rh+2;rh=0
        if y+h>M: pages.append([]);x=y=rh=0
        pages[-1].append((it,x,y));x+=w+2;rh=max(rh,h)
    keys=[];total=0;where={}
    for i,pg in enumerate(pages):
        key=name if i==0 else f'{name}__{i}'; keys.append(key)
        W=max(x+it[1].shape[1] for it,x,y in pg); H=max(y+it[1].shape[0] for it,x,y in pg)
        canvas=np.zeros((H,W,4),np.uint8);fr={}
        for (n,img,bb,(sw,sh),pv),x,y in pg:
            h,w=img.shape[:2];canvas[y:y+h,x:x+w]=img;where[n]=key
            fr[n]=dict(frame=dict(x=x,y=y,w=w,h=h),rotated=False,trimmed=(w,h)!=(sw,sh),
              spriteSourceSize=dict(x=bb[0],y=bb[1],w=w,h=h),sourceSize=dict(w=sw,h=sh))
            if pv: fr[n]['pivot']=dict(x=round(pv[0]/sw,4),y=round(pv[1]/sh,4))
        Image.fromarray(canvas).save(OUT/'atlases'/f'{key}.webp',quality=90,alpha_quality=100,method=4)
        json.dump(dict(frames=fr,meta=dict(image=f'{key}.webp',size=dict(w=W,h=H),scale="1")),open(OUT/'atlases'/f'{key}.json','w'))
        total+=(OUT/'atlases'/f'{key}.webp').stat().st_size+(OUT/'atlases'/f'{key}.json').stat().st_size
    return dict(keys=keys,bytes=total,where=where)
def cache(k,v): pickle.dump(v,open(CACHE/f'{k}.pkl','wb'))
def uncache(k): return pickle.load(open(CACHE/f'{k}.pkl','rb'))

# ---------- backgrounds ----------
def blur_emblem(a,box,kind,sigma=18,feather=14):
    H,W=a.shape[:2]; x0,y0,x1,y1=[int(v*s) for v,s in zip(box,(W,H,W,H))]
    m=np.zeros((H,W),np.float32)
    cv2.ellipse(m,((x0+x1)//2,(y0+y1)//2),((x1-x0)//2,(y1-y0)//2),0,0,360,1,-1)
    core=m.copy(); m=np.maximum(cv2.GaussianBlur(m,(0,0),feather/2),core)  # fully opaque inside the ellipse
    bl=cv2.GaussianBlur(a.astype(np.float32),(0,0),sigma)
    g=cv2.GaussianBlur(core,(0,0),(x1-x0)/5)[...,None]*.45
    col=np.array((255,150,30) if kind=='coin' else (60,190,255),np.float32)
    bl=bl*(1-g)+col*g
    return (a*(1-m[...,None])+bl*m[...,None]).round().astype(np.uint8),core
def backgrounds():
    info={}
    for n,boxes in EMBLEMS.items():
        a=load(n+'_raw');out=a.copy();outline=None
        for kind,box in boxes.items():
            out,core=blur_emblem(out,box,kind,sigma=20)
            e=cv2.Canny((core*255).astype(np.uint8),50,100)>0; outline=e if outline is None else outline|e
        Image.fromarray(out).save(OUT/'backgrounds'/f'{n}.webp',quality=85)
        b=a.copy();b[outline]=(0,255,0)
        Image.fromarray(np.hstack([b,out])).resize((1672,470)).save(REP/f'emblem_check_{n[3:]}.png')
        info[n]=boxes
        if n=='bg_loading':
            s=Image.fromarray(out).resize((96,54),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))
            Image.fromarray((np.array(s)*.6).astype(np.uint8)).save(OUT/'backgrounds/bg_page_blur.webp',quality=80)
    json.dump(info,open(OUT/'backgrounds/emblems.json','w'),indent=1)

# ---------- sprite sheets ----------
def remove_grid(a,cols,rows):
    """Finds drawn lines anywhere, paints them out, returns real cell boundaries (AI grids are often uneven)."""
    a=a.copy();f=a.astype(np.int16);sat=f.max(2)-f.min(2);mean=f.mean(2)
    grey=(sat<20)&(mean>180)&(mean<251);bounds=[]
    for axis,n in ((0,cols),(1,rows)):
        size=a.shape[1-axis];idx=np.where(grey.mean(axis=axis)>.35)[0]
        for i in idx:
            for j in range(max(0,i-1),min(size,i+2)):
                sl=(slice(None),j) if axis==0 else (j,slice(None))
                line=a[sl];line[(sat[sl]<24)&(mean[sl]>175)]=253;a[sl]=line
        groups=[]
        for i in idx:
            if groups and i-groups[-1][-1]<=12: groups[-1].append(int(i))
            else: groups.append([int(i)])
        c=[float(np.mean(g)) for g in groups]
        if len(c)==n and size-c[-1]>size/n*.5: c.append(size)
        ok=len(c)==n+1 and min(np.diff(c))>size/n*.6
        bounds.append(c if ok else [k*size/n for k in range(n+1)])
    return a,bounds
def cut_sheet(name,c):
    src=load('sheet_'+name);k=1 if A.no_upscale else c['up']
    clean,(bx,by)=remove_grid(src,c['cols'],c['nrows'])  # done before upscaling: lines are crisper at source size
    if name.startswith('fx_'):   # rounded cell boxes: erase frame-grey near every boundary
        f=clean.astype(np.int16);g=(f.max(2)-f.min(2)<30)&(f.mean(2)>170);band=np.zeros(g.shape,bool)
        for v in bx: band[:,max(0,int(v)-11):int(v)+12]=True
        for v in by: band[max(0,int(v)-9):int(v)+10]=True
        clean[g&band]=253
    a=upscale(clean,c['up']);H,W=a.shape[:2];cw,ch=W/c['cols'],H/c['nrows']
    bx=[v*k for v in bx];by=[v*k for v in by]
    tol=A.tolerance or c['tol'];bg=np.median(a[::7,::7].reshape(-1,3),axis=0)
    dist=np.linalg.norm(lab(a)-lab(bg[None,None].astype(np.uint8)),axis=2)
    seeds=np.zeros((H,W),bool)
    for i in range(c['cols']+1): x=min(W-1,round(bx[i]));seeds[:,max(0,x-2):x+2]=True
    for i in range(c['nrows']+1): y=min(H-1,round(by[i]));seeds[max(0,y-2):y+2]=True
    fg=~edge_flood(dist<tol,seeds)
    fx=name.startswith('fx_')
    lbl,n=ndi.label(fg,structure=np.ones((3,3)))
    areas=np.bincount(lbl.ravel())
    minarea=(6 if fx else 40)*k*k
    objs=ndi.find_objects(lbl)
    cell=np.full((H,W),-1,np.int32);crossed=set()
    yy,xx=np.mgrid[0:H,0:W]
    colof=lambda x:np.clip(np.searchsorted(bx,x,'right')-1,0,c['cols']-1)
    rowof=lambda y:np.clip(np.searchsorted(by,y,'right')-1,0,c['nrows']-1)
    grid=(rowof(yy)*c['cols']+colof(xx)).astype(np.int32)
    coms=ndi.center_of_mass(fg,lbl,range(1,n+1))
    for i,sl in enumerate(objs,1):
        if areas[i]<minarea: continue
        th_,tw_=sl[0].stop-sl[0].start,sl[1].stop-sl[1].start
        if min(th_,tw_)<=3*k and max(th_,tw_)>30*k: continue
        m=lbl[sl]==i;h,w=m.shape
        if fx and (m.mean()<.3 or min(h,w)<=4*k):   # leftover frame arcs: thin, pale, colourless
            q=a[sl][m].astype(int)
            if np.median(q.max(1)-q.min(1))<45 and np.median(q.mean(1))>150: continue
        if w>1.45*cw or h>1.45*ch:
            cell[sl][m]=grid[sl][m];crossed.update(np.unique(grid[sl][m][::5]).tolist())
        else:
            cy,cx=coms[i-1];idx=int(rowof(cy))*c['cols']+int(colof(cx))
            cell[sl][m]=idx
            if (grid[sl][m]!=idx).mean()>.005: crossed.add(idx)
    # defringe: erode 1px, un-premultiply against white, feather
    mask=(cell>=0).astype(np.uint8)
    er=cv2.erode(mask,np.ones((3,3),np.uint8)) if not fx else mask
    al=cv2.GaussianBlur(er.astype(np.float32),(0,0),.8)*mask
    band=(mask>0)&(cv2.erode(mask,np.ones((2*k+3,2*k+3),np.uint8))==0)
    rgb=a.astype(np.float32)
    if band.any():
        p=rgb[band]; wa=np.clip((255-p.min(1))/70,.25,1)  # edge coverage estimate vs white
        rgb[band]=np.clip((p-bg*(1-wa[:,None]))/wa[:,None],0,255); al[band]*=wa
    full=rgba(rgb,al*255)
    frames={};boxes={}
    for r,row in enumerate(c['rows']):
        for i in range(row['n']):
            idx=r*c['cols']+i
            ys,xs=np.where(cell==idx)
            if len(xs)==0: continue
            bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
            crop=full[bb[1]:bb[3],bb[0]:bb[2]].copy(); crop[...,3][cell[bb[1]:bb[3],bb[0]:bb[2]]!=idx]=0
            tb=bbox(crop[...,3])
            if not tb: continue
            crop=crop[tb[1]:tb[3],tb[0]:tb[2]]
            ox,oy=bb[0]+tb[0]-bx[i], bb[1]+tb[1]-by[r]   # position relative to own cell
            frames[(r,i)]=(crop,float(ox),float(oy));
            if idx in crossed: boxes[(r,i)]=True
    return frames,boxes,k
def sheet(name):
    c=SHEETS[name];frames,crossed,k=cut_sheet(name,c);rows=c['rows']
    med=lambda r:float(np.median([f[0].shape[0] for (rr,i),f in frames.items() if rr==r]))
    per_row=rows[0]['h'] is not None
    scales=[(rows[r]['h']/med(r)) if per_row else c['h']/med(c['ref']) for r in range(len(rows))]
    placed={}  # (r,i) -> (scaled img, x, y relative to the row anchor)
    for r,row in enumerate(rows):
        ids=[i for i in range(row['n']) if (r,i) in frames]
        cx=np.median([frames[r,i][1]+frames[r,i][0].shape[1]/2 for i in ids])
        pv=c['pivot'] if row['name']!='sign' else 'top'
        if pv in('feet','bottom'): ay=np.median([frames[r,i][2]+frames[r,i][0].shape[0] for i in ids])
        elif pv=='top': ay=np.median([frames[r,i][2] for i in ids])
        else: ay=np.median([frames[r,i][2]+frames[r,i][0].shape[0]/2 for i in ids])
        for i in ids:
            img,ox,oy=frames[r,i];s=scales[r]
            if name=='pickups' and row['name']=='piles': s=PILES_H[i]/img.shape[0]
            cx_,ay_=cx,ay
            if name=='pickups' and row['name'] in('piles','powerups'):   # static items: center each
                cx_,ay_=ox+img.shape[1]/2,oy+img.shape[0]/2
            im=resize(img,s);placed[r,i]=(im,(ox-cx_)*s,(oy-ay_)*s,s,pv)
    def canvas_for(keys):
        xs=[abs(v) for q in keys for v in (placed[q][1],placed[q][1]+placed[q][0].shape[1])]
        w=int(np.ceil((2*max(xs)+8)/4)*4)
        top=min(placed[q][2] for q in keys);bot=max(placed[q][2]+placed[q][0].shape[0] for q in keys);pv=placed[keys[0]][4]
        if pv=='center':
            e=max(-top,bot);h=int(np.ceil((2*e+8)/4)*4);return w,h,(w//2,h//2)
        h=int(np.ceil((bot-top+8)/4)*4);return w,h,(w//2,int(round(4-top)))
    out={};anims={};hit={};issues=[];stats=[]
    sheetcanvas=None if per_row else canvas_for(list(placed))
    expected=sum(r['n'] for r in rows)
    for r,row in enumerate(rows):
        ids=[i for i in range(row['n']) if (r,i) in placed];tag=f"{name}.{row['name']}"
        miss=sorted(set(range(row['n']))-set(ids))
        if miss: issues.append(f'{tag}: empty cells {miss}')
        cv_=sheetcanvas or canvas_for([(r,i) for i in ids]);W,H,(px,py)=cv_
        names=[];hb=[];hs=[];pts=[]
        for i in ids:
            im,x,y,s,pv=placed[r,i];can=np.zeros((H,W,4),np.uint8)
            X,Y=int(round(px+x)),int(round(py+y));h,w=im.shape[:2]
            h=min(h,H-Y);w=min(w,W-X);can[Y:Y+h,X:X+w]=im[:h,:w]
            fn=f"{row['name']}_{i:02d}";out[fn]=(can,(px,py));names.append(fn)
            b=bbox(can[...,3],40) or (0,0,W,H);bw,bh=b[2]-b[0],b[3]-b[1]
            hb.append([(b[0]+.15*bw)/W,(b[1]+.15*bh)/H,.7*bw/W,.7*bh/H]);hs.append(bh)
            pts.append(((b[0]+b[2])/2,b[3] if pv in('feet','bottom') else (b[1] if pv=='top' else (b[1]+b[3])/2)))
        hit[row['name']]=dict(zip('xywh',np.median(hb,axis=0).round(4).tolist()))
        anims[tag]=dict(frames=names,fps=row['fps'],loop=row['loop'],pivot=dict(x=round(px/W,4),y=round(py/H,4)),frameSize=[W,H])
        var=float(np.std(hs)/np.mean(hs));jit=None
        if row['loop'] and len(pts)>1: jit=float(np.mean([np.hypot(*np.subtract(pts[j],pts[j-1])) for j in range(len(pts))]))
        cr=[i for i in ids if (r,i) in crossed]
        fr=0
        for fn in names:
            im=out[fn][0];al=im[...,3];edge=(al>60)&(cv2.erode((al>20).astype(np.uint8),np.ones((3,3),np.uint8))==0)
            p=im[edge][:,:3].astype(int)
            if len(p): fr+=int(((p.min(1)>225)&(p.max(1)-p.min(1)<14)).sum())
        stats.append(dict(row=row['name'],found=len(ids),expected=row['n'],height_var=round(var,3),jitter=None if jit is None else round(jit,1),crossed=cr,fringe_px=fr,source_h=round(med(r)/k),scale_from_source=round(scales[r]*k,2)))
        if var>.08 and row['name'] not in('powerups','piles','debris','combo'): issues.append(f'{tag}: height varies {var:.0%} (check; may be intended motion)')
        if jit and jit>6: issues.append(f'{tag}: loop jitter {jit:.1f} px')
        if cr: issues.append(f'{tag}: frames {cr} touch/cross their cell border (reassigned by centroid)')
        if fr>40 and name not in('ghost',) and not name.startswith('fx_'): issues.append(f'{tag}: {fr} pale edge pixels (possible fringe)')
        if scales[r]*k>1.4: issues.append(f'{tag}: REGENERATE - enlarged {scales[r]*k:.1f}x from source ({med(r)/k:.0f} px tall). Ask ChatGPT for this one animation per image, frames at least {int(med(r)*scales[r])} px tall, wide margins, no grid lines')
    if not (A.no_upscale): issues.insert(0,f'{name}: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x{k}')
    info=save_atlas(name,[(n,i,p) for n,(i,p) in out.items()])
    for an in anims.values(): an['frames']=[dict(key=info['where'][f],frame=f) for f in an['frames']]
    cache('sheet_'+name,dict(frames=out,anims=anims,hit=hit,issues=issues,stats=stats,info=info,
        meta=dict(targetHeight=c['h'] or {r['name']:r['h'] for r in rows},pivot=c['pivot'],facing='right' if name=='mascot' else 'left'),
        count=len(out),expected=expected))
    # previews: GIFs, contact sheet with pivots
    for tag,an in anims.items():
        gs=[]
        for f in an['frames']:
            bg=Image.new('RGBA',tuple(an['frameSize']),'#0A0F2E');bg.alpha_composite(Image.fromarray(out[f['frame']][0]));gs.append(bg.convert('RGB'))
        gs[0].save(REP/'previews'/f'{tag}.gif',save_all=True,append_images=gs[1:],duration=int(1000/an['fps']),loop=0)
    cell=200;con=Image.new('RGBA',(cell*c['cols'],cell*len(rows)),'#0A0F2E');d=ImageDraw.Draw(con)
    for r,row in enumerate(rows):
        for i in range(row['n']):
            fn=f"{row['name']}_{i:02d}"
            if fn not in out: continue
            im,(px,py)=out[fn];s=min(1,cell/max(im.shape[:2]));t=Image.fromarray(resize(im,s))
            x,y=i*cell,r*cell;con.alpha_composite(t,(x,y));d.ellipse((x+px*s-3,y+py*s-3,x+px*s+3,y+py*s+3),fill='red')
        d.text((2,r*cell+2),row['name'],fill='white')
    con.convert('RGB').save(REP/'previews'/f'contact_{name}.png')

# ---------- environment ----------
def mincut(a,o):
    """seamless horizontal tile with a minimum-error seam (no ghosting)"""
    l=a[:,:o].astype(np.float32);t=a[:,-o:].astype(np.float32);e=((l-t)**2).sum(2);h=len(a)
    c=e.copy()
    for y in range(1,h): c[y]+=ndi.minimum_filter1d(c[y-1],3,mode='nearest')
    seam=np.zeros(h,int);seam[-1]=c[-1].argmin()
    for y in range(h-2,-1,-1):
        j=seam[y+1];lo=max(0,j-1);seam[y]=lo+c[y,lo:j+2].argmin()
    w=np.clip((np.arange(o)[None,:]-seam[:,None]+2)/4,0,1)[...,None]   # 0 = tail, 1 = head
    out=a[:,:-o].copy();out[:,:o]=(t*(1-w)+l*w).round().astype(np.uint8);return out
def xfade(a,o):
    t=np.linspace(0,1,o)[None,:,None];out=a[:,:-o].astype(np.float32).copy()
    out[:,:o]=a[:,-o:]*(1-t)+out[:,:o]*t;return out.round().astype(np.uint8)
def parallax():
    a=xfade(load('parallax_far'),167)
    s=1672/a.shape[1];im=Image.fromarray(a).resize((1672,round(a.shape[0]*s)),Image.LANCZOS)
    im.crop((0,im.height-941,1672,im.height)).save(OUT/'parallax/far.webp',quality=85)
    for n in('mid','near'):
        a=load('parallax_'+n)
        sky=edge_flood(a.max(2)<(30 if n=='mid' else 14),border(a.shape[:2],True))
        al=cv2.GaussianBlur((~sky).astype(np.float32),(0,0),1)*255
        full=mincut(rgba(a,al),200)
        Image.fromarray(full).save(OUT/f'parallax/{n}.webp',quality=88,alpha_quality=100)
        Image.fromarray(mincut(a,200)).save(OUT/f'parallax/{n}_screen.webp',quality=85)
def numbered(a,items,path):
    im=Image.fromarray(a).convert('RGB');d=ImageDraw.Draw(im)
    for i,b in enumerate(items):
        d.rectangle(b[:4],outline=(0,255,0),width=2);d.rectangle((b[0],b[1],b[0]+22,b[1]+13),fill=(0,255,0));d.text((b[0]+3,b[1]+1),str(i+1),fill=(0,0,0))
    im.save(path)
def ground():
    a=load('ground_tiles');bg=corner_bg(a)
    items=BOXES['ground_tiles'];numbered(a,items,REP/'ground_slice_preview.png');issues=[]
    frames=[]
    for n,(x0,y0,x1,y1) in zip(GROUND,items):
        m=(np.abs(a[y0:y1,x0:x1].astype(float)-bg).max(2)>18).astype(np.uint8)
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));b=bbox(m*255)
        crop=a[y0+b[1]:y0+b[3],x0+b[0]:x0+b[2]]
        if n=='reflection_overlay':
            g=np.clip((crop.max(2).astype(float)-10)*255/245,0,255);img=rgba(np.dstack([g]*3),g)
        elif n.startswith('platform') or n=='hover_platform': img=color_to_alpha(crop,bg)
        else: img=rgba(crop,np.full(crop.shape[:2],255))
        if n in('neon_road','road_underside','platform_mid','curb'):
            img=img[:,4:-4]   # drop the drawn end caps
            diff=np.abs(img[:,:3].astype(float)-img[:,-3:].astype(float)).mean()
            if diff>6: img=mincut(img,int(img.shape[1]*.12))
        if img.shape[1]>1280: img=resize(img,1280/img.shape[1])
        frames.append((n,img,None))
    cache('ground',dict(info=save_atlas('ground',frames),issues=issues,count=len(frames),frames={n:i for n,i,_ in frames}))
def props():
    a=load('props_neon');H,W=a.shape[:2];frames=[];issues=[]
    for i,(n,th) in enumerate(zip(PROPS,PROP_H)):
        cw,ch=W//4,H//4;c=a[(i//4)*ch+7:(i//4+1)*ch-7,(i%4)*cw+7:(i%4+1)*cw-7].copy()
        if n in PROP_EMBLEM:
            kind,box=PROP_EMBLEM[n];c,_=blur_emblem(c,box,kind,sigma=18,feather=12)
        bgc=corner_bg(c);cand=np.abs(c.astype(float)-bgc).max(2)<18
        al=cv2.GaussianBlur((~edge_flood(cand,border(cand.shape))).astype(np.float32),(0,0),1)
        l,k=ndi.label(al>.1);ar=np.bincount(l.ravel());al[(ar[l]<60)&(l>0)]=0
        for j,sl in enumerate(ndi.find_objects(l),1):   # cell divider lines
            if sl[0].stop-sl[0].start<=8 and sl[1].stop-sl[1].start>50: al[l==j]=0
        img=rgba(c,al*255);b=bbox(img[...,3]);img=img[b[1]:b[3],b[0]:b[2]]
        s=th/img.shape[0]
        if s>1.3: issues.append(f'props.{n}: enlarged {s:.1f}x; regenerate larger')
        frames.append((n,resize(img,s),None))
    cache('props',dict(info=save_atlas('props',frames),issues=issues,count=16,frames={n:i for n,i,_ in frames}))

# ---------- UI ----------
def ui(kit):
    srcname,names=UI[kit];names=names.split();a=load(srcname);bg=corner_bg(a)
    img=color_to_alpha(a,bg);items=BOXES[kit];numbered(a,items,REP/f'ui_slice_preview_{kit}.png')
    frames=[];issues=[]
    for nm,(x0,y0,x1,y1) in zip(names,items):
        c=img[y0:y1,x0:x1].copy();b=bbox(c[...,3],25);c=c[b[1]:b[3],b[0]:b[2]]
        c=np.pad(c,((4,4),(4,4),(0,0)))
        if c.shape[1]>640: c=resize(c,640/c.shape[1])
        frames.append((nm,c,None))
    if kit=='ui_panels': issues.append('ui_panels: no free-standing pause_badge in the art; cropped it from the top of pause_panel')
    done(kit,frames,issues)
def done(kit,frames,issues):
    cache(kit,dict(info=save_atlas(kit,frames),issues=issues,count=len(frames),frames={n:i for n,i,_ in frames}))
def gridkit(kit,cols,rows,names,maxw):
    a=load(kit);bg=corner_bg(a);img=color_to_alpha(a,bg);H,W=a.shape[:2];frames=[];issues=[]
    for i,nm in enumerate(names):
        r,q=divmod(i,cols);c=img[round(r*H/rows):round((r+1)*H/rows),round(q*W/cols):round((q+1)*W/cols)].copy()
        if kit=='icons':   # drop slivers of neighbouring tiles
            l,_=ndi.label(c[...,3]>60);big=np.bincount(l.ravel())[1:].argmax()+1
            c[...,3]=c[...,3]*(cv2.dilate((l==big).astype(np.uint8),np.ones((9,9),np.uint8))>0)
        b=bbox(c[...,3],25)
        if not b: issues.append(f'{kit}.{nm}: empty');continue
        c=c[max(0,b[1]-4):b[3]+4,max(0,b[0]-4):b[2]+4]
        if c.shape[1]>maxw: c=resize(c,maxw/c.shape[1])
        frames.append((nm,c,None))
    done(kit,frames,issues)
def logos():
    a=load('logos');img=color_to_alpha(a,corner_bg(a))
    prof=(img[...,3]>60).sum(1);lo,hi=int(a.shape[0]*.45),int(a.shape[0]*.8);cut=lo+int(prof[lo:hi].argmin())
    frames=[]
    for n,part in(('logo_full',img[:cut]),('logo_compact',img[cut:])):
        b=bbox(part[...,3],20);c=part[b[1]:b[3],b[0]:b[2]]
        if c.shape[1]>640: c=resize(c,640/c.shape[1])
        Image.fromarray(c).save(OUT/'logos'/f'{n}.webp',quality=92,alpha_quality=100);frames.append((n,c,None))
    done('logos',frames,[])

# ---------- derived + reports ----------
def finalize():
    sheets={n:uncache('sheet_'+n) for n in SHEETS}
    json.dump({n:dict(anims=s['anims'],**s['meta']) for n,s in sheets.items()},open(OUT/'animations.json','w'),indent=1)
    json.dump({n:s['hit'] for n,s in sheets.items()},open(OUT/'hitboxes.json','w'),indent=1)
    kits={k:uncache(k) for k in ['ground','props','ui_hud','ui_menu','ui_panels','icons','banners','logos']}
    # avatars (cut from the upscaled source cell, not the downscaled frame)
    av=[]
    for who,src in AVATAR_SRC.items():
        sn,fn=src.split('.');c=SHEETS[sn];raw,_,_=cut_sheet(sn,c);f=raw[0,0][0]
        h,w=f.shape[:2];side=int(min(w,h*(.9 if sn=='mascot' else .62)))
        top=f[:side];xs=np.where(top[...,3].max(0)>40)[0];cx=int((xs.min()+xs.max())/2) if sn!='mascot' else w//2
        sq=np.zeros((side,side,4),np.uint8);x0=max(0,min(w-side,cx-side//2));sq[:top.shape[0],:side]=top[:,x0:x0+side]
        im=Image.new('RGBA',(256,256));d=ImageDraw.Draw(im);d.ellipse((4,4,251,251),fill='#141B46')
        layer=Image.new('RGBA',(256,256));layer.paste(Image.fromarray(resize(sq,224/side)),(16,20))
        m=Image.new('L',(256,256));ImageDraw.Draw(m).ellipse((8,8,247,247),fill=255)
        layer.putalpha(Image.fromarray(np.minimum(np.array(layer)[...,3],np.array(m))));im.alpha_composite(layer)
        d.ellipse((4,4,251,251),outline=RINGS[who],width=8)
        im.save(OUT/f'atlases/avatar_{who}.png');av.append((f'avatar_{who}',np.array(im),None))
    head=Image.fromarray(av[0][1]).resize((64,64),Image.LANCZOS);head.save(OUT/'mascot_head_icon.png')
    av.append(('mascot_head_icon',np.array(head),None))
    avi=save_atlas('avatars',av);json.dump(RINGS,open(OUT/'avatars.json','w'))
    boot=[]
    for sn,pre in(('mascot','run_'),('ghost','float_'),('goblin','run_'),('bear','run_'),('pickups','coin_'),('obstacles','barrier_00')):
        boot+=[(f'{sn}.{n}',i,p) for n,(i,p) in sorted(sheets[sn]['frames'].items()) if n.startswith(pre)]
    for kit,ns in(('logos',['logo_full']),('ui_hud',['meter_frame','meter_empty','meter_full']),('banners',['loading','tagline'])):
        boot+=[(n,kits[kit]['frames'][n],None) for n in ns if n in kits[kit]['frames']]
    booti=save_atlas('pack_boot',boot)
    json.dump({k:list(v['frames']) for k,v in kits.items()},open(OUT/'ui_names.json','w'),indent=1)
    atl={**{n:s['info']['keys'] for n,s in sheets.items()},**{k:v['info']['keys'] for k,v in kits.items()},'avatars':avi['keys'],'pack_boot':booti['keys']}
    json.dump(atl,open(OUT/'atlases/manifest.json','w'))
    # on-navy proof
    thumbs=[i for s in sheets.values() for i,_ in s['frames'].values()]
    cols=20;nav=Image.new('RGBA',(cols*128,((len(thumbs)+cols-1)//cols)*128),'#0A0F2E')
    for j,i in enumerate(thumbs):
        nav.alpha_composite(Image.fromarray(resize(i,min(1,128/max(i.shape[:2])))),((j%cols)*128,(j//cols)*128))
    nav.convert('RGB').save(REP/'on_navy_check.png')
    size=lambda keys:sum((OUT/'atlases'/f'{k}{e}').stat().st_size for k in keys for e in('.webp','.json'))
    total=sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file())
    first=size(booti['keys'])+(OUT/'backgrounds/bg_loading.webp').stat().st_size
    summ=[]
    for k,keys in atl.items():
        src=sheets.get(k) or kits.get(k)
        cnt=src['count'] if src else (len(av) if k=='avatars' else len(boot))
        summ.append(dict(atlas=k,frames=cnt,expected=src.get('expected') if src else None,pages=len(keys),kb=round(size(keys)/1024),issues=len(src['issues']) if src else 0))
    issues=[x for s in list(sheets.values())+list(kits.values()) for x in s['issues']]
    budget=dict(first_load_mb=round(first/2**20,2),total_mb=round(total/2**20,2),boot_mb=round(size(booti['keys'])/2**20,2))
    json.dump(dict(budget=budget,summary=summ,issues=issues,rows={n:s['stats'] for n,s in sheets.items()}),open(REP/'qc_report.json','w'),indent=1)
    md=['# QC report','',f"First load {budget['first_load_mb']} MB (limit 4), pack_boot {budget['boot_mb']} MB (limit 1.5), total {budget['total_mb']} MB (limit 25)",'',
        '| atlas | frames | pages | KB | issues |','|---|---|---|---|---|']+[f"| {s['atlas']} | {s['frames']}{'/'+str(s['expected']) if s['expected'] else ''} | {s['pages']} | {s['kb']} | {s['issues']} |" for s in summ]+['','## Issues']+[f'- {x}' for x in issues]
    md+=['','## Visual review notes (by eye, not automated)',
      '- fx_status (all rows) and fx_combat (all rows): the source draws a rounded box around every cell; a few faint corner ticks can remain. White-on-white centres (poof frames 02-03, shockwave) can show holes or lose soft edges. Regenerate both on flat #00FF00 green, no grid or boxes, one effect per image, frames 256 px or larger.',
      '- parallax/mid: sky cut threshold raised from 14 to 30 to remove the dark halo above the skyline.',
      '- UI and ground slice boxes are hand-measured (config.BOXES). If you replace those source images, re-measure them.',
      '- Grid lines are removed BEFORE upscaling (cleaner than after). Atlases are WebP q90 (no PNG-8).']
    (REP/'qc_report.md').write_text('\n'.join(md))
    print('\n'.join(md[:md.index('## Issues')]));print(len(issues),'issues; see reports/qc_report.md')

unpack()
UNITS={'backgrounds':backgrounds,**{n:(lambda n=n:sheet(n)) for n in SHEETS},'ground':ground,'parallax':parallax,'props':props,
 **{k:(lambda k=k:ui(k)) for k in UI},'icons':lambda:gridkit('icons',8,6,ICONS,256),'banners':lambda:gridkit('banners',2,7,BANNERS,640),'logos':logos}
if A.only and A.only not in UNITS: ap.error('--only must be one of: '+' '.join(UNITS))
for n,f in UNITS.items():
    if not A.only or A.only==n: f();print('ok',n,flush=True)
finalize()
