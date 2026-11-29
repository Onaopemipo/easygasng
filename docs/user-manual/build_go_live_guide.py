"""Build the current, standalone EasyGas setup guide using the bundled PDF runtime."""
from pathlib import Path
import re, json, hashlib, html
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Table, TableStyle, Spacer, PageBreak, KeepTogether
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib.utils import ImageReader

ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'docs/user-manual/go-live-step-by-step.md'
OUT=ROOT/'output/pdf/EasyGas-Step-by-Step-Setup-Guide.pdf'
TMP=ROOT/'tmp/pdfs/easygas-setup'
OUT.parent.mkdir(parents=True,exist_ok=True); TMP.mkdir(parents=True,exist_ok=True)
FONT=Path('/Users/philipog/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/poppler/poppler/fonts')
for name,file in [('EasyGas','Ubuntu-R.ttf'),('EasyGas-Bold','Ubuntu-B.ttf'),('EasyGas-Italic','Ubuntu-RI.ttf')]:pdfmetrics.registerFont(TTFont(name,str(FONT/file)))
pdfmetrics.registerFontFamily('EasyGas',normal='EasyGas',bold='EasyGas-Bold',italic='EasyGas-Italic',boldItalic='EasyGas-Bold')
GREEN=colors.HexColor('#073E2E'); LIME=colors.HexColor('#A4CB20'); INK=colors.HexColor('#20382F'); MUTED=colors.HexColor('#61736A'); PALE=colors.HexColor('#F0F5EF'); LINE=colors.HexColor('#D8E2DA'); AMBER=colors.HexColor('#FFF4DC')
W,H=A4; M=48; WIDTH=W-2*M
styles={
 'body':ParagraphStyle('body',allowWidows=0,fontName='EasyGas',fontSize=10.3,leading=14.2,textColor=INK,spaceAfter=7),
 'small':ParagraphStyle('small',fontName='EasyGas',fontSize=9,leading=12.3,textColor=MUTED,spaceAfter=6),
 'section':ParagraphStyle('section',fontName='EasyGas-Bold',fontSize=20,leading=24,textColor=GREEN,spaceAfter=12,spaceBefore=3,keepWithNext=True),
 'minor':ParagraphStyle('minor',fontName='EasyGas-Bold',fontSize=14,leading=18,textColor=GREEN,spaceBefore=12,spaceAfter=8,keepWithNext=True),
 'cell':ParagraphStyle('cell',fontName='EasyGas',fontSize=9.6,leading=13.4,textColor=INK),
 'cellhead':ParagraphStyle('cellhead',fontName='EasyGas-Bold',fontSize=9.5,leading=12.8,textColor=GREEN),
 'bullet':ParagraphStyle('bullet',fontName='EasyGas',fontSize=10.3,leading=14.2,textColor=INK,leftIndent=13,firstLineIndent=-12,spaceAfter=5),
 'number':ParagraphStyle('number',fontName='EasyGas',fontSize=10.3,leading=14.2,textColor=INK,leftIndent=17,firstLineIndent=-17,spaceAfter=6),
}
def clean(s):
 return s.replace('₦','NGN ').replace('\u2014',' - ').replace('\u2013','-').replace('\u2011','-').replace('\u00a0',' ').replace('→',' > ').replace('\u2019',"'").replace('\u2018',"'").replace('\u201c','"').replace('\u201d','"')
def markup(s):
 s=clean(s)
 # Preserve readable labels; relative project links remain in the companion documentation.
 s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:m[1] if not m[2].startswith('https://') else m[1]+' ('+m[2]+')',s)
 s=html.escape(s)
 s=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s)
 s=re.sub(r'`([^`]+)`',r'<b>\1</b>',s)
 return s

def p(s,style='body'):return Paragraph(markup(s),styles[style])
def table(rows):
 n=len(rows[0]); widths=([110,215,WIDTH-325] if n==3 else [145,WIDTH-145])
 body=[[p(c,'cellhead' if i==0 else 'cell') for c in row] for i,row in enumerate(rows)]
 t=Table(body,colWidths=widths,repeatRows=1,hAlign='LEFT')
 t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),PALE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LINEBELOW',(0,0),(-1,0),.75,LINE),('LINEBELOW',(0,1),(-1,-1),.4,LINE),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#FBFCFA')])]))
 return [t,Spacer(1,9)]
