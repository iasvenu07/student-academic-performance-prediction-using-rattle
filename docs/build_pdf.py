from content import *
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from xml.sax.saxutils import escape
import re
import os
fonts=Path(os.environ.get('REPORT_FONTS', 'C:/Windows/Fonts'))
for key,name in [('Body','calibri'),('Strong','calibrib'),('Book','georgia'),('Heavy','georgiab')]:
    fm.registerFont(TTFont(key,str(fonts/(name+'.ttf'))))
fm.registerFontFamily('Body',normal='Body',bold='Strong')
W,H=A4
left=46
w=W-2*left
right=left+w
navy='#15344B'
body='#203C4C'
sea='#006E68'
fine='#48606D'
mist='#EDF4F5'
grey='#D2DFE2'
light='#F5F8F9'
rust='#A24527'
orange='#C05B31'
white='#FFFFFF'
sw=fm.stringWidth
def fill(c): C.setFillColor(HexColor(c))
def rect(x,y,b,h,c):
    fill(c)
    C.rect(x,H-y-h,b,h,stroke=0,fill=1)
def text(x,y,t,font='Body',size=11,color=body,align='l'):
    fill(color)
    C.setFont(font,size)
    fn=C.drawString if align=='l' else C.drawRightString if align=='r' else C.drawCentredString
    fn(x,H-y,t)
def line(x,y,x2,y2,c=grey,l=.6):
    C.setStrokeColor(HexColor(c))
    C.setLineWidth(l)
    C.line(x,H-y,x2,H-y2)
def clean(t):
    s=escape(t)
    return re.sub(r'\[([1-4])\]',r'<super>\1</super>',s)
def prose(t,x,y,b,sz=11.6,lead=15.5,color=body,custom=False):
    t=t if custom else clean(t)
    sty=ParagraphStyle('body',fontName='Body',fontSize=sz,leading=lead,textColor=HexColor(color),splitLongWords=False)
    obj=Paragraph(t,sty)
    _,h=obj.wrap(b,1000)
    obj.drawOn(C,x,H-y-h)
    return h+y
def group(data,top,scale):
    heads,rows,pcts,al=data
    cw=[k*w for k in pcts]
    x=[left+sum(cw[:i]) for i in range(len(cw))]
    for i,items in enumerate([heads]+rows):
        bold=i==0 or (data==confusion and i==3)
        f='Strong' if bold else 'Body'
        size=10.7 if i else 10.3
        rowtxt=[simpleSplit(t,f,size,b-16) for t,b in zip(items,cw)]
        h=max(len(z) for z in rowtxt)*12.6+11.2*scale
        rect(left,top,w,h,navy if i==0 else (mist if i%2==0 else white))
        if i:line(left,top+h,right,top+h,grey,.45)
        for j,lines in enumerate(rowtxt):
            align=al[j]
            xpos=x[j]+(cw[j]-8 if align=='r' else 8)
            ink=white if not i else body
            font=f
            if data==confusion and i in (1,2) and j in (1,2):
                ink=sea if i==j else rust
                font='Strong'
            if heads[0]=='Method' and i>1 and j in (2,3,4,5):
                if float(items[j][:-1])==max(float(r[j][:-1]) for r in rows[1:]):ink=sea; font='Strong'
            if data==validation and i and j==4:ink=sea; font='Strong'
            for li,ln in enumerate(lines):
                assert sw(ln,font,size)<=cw[j]-11,(ln,cw[j])
                text(xpos,top+(h-len(lines)*12.6)/2+9.7+li*12.6,ln,font,size,ink,align)
        top+=h
    return top
def gradeplot(data,y,s):
    x=left+94
    wide=w-230
    text(left,y+10,'First-period grade','Strong',10.2,fine)
    text(x,y+10,'Share finishing below 10','Strong',10.2,fine)
    text(right,y+10,'Count','Strong',10.2,fine,'r')
    y+=17
    line(left,y,right,y,grey)
    step=25*s
    for j,(label,n,c,rate) in enumerate(data[1]):
        ypos=y+(j+.5)*step
        highlight=(j==2)
        ink=rust if highlight else navy
        text(left,ypos+3.5,label,'Strong',11.2,ink)
        rect(x,ypos-5,wide,10,mist)
        if int(c):rect(x,ypos-5,wide*int(c)/int(n),10,orange if highlight else sea)
        text(x+wide+49,ypos+3.5,rate,'Strong',11.2,ink,'r')
        text(right,ypos+3.5,c+' of '+n,'Strong' if highlight else 'Body',11.2,ink,'r')
    y+=step*5
    line(left,y,right,y)
    return y
def header(i,page):
    text(left,36,'EDUCATIONAL DATA MINING','Strong',9.6,sea)
    text(right,36,page['label'].upper(),'Strong',9.6,navy,'r')
    line(left,46,right,46,grey,.9)
    rect(left,45.25,50,1.5,sea)
    if i==0:
        text(left,88,'Student Academic Performance','Heavy',26.6,navy)
        text(left,121,'Prediction Using Rattle','Heavy',26.6,sea)
        return 138
    size=min(23.8,w/sw(page['name'],'Heavy',1))
    text(left,88,page['name'],'Heavy',size,navy)
    return 106
def footer(i):
    line(left,H-52,right,H-52)
    text(left,H-33,'Student Academic Performance Prediction Using Rattle','Body',9.6,fine)
    text(right,H-33,f'{i+1}  /  6','Strong',10.2,sea,'r')
    if i in (0,1,2,5):
        idx={0:1,1:2,2:3,5:4}[i]
        t,link,url=notes[idx-1]
        s=escape(t).replace(link,f'<link href="{url}" color="{sea}"><u>{link}</u></link>')
        text(left,H-73,str(idx),'Strong',9.7,sea)
        bt=prose(s,left+13,H-82,w-13,9.45,11.2,fine,True)
        assert bt<=H-56
def section(i,s,pt):
    page=pages[i]
    C.bookmarkPage('s'+str(i))
    C.addOutlineEntry(page['name'],'s'+str(i))
    y=header(i,page)
    for k,t in page['blocks']:
        if k=='h':
            y+=8.4*s
            text(left,y+11,t,'Strong',15,sea)
            y+=13+6*s
        elif k=='p':
            y=prose(t,left,y,w,pt,pt*1.31)+7.4*s
        elif k=='note':
            y=prose(t,left,y+4.5*s,w,9.95,12.2,fine)+6*s
        elif k=='table':y=group(t,y+2*s,s)
        elif k=='grade':y=gradeplot(t,y+2*s,s)
        elif k=='step':
            no,short,desc=t
            if no>1:
                line(left+31,y-5,right,y-5)
            text(left,y+11,f'{no:02d}','Strong',12.8,sea)
            y=prose(f'<font name="Strong" color="{navy}">{short}.</font> '+clean(desc),left+31,y,w-31,pt,pt*1.30,body,True)+12.4*s
    footer(i)
    goal=750 if i in (0,1,2,5) else 774
    print('Section',i+1,'ends',round(y),'of',goal)
    C.showPage()
    return y
file=OUT/'Student Performance Report.pdf'
C=canvas.Canvas(str(file),pagesize=A4,pageCompression=1)
C.setTitle(title)
C.setAuthor('Academic performance project')
C.setSubject('First-period grades, student support and prediction in Rattle')
C.setCreator('ReportLab')
for i,(s,pt) in enumerate([(1.26,12.1),(1.09,11.8),(1.04,11.6),(1.16,11.9),(1.21,12.1),(1.28,12.0)]):
    section(i,s,pt)
C.save()
