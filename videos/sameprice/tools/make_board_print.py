#!/usr/bin/env python3
"""Hand-drawn vector print (silkscreen) of the Gigabyte B550M K, placed on the official top view's grid (photo px, 1227 = 244 mm).
Writes assets/tex/board_silk.png (4096) and board_bump.png."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
N=4096; S=N/1227; SS=2; W=N*SS; k=S*SS
mask=Image.new('L',(W,W),0); d=ImageDraw.Draw(mask)
P=lambda pts:[(x*k,y*k) for x,y in pts]
def band(a,b,w): d.line(P([a,b]),fill=255,width=int(w*k))
def hatch(poly,sp=8.5,lw=2.6,ang=1):
    hm=Image.new('L',(W,W),0); hd=ImageDraw.Draw(hm)
    for c in np.arange(-W,2*W,sp*k): hd.line([(c,0),(c-W*ang,W)] if ang>0 else [(c,0),(c+W,W)],fill=255,width=int(lw*k))
    pm=Image.new('L',(W,W),0); ImageDraw.Draw(pm).polygon(P(poly),fill=255); mask.paste(255,(0,0),ImageChops.multiply(hm,pm))
band((117,761),(515,239),7); band((859,49),(736,368),9); band((405,331),(503,209),13); band((430,345),(522,232),6)
band((245,1055),(429,957),7); band((429,957),(660,957),5); band((40,1010),(330,1052),6); band((330,1052),(420,1120),6)
band((1018,797),(1055,859),6); band((1055,859),(982,1018),6); band((982,1018),(1215,932),6); band((705,712),(982,785),6); band((620,1045),(700,1150),5)
band((60,560),(117,520),4); band((560,200),(640,120),4); band((800,640),(860,600),4)
hatch([(133,577),(313,405),(368,423),(184,632)]); hatch([(638,117),(797,0),(890,0),(700,130)]); hatch([(736,405),(859,294),(859,577),(755,577)])
hatch([(491,761),(687,712),(687,736),(515,785)]); hatch([(282,982),(417,847),(442,859),(307,1000)]); hatch([(1031,859),(1215,785),(1215,1055),(1104,1055)])
hatch([(430,860),(560,860),(540,900),(410,900)],ang=-1)
for x,y in [(834,31),(1209,31),(49,816),(834,816),(1209,816),(834,1147),(49,1030)]:
    d.ellipse(((x-17)*k,(y-17)*k,(x+17)*k,(y+17)*k),outline=255,width=int(7*k))
B='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'; R='/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
def txt(s,x,y,size,font=B,rot=0):
    fo=ImageFont.truetype(font,int(size*k)); w=int(fo.getbbox(s)[2]+8); h=int(size*k*1.3)
    t=Image.new('L',(w,h),0); ImageDraw.Draw(t).text((4,0),s,font=fo,fill=255)
    if rot: t=t.rotate(rot,expand=True,resample=Image.BICUBIC)
    mask.paste(255,(int(x*k),int(y*k)),t)
txt("B550M K",322,642,26); txt("GIGABYTE",652,650,17); txt("DDR4",808,600,17,rot=90); txt("Socket AM4",834,520,17,rot=90)
txt("Ultra Durable",1198,640,15,rot=90); txt("ErP Ready",1198,515,15,rot=90); txt("PCIEX16",176,770,9,R); txt("M2A_CPU",700,690,8,R,rot=90)
txt("CPU_FAN",770,724,8,R); txt("BAT",280,880,8,R,rot=90); txt("PCIEX1_1",250,1098,8,R)
txt("ATX_12V",304,6,8,R); txt("M2B_SB",640,1000,8,R); txt("CLR_CMOS",870,1130,8,R); txt("REV: 1.0",20,1080,8,R,rot=90); txt("M_BIOS",218,580,8,R)
for s_,x in [("F_AUDIO",86),("SYS_FAN1",296),("TPM",440),("F_USB1",592),("USB3.2",712),("F_PANEL",860)]: txt(s_,x,1212,8,R)
for x0,y0,x1,y1 in [(180,170,240,230),(180,250,240,300),(410,460,470,520),(560,520,600,560),(1100,560,1150,610),(1100,640,1150,690),(470,1050,610,1170),(140,1110,190,1160),(225,600,250,640)]:
    d.rectangle((x0*k,y0*k,x1*k,y1*k),outline=255,width=int(2*k))
mask=mask.resize((N,N),Image.LANCZOS); mk=np.asarray(mask).astype(np.float32)[...,None]/255
rng=np.random.default_rng(5)
noise=np.asarray(Image.fromarray((rng.random((1024,1024))*255).astype(np.uint8)).resize((N,N),Image.BILINEAR).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[...,None]
base=np.array([14,15,17],np.float32)+(noise/255-0.5)*3
out=base*(1-mk)+np.array([122,124,129],np.float32)*mk
Image.fromarray(out.clip(0,255).astype(np.uint8)).save('assets/tex/board_silk.png',optimize=True)
Image.fromarray((mk[...,0]*110+20).astype(np.uint8)).resize((2048,2048),Image.LANCZOS).save('assets/tex/board_bump.png')
print('ok')