def blocks(text):
 lines=text.strip().splitlines(); out=[];i=0
 while i<len(lines):
  line=lines[i].strip()
  if not line:i+=1;continue
  if line.startswith('|'):
   rows=[]
   while i<len(lines) and lines[i].strip().startswith('|'):
    cells=[v.strip() for v in lines[i].strip().strip('|').split('|')]
    if not all(re.fullmatch(r':?-+:?',c) for c in cells):rows.append(cells)
    i+=1
   out.extend(table(rows));continue
  if line.startswith('- '):out.append(p('• '+line[2:],'bullet'));i+=1;continue
  if re.match(r'^\d+\. ',line):out.append(p(line,'number'));i+=1;continue
  paragraph=[line];i+=1
  while i<len(lines) and lines[i].strip() and not lines[i].strip().startswith(('|','- ')) and not re.match(r'^\d+\. ',lines[i].strip()):paragraph.append(lines[i].strip());i+=1
  s=' '.join(paragraph)
  if s.startswith('**Move on when:'):
   t=Table([[p(s)]],colWidths=[WIDTH],hAlign='LEFT');t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),PALE),('BOX',(0,0),(-1,-1),.5,LINE),('LEFTPADDING',(0,0),(-1,-1),12),('RIGHTPADDING',(0,0),(-1,-1),12),('TOPPADDING',(0,0),(-1,-1),10),('BOTTOMPADDING',(0,0),(-1,-1),3)]));out.extend([KeepTogether([out.pop(),t]) if out and isinstance(out[-1],Paragraph) and out[-1].style.name=='body' else t,Spacer(1,10)])
  else:out.append(p(s))
 return out

text=SOURCE.read_text(); parts=re.split(r'^## ([^\n]+)\n',text,flags=re.M)
sections=[(parts[i],parts[i+1]) for i in range(1,len(parts),2)]
class Guide(BaseDocTemplate):
 def __init__(self,*args,**kwargs):
  super().__init__(*args,**kwargs);self.anchors={}
 def afterFlowable(self,f):
  if isinstance(f,Paragraph) and hasattr(f,'toc_key'):
   self.canv.bookmarkPage(f.toc_key);self.canv.addOutlineEntry(f.getPlainText(),f.toc_key,0,False)
   self.notify('TOCEntry',(0,f.getPlainText(),self.page,f.toc_key))
def heading(title,key,minor=False):
 q=p(title,'minor' if minor else 'section');q.toc_key=key;return q

def cover(c,doc):
 c.saveState();c.setFillColor(colors.white);c.rect(0,0,W,H,fill=1,stroke=0)
 c.drawImage(ImageReader(str(ROOT/'apps/web/public/assets/easygas-logo-hd.png')),M,H-116,width=193,height=66,mask='auto',preserveAspectRatio=True,anchor='sw')
 c.setFont('EasyGas-Bold',9);c.setFillColor(MUTED);c.drawString(M,H-139,'OWNER / ADMIN OPERATING GUIDE')
 c.setFillColor(GREEN);c.rect(0,350,W,322,fill=1,stroke=0)
 c.setFillColor(LIME);c.rect(M,618,47,4,fill=1,stroke=0)
 c.setFillColor(colors.white);c.setFont('EasyGas-Bold',38);c.drawString(M,557,'Step-by-step');c.drawString(M,510,'setup guide')
 c.setFont('EasyGas',15);c.drawString(M,465,'Configure EasyGas in the right order.')
 c.setFont('EasyGas',11.5);c.drawString(M,427,'One branch. One vehicle. One delivery team.')
 c.drawString(M,407,'From initial settings to the daily closing routine.')
 cards=[('01','Business settings'),('02','People & equipment'),('03','Daily operations')];gap=10;cw=(WIDTH-2*gap)/3
 for i,(num,label) in enumerate(cards):
  x=M+i*(cw+gap);c.setFillColor(PALE);c.roundRect(x,261,cw,67,7,fill=1,stroke=0);c.setFillColor(GREEN);c.setFont('EasyGas-Bold',17);c.drawString(x+12,300,num);c.setFont('EasyGas',10);c.drawString(x+12,279,label)
 c.setFillColor(AMBER);c.roundRect(M,74,WIDTH,163,7,fill=1,stroke=0)
 q=Paragraph('<b>READ BEFORE COMMERCIAL USE</b><br/><br/>'+markup('This is a preparation and operating guide, not approval to trade. The current client website is a synthetic demo and the payment integration accepts test credentials only. Live phone-order collection needs a supported live integration and separate acceptance. Existing production NO-GO, historical-import hold, retain-all and physical/provider/device gates remain. Use genuine business records and measurements.'),ParagraphStyle('covernote',fontName='EasyGas',fontSize=10.2,leading=14.3,textColor=INK))
 _,h=q.wrap(WIDTH-28,150);q.drawOn(c,M+14,74+163-15-h)
 c.setFillColor(MUTED);c.setFont('EasyGas',8.5);c.drawString(M,45,'26 November 2026  |  Standalone setup guide  |  Edition 1');c.restoreState()
