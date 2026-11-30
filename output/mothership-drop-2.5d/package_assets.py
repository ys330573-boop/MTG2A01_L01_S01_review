"""Register generated artwork, pack frames, and export delivery formats.

Source artwork is preserved. Pillow performs delivery sizing/packing only;
simple lights, dust and shimmer are deterministic geometric effects.
Run: python package_assets.py (requires Pillow, numpy, scipy).
"""
from pathlib import Path
import json, math, random
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parent
SOURCE=ROOT/'source'
OUT=ROOT/'assets'
OUT.mkdir(exist_ok=True)
SIZES={
 'l1_stars_far':(2048,2048), 'l2_nebula_purple':(1600,800),
 'l2_nebula_teal':(1400,700), 'l2_nebula_magenta':(1800,600),
 'l2_stars_warm':(2048,1024), 'l3_planet_blue':(512,512),
 'l4_moon_surface':(4096,1024), 'l4_launch_pad':(512,160),
 'l4_ship_hull':(1600,480), 'l4_ship_canopy':(1600,480),
 'l4_ship_belly_glow':(1600,480), 'l4_ship_lights':(6400,480),
 'l4_ship_beam':(800,1600), 'l4_pod_dino':(320,480),
 'l4_pod_alien':(320,480), 'l4_pod_dragon':(320,480),
 'l5_dust':(2048,2048), 'sp_flame':(768,256),
 'sp_beam_shimmer':(1600,800), 'sp_land_puff':(2304,192),
 'sp_pod_blink_dino':(1280,480), 'sp_pod_blink_alien':(1280,480),
 'sp_pod_blink_dragon':(1280,480),
}
SPRITES={'l4_ship_lights':(4,8,True), 'sp_flame':(6,12,True),
 'sp_beam_shimmer':(4,10,True), 'sp_land_puff':(6,18,False),
 **{f'sp_pod_blink_{c}':(4,8,True) for c in ['dino','alien','dragon']}}
images={}

def source(name): return Image.open(SOURCE/(name+'.png')).convert('RGBA')
def blank(size): return Image.new('RGBA',size)
def significant_crop(im):
    """Drop isolated alpha specks outside the principal solid silhouette."""
    a=np.asarray(im.getchannel('A'))
    labels,n=ndimage.label(a>24)
    if not n: return im
    counts=np.bincount(labels.ravel()); counts[0]=0
    body=labels==counts.argmax()
    mask=ndimage.binary_dilation(body,iterations=3)
    out=np.asarray(im).copy();out[:,:,3]*=mask.astype(np.uint8)
    box=Image.fromarray((body*255).astype(np.uint8)).getbbox()
    box=(max(0,box[0]-2),max(0,box[1]-2),min(im.width,box[2]+2),min(im.height,box[3]+2))
    return Image.fromarray(out).crop(box)

