from content import *
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH as Align
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT as VA
from docx.shared import Pt, Inches, RGBColor
from docx.enum.style import WD_STYLE_TYPE
import re,sys,subprocess
doc=Document()
doc.core_properties.title=title
doc.core_properties.author='Academic performance project'
doc.core_properties.subject='First-period academic performance and final grades'
s=doc.sections[0]
s.page_height=Inches(11)
s.page_width=Inches(8.5)
s.top_margin=s.bottom_margin=s.left_margin=s.right_margin=Inches(1)
s.header_distance=s.footer_distance=Inches(.47)
typeface='Times New Roman'
black='000000'
blue='1B4357'
muted='394E5A'
def setstyle(style,size=12,bold=False,c=black,space=6,prior=0,leading=1.1):
    style.font.name=typeface
    style.font.size=Pt(size)
    style.font.bold=bold
    style.font.color.rgb=RGBColor.from_string(c)
    fonts=style.element.get_or_add_rPr().rFonts
    for k in list(fonts.attrib):
        if 'theme' in k.lower(): del fonts.attrib[k]
    fmt=style.paragraph_format
    fmt.line_spacing=leading
    fmt.space_before=Pt(prior)
    fmt.space_after=Pt(space)
    for element in style.element.xpath('./w:pPr/w:pBdr|./w:rPr/w:spacing|./w:rPr/w:kern'):
        element.getparent().remove(element)
setstyle(doc.styles['Normal'])
setstyle(doc.styles['Title'],18,True,space=9)
setstyle(doc.styles['Heading 1'],16,True,space=9)
setstyle(doc.styles['Heading 2'],14,True,space=5,prior=7)
for key in ['Evidence','Data row','Footnote Text','Instruction']:
    doc.styles.add_style(key,WD_STYLE_TYPE.PARAGRAPH)
setstyle(doc.styles['Evidence'],10.5,False,muted,4,4,1.04)
setstyle(doc.styles['Footnote Text'],10,False,muted,0,0,1)
setstyle(doc.styles['Data row'],11,False,black,0,0,1.0)
setstyle(doc.styles['Instruction'],12,False,black,8,0,1.08)
setstyle(doc.styles['Footer'],10,False,muted,0,0,1)
setstyle(doc.styles['Header'],10,False,muted,0,0,1)
head=s.header.paragraphs[0]
head.alignment=Align.RIGHT
head.add_run('Educational data mining     /     Rattle project report')
foot=s.footer.paragraphs[0]
foot.alignment=Align.CENTER
field=OxmlElement('w:fldSimple')
field.set(qn('w:instr'),'PAGE')
foot._p.append(field)
def words(para,t):
    for b in re.split(r'(\[\d\])',t):
        if len(b)==3 and b.startswith('['):
            para.add_run('[[FN'+b[1]+']]')
        elif b: para.add_run(b)
def do_table(data):
    h,rows,widths,align=data
    tab=doc.add_table(rows=0,cols=len(h))
    tab.autofit=False
    for col,w in zip(tab.columns,widths):col.width=Inches(w*6.5)
    props=tab._tbl.tblPr
    borders=OxmlElement('w:tblBorders')
    for edge in ('top','bottom','insideV','insideH','left','right'):
        border=OxmlElement('w:'+edge)
        for k,v in {'val':'single','sz':'4','color':'D9D9D9'}.items():border.set(qn('w:'+k),v)
        borders.append(border)
    props.append(borders)
    m=OxmlElement('w:tblCellMar')
    for side,v in [('top',64),('bottom',64),('left',90),('right',90)]:
        side_el=OxmlElement('w:'+side)
        side_el.set(qn('w:type'),'dxa')
        side_el.set(qn('w:w'),str(v))
        m.append(side_el)
    props.append(m)
    for i,row in enumerate([h]+rows):
        tr=tab.add_row()
        rp=tr._tr.get_or_add_trPr()
        rp.append(OxmlElement('w:cantSplit'))
        if i==0:rp.append(OxmlElement('w:tblHeader'))
        for j,(cell,txt,w,a) in enumerate(zip(tr.cells,row,widths,align)):
            cell.width=Inches(w*6.5)
            cell.vertical_alignment=VA.CENTER if data!=variables else VA.TOP
            shade=OxmlElement('w:shd')
            shade.set(qn('w:fill'),blue if not i else ('F0F5F7' if i%2==0 else 'FFFFFF'))
            cell._tc.get_or_add_tcPr().append(shade)
            para=cell.paragraphs[0]
            para.style='Data row'
            para.alignment=Align.RIGHT if a=='r' else Align.LEFT
            para.paragraph_format.keep_with_next= i==0 or i==len(rows)
            run=para.add_run(txt)
            if i==0:
                run.bold=True
                run.font.color.rgb=RGBColor.from_string('FFFFFF')
            if data==confusion and i==len(rows):run.bold=True