def running(c,doc):
 c.saveState();c.setFillColor(GREEN);c.setFont('EasyGas-Bold',8.4);c.drawString(M,H-34,'EASYGAS  /  SETUP & OPERATIONS');c.setFillColor(MUTED);c.setFont('EasyGas',8.2);c.drawRightString(W-M,H-34,'26 NOVEMBER 2026')
 c.setStrokeColor(LINE);c.setLineWidth(.5);c.line(M,H-44,W-M,H-44);c.line(M,38,W-M,38)
 c.setFont('EasyGas',8);c.drawString(M,24,'Configuration guide - genuine evidence and existing approvals remain required');c.drawRightString(W-M,24,str(doc.page));c.restoreState()
frame=Frame(M,51,WIDTH,H-112,leftPadding=0,bottomPadding=0,rightPadding=0,topPadding=0,id='body')
doc=Guide(str(OUT),pagesize=A4,leftMargin=M,rightMargin=M,topMargin=61,bottomMargin=51,title='EasyGas - Step-by-Step Setup and Operating Guide',author='EasyGas Energy Solutions',subject='Dependency-ordered configuration, roles, order journey and daily checklists')
doc.addPageTemplates([PageTemplate(id='cover',frames=[frame],onPage=cover,autoNextPageTemplate='body'),PageTemplate(id='body',frames=[frame],onPage=running)])
story=[Spacer(1,640),PageBreak(),p('Your setup roadmap','section')]
story.extend(blocks(sections[0][1]));story.append(p('Find each step','minor'))
toc=TableOfContents();toc.levelStyles=[ParagraphStyle('toc',fontName='EasyGas',fontSize=9.4,leading=12.7,textColor=GREEN,spaceBefore=3,spaceAfter=3,rightIndent=12)];toc.dotsMinLevel=0;story.append(toc)
starts={1,11}
for title,body in sections[1:]:
 match=re.match(r'^(\d+)\.\s+(.*)',title)
 if match:
  n=int(match.group(1))
  if n in starts:story.append(PageBreak())
  else:story.append(Spacer(1,11))
  content=blocks(body); head=heading(f'{n:02d}  {match.group(2)}',f'step-{n}')
  if len(content)>1 and all(isinstance(x,Paragraph) for x in content[:2]):
   story.append(KeepTogether([head,*content[:2]]));story.extend(content[2:])
  else:
   story.append(head);story.extend(content)
  if n==10:
   story.append(p('Decide your initial launch scope','minor'))
   story.extend(table([['Record your decision','Business-approved value'],['Branch and accountable owner','________________________________________________'],['Customer order channels','________________________________________________'],['Products / services available','________________________________________________'],['Optional features deferred','________________________________________________']]))
 elif title=='Further detail and source of truth':
  story.append(p('Companion reference','minor'));story.append(p('The editable source and full field reference are held with the project documentation:','small'))
  for label,ref in [('This guide','docs/user-manual/go-live-step-by-step.md'),('All Owner settings','docs/user-manual/owner-settings-complete.md'),('Dispatch and LPG permissions','docs/user-manual/dispatch-setup.md'),('Phone prepayment links','docs/user-manual/phone-order-payments.md'),('Current driver workflow','docs/user-manual/seamless-ordering.md')]:story.append(p(label+': '+ref,'small'))
  story.append(p('Source review does not certify current hosted values. Historical manuals and their evidence remain unchanged. This standalone guide includes the current workflow and role clarifications.','small'))
 else:
  if title=='Commonly confused terms':story.append(PageBreak())
  story.append(heading(title,re.sub(r'\W+','-',title.lower()),minor=True));story.extend(blocks(body))
  if title=='Daily routine after setup':
   story.append(p('Daily shift record','minor'))
   story.append(p('Branch / date: _____________________________________________','small'))
   story.extend(table([['Shift check','Responsible person / actual evidence'],['Opening: stock and available staff','________________________________________________'],['Opening: vehicle, meter and trip','________________________________________________'],['Opening: payments and message delivery','________________________________________________'],['Closing: orders and exceptions','________________________________________________'],['Closing: independent gas / goods / cash reconciliation','________________________________________________'],['Closing: trip ended and duty availability updated','________________________________________________']]))
doc.multiBuild(story)
print(OUT)