def place(im,canvas,box,solid=True):
    im=significant_crop(im) if solid else im
    x,y,w,h=box;out=blank(canvas)
    out.alpha_composite(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
    return out

for name in ['l1_stars_far','l2_nebula_purple','l2_nebula_teal','l2_nebula_magenta','l2_stars_warm','l4_ship_beam']:
    images[name]=source(name).resize(SIZES[name],Image.Resampling.LANCZOS)
    # Exact zero-alpha border prevents visible tile/rectangle boundaries.
    if name!='l4_ship_beam':
        im=images[name];a=np.asarray(im.getchannel('A'),dtype=np.float32)
        yy,xx=np.mgrid[:im.height,:im.width]
        fade=np.minimum.reduce([xx,yy,im.width-1-xx,im.height-1-yy])/max(8,min(im.size)*.035)
        a*=np.clip(fade,0,1)
        if 'nebula' in name:
            target={'l2_nebula_purple':.55,'l2_nebula_teal':.40,'l2_nebula_magenta':.35}[name]
            a*=target*255/max(1,a.max())
        im.putalpha(Image.fromarray(a.astype(np.uint8)))

images['l3_planet_blue']=place(source('l3_planet_blue'),(512,512),(41,41,430,430))
images['l4_launch_pad']=place(source('l4_launch_pad'),(512,160),(41,13,430,134))
images['l4_ship_hull']=place(source('l4_ship_hull'),(1600,480),(128,42,1344,348))
images['l4_ship_canopy']=place(source('l4_ship_canopy'),(1600,480),(510,65,580,150))
images['l4_moon_surface']=source('l4_moon_surface').resize((4096,1024),Image.Resampling.LANCZOS)
# Preserve the generated halo while registering it under the hull.
glow=source('l4_ship_belly_glow');bbox=glow.getchannel('A').point(lambda p:255 if p>8 else 0).getbbox()
images['l4_ship_belly_glow']=place(glow.crop(bbox),(1600,480),(490,330,620,90),False)

for creature in ['dino','alien','dragon']:
    im=source('sp_pod_blink_'+creature);sheet=blank((1280,480))
    for f in range(4):
        cell=im.crop((round(f*im.width/4),0,round((f+1)*im.width/4),im.height))
        cell=place(cell,(320,480),(36,42,248,366))
        sheet.alpha_composite(cell,(f*320,0))
        if f==0: images['l4_pod_'+creature]=cell.copy()
    images['sp_pod_blink_'+creature]=sheet

flame=source('sp_flame');sheet=blank((768,256))
for f in range(6):
    cell=flame.crop((round(f*flame.width/6),0,round((f+1)*flame.width/6),flame.height))
    cell=place(cell,(128,256),(20,20,88,[200,215,215,200,185,185][f]))
    sheet.alpha_composite(cell,(f*128,0))
images['sp_flame']=sheet

sheet=blank((2304,192))
for f in range(6):
    cell=source(f'sp_land_puff_{f+1:02d}')
    # Soft effect bounds use low-alpha support rather than a solid silhouette.
    a=cell.getchannel('A');box=a.point(lambda p:255 if p>3 else 0).getbbox()
    cell=cell.crop(box) if box else cell
    w,h=[(40,20),(100,40),(180,65),(240,75),(300,65),(320,50)][f]
    cell=cell.resize((w,h),Image.Resampling.LANCZOS)
    aa=np.asarray(cell.getchannel('A'),dtype=np.float32)
    aa*=255*[.75,.70,.60,.45,.25,.06][f]/max(1,aa.max())
    cell.putalpha(Image.fromarray(aa.astype(np.uint8)))
    sheet.alpha_composite(cell,(f*384+(384-w)//2,160-h))
images['sp_land_puff']=sheet

# Geometric effects need exact registration and cyclic continuity, so are authored
# as circles/ellipses rather than relying on generated frame-to-frame geometry.
sheet=blank((6400,480))
for frame in range(4):
    cell=blank((1600,480));halo=blank(cell.size);hd=ImageDraw.Draw(halo)
    for i in range(11):
        x=220+116*i;y=290
        hd.ellipse((x-22,y-22,x+22,y+22),fill=(255,176,32,180 if i%4==frame else 25))
    cell.alpha_composite(halo.filter(ImageFilter.GaussianBlur(10)));d=ImageDraw.Draw(cell)
    for i in range(11):
        x=220+116*i;y=290;bright=i%4==frame
        d.ellipse((x-14,y-14,x+14,y+14),fill=(22,28,57,255))
        d.ellipse((x-11,y-11,x+11,y+11),fill=(255,176,32,255) if bright else (137,90,35,220))
        d.ellipse((x-6,y-8,x+5,y+1),fill=(255,241,184,255) if bright else (206,145,56,200))
    sheet.alpha_composite(cell,(frame*1600,0))
images['l4_ship_lights']=sheet

sheet=blank((1600,800))
for frame in range(4):
    cell=blank((400,800));d=ImageDraw.Draw(cell)
    for k in range(4):
        y=(k*200+frame*50)%800;w=35+300*y/800;h=8+30*y/800
        alpha=round(85*math.sin(math.pi*y/800))
        d.ellipse((200-w/2,y-h/2,200+w/2,y+h/2),outline=(211,255,249,alpha),width=3)
    sheet.alpha_composite(cell,(frame*400,0))
images['sp_beam_shimmer']=sheet

rng=random.Random(901);dust=blank((2048,2048))
for _ in range(25):
    x,y=rng.randrange(2048),rng.randrange(2048);radius=rng.randrange(10,31)
    speck=blank((radius*8,radius*8));d=ImageDraw.Draw(speck)
    d.ellipse((radius*3,radius*3,radius*5,radius*5),fill=(201,210,255,rng.randrange(77,128)))
    speck=speck.filter(ImageFilter.GaussianBlur(radius*.6))
    for ox in [-2048,0,2048]:
        for oy in [-2048,0,2048]: dust.alpha_composite(speck,(x-radius*4+ox,y-radius*4+oy))
images['l5_dust']=dust

# Small stars are geometric lights, not large sticker-shaped objects. Exact
# counts and empty borders make both fields repeat without cut-off stars.
for name,count,min_r,max_r,seed in [('l1_stars_far',250,1,2,12),('l2_stars_warm',90,1.5,3,24)]:
    field=blank(SIZES[name]);draw=ImageDraw.Draw(field);rng=random.Random(seed)
    for i in range(count):
        x=rng.randrange(12,field.width-12);y=rng.randrange(12,field.height-12);r=rng.uniform(min_r,max_r)
        color=(255,242,214,rng.randrange(100,240)) if 'warm' in name else (206,225,255,rng.randrange(85,230))
        draw.ellipse((x-r,y-r,x+r,y+r),fill=color)
        if 'warm' in name and i%9==0:
            draw.polygon([(x,y-5),(x+1,y-1),(x+5,y),(x+1,y+1),(x,y+5),(x-1,y+1),(x-5,y),(x-1,y-1)],fill=color)
    images[name]=field

for name,im in images.items():
    assert im.size==SIZES[name],(name,im.size)
    assert im.mode=='RGBA'
    im.save(OUT/(name+'.png'),optimize=True)

# Keep full-resolution PNG masters. The runtime WebP budget applies to these
# independently compressed counterparts; quality is selected by total bytes.
budget=300000
quality_used=None
for quality in [40,35,28,18]:
    for name,im in images.items():
        # Quantize alpha only in WebP copies to avoid expensive noisy alpha planes.
        a=np.asarray(im.getchannel('A'),dtype=np.float32)
        steps=31 if quality>=40 else 15
        if name.startswith(('l2_nebula','l4_ship_beam','l4_ship_belly','l5_dust')):
            a=a.astype(np.uint8)  # Preserve smooth fades without alpha banding.
        else:
            a=(np.rint(a/255*steps)*255/steps).astype(np.uint8)
        web=im.copy();web.putalpha(Image.fromarray(a))
        # PNG is the requested 2x master; WebP uses native on-screen resolution.
        web=web.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS)
        web.save(OUT/(name+'.webp'),quality=quality,method=6,alpha_quality=75)
    total=sum(p.stat().st_size for p in OUT.glob('*.webp'))
    quality_used=quality
    if total<=budget: break

assets=[]
for name,size in SIZES.items():
    count,fps,loop=SPRITES.get(name,(1,0,False))
    pivot=[.5,.85] if 'pod' in name else [0.5,0] if name in ['l4_ship_beam','sp_flame','l4_moon_surface'] else [.5,.5]
    assets.append(dict(name=name,file=name+'.png',label=name.replace('_',' '),width=size[0],height=size[1],
        cellWidth=size[0]//count,cellHeight=size[1],frames=count,fps=fps,loop=loop,pivot=pivot,
        webpWidth=size[0]//2,webpHeight=size[1]//2,
        webpBytes=(OUT/(name+'.webp')).stat().st_size))
manifest=dict(style='2.5D rounded dimensional cartoon; user correction supersedes flat 2D style',
    stage=[1333,750],duration=8.2,webpTotalBytes=total,webpBudgetBytes=budget,
    webpBudgetPassed=total<=budget,webpQuality=quality_used,assets=assets,
    notes=['PNG masters retain full alpha; WebP alpha is quantized for size.',
      'Pod still images are frame 1 of their registered blink sheets.',
      'Generated source artwork is preserved separately.',
      'Lights, stars, shimmer and dust are deterministic geometric effects.',
      'Art is 2.5D rendered imagery, not meshes or a 3D model.',
      '60 fps on a 2 GB Android device requires on-device profiling.'])
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
(ROOT/'manifest.js').write_text('window.MOTHERSHIP_ASSETS='+json.dumps(manifest)+';\n',encoding='utf-8')
print(json.dumps({'assets':len(assets),'webpBytes':total,'budgetPassed':total<=budget,'quality':quality_used}))