for idx,page in enumerate(pages):
    title_p=doc.add_paragraph(page['name'],style='Title' if idx==0 else 'Heading 1')
    title_p.paragraph_format.page_break_before=bool(idx)
    title_p.paragraph_format.keep_with_next=True
    for k,t in page['blocks']:
        if k=='h':
            doc.add_paragraph(t,style='Heading 2')
        elif k in ('p','note'):
            para=doc.add_paragraph(style='Normal' if k=='p' else 'Evidence')
            words(para,t)
        elif k=='step':
            num,tt,desc=t
            para=doc.add_paragraph(style='Instruction')
            para.paragraph_format.left_indent=Inches(.26)
            para.paragraph_format.first_line_indent=Inches(-.26)
            para.paragraph_format.tab_stops.add_tab_stop(Inches(.26))
            para.add_run(str(num)+'.\t'+tt+'. ').bold=True
            words(para,desc)
        elif k in ('table','grade'):do_table(t)

# Add native Word footnotes with hyperlinks and matching relationship records.
from docx.opc.part import XmlPart
from docx.opc.packuri import PackURI
from docx.opc.constants import RELATIONSHIP_TYPE as RT, CONTENT_TYPE as CT

def child(node,tag,**attrs):
    elem=OxmlElement('w:'+tag)
    for attr,value in attrs.items():
        elem.set(qn('w:'+attr),str(value))
    node.append(elem)
    return elem

root=OxmlElement('w:footnotes')
part=XmlPart(PackURI('/word/footnotes.xml'),CT.WML_FOOTNOTES,root,doc.part.package)
doc.part.relate_to(part,RT.FOOTNOTES)
for idx,kind in [(-1,'separator'),(0,'continuationSeparator')]:
    note=child(root,'footnote',type=kind,id=idx)
    child(child(child(note,'p'),'r'),kind)
for i,(txt,link,url) in enumerate(notes,1):
    markers=[e for e in doc.element.iter(qn('w:t')) if e.text=='[[FN'+str(i)+']]']
    assert len(markers)==1
    run=markers[0].getparent()
    run.remove(markers[0])
    child(run.get_or_add_rPr(),'vertAlign',val='superscript')
    child(run,'footnoteReference',id=i)
    para=child(child(root,'footnote',id=i),'p')
    child(child(para,'pPr'),'pStyle',val=doc.styles['Footnote Text'].style_id)
    ref=child(para,'r')
    child(child(ref,'rPr'),'vertAlign',val='superscript')
    child(ref,'footnoteRef')
    before,_,after=txt.partition(link)
    text=child(child(para,'r'),'t')
    text.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
    text.text=' '+before
    anchor=child(para,'hyperlink')
    anchor.set(qn('r:id'),part.relate_to(url,RT.HYPERLINK,is_external=True))
    run=child(anchor,'r')
    child(child(run,'rPr'),'color',val='12665B')
    child(run,'t').text=link
    if after:
        child(child(para,'r'),'t').text=after
target=OUT/'Student Performance Report.docx'
doc.save(target)
print(target)
