# lays out what snap.js saved, and puts the pictures on one sheet: snap.py dir out.png cols scale [names]
import sys,json,re,io,os,logging
import weasyprint,pypdfium2 as pf
from PIL import Image
logging.getLogger('weasyprint').setLevel(logging.CRITICAL)
D,out,cols,sc=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]);names=sys.argv[5:] or sorted(f[:-5] for f in os.listdir(D) if f.endswith('.json'))
def media(css,W,H):
    o='';i=0
    while 1:
        m=re.compile(r'@(media|keyframes)([^{]*)\{').search(css,i)
        if not m:return o+css[i:]
        o+=css[i:m.start()];j=m.end();n=1
        while n:n+={'{':1,'}':-1}.get(css[j],0);j+=1
        b=css[m.end():j-1];c=m.group(2);ok=m.group(1)=='media' and 'reduced' not in c
        for k,a,v in re.findall(r'(max|min)-(width|height):(\d+)px',c):
            x=W if a=='width' else H;ok=ok and (x<=int(v) if k=='max' else x>=int(v))
        if ok:o+=media(b,W,H)
        i=j
ims=[]
for n in names:
    d=json.load(open(f'{D}/{n}.json'));W,H=d['W'],d['H']
    css=media(d['css'],W,H)
    un=lambda t:re.sub(r'(-?(?:\d+\.?\d*|\.\d+))rem\b',lambda m:f"{float(m[1])*16:.2f}px",re.sub(r'(-?(?:\d+\.?\d*|\.\d+))([sd]?vh|vw)\b',lambda m:f"{float(m[1])*(W if m[2]=='vw' else H)/100:.2f}px",t))
    css=un(css).replace('clip-path','x-cp')
    btn=lambda t:re.sub(r'</button>','</span>',re.sub(r'<button',r'<span data-btn=""',t))
    unb=lambda t:btn(''.join(x if x.startswith('data:') else un(x) for x in re.split(r'(data:image[^"]+)',t)))
    css=re.sub(r'(?<![-\w#.])button(?![-\w])','[data-btn]',css)
    ex=f"[data-btn]{{display:inline-block}}@page{{size:{W}px {H}px;margin:0}}html,body{{margin:0;background:#445}}body{{position:relative;width:{W}px;height:{H}px;overflow:hidden}}section{{position:absolute!important;inset:0;height:auto!important}}.st{{position:absolute!important;height:{H}px}}img.cv{{width:100%;image-rendering:pixelated;display:block}}.ta{{font-family:'Instrument Serif';font-size:40px;border-bottom:2px solid;min-height:2.4em;opacity:.7}}#ndx{{background:#ebe5d6!important}}.rd{{background:#141318}}header{{position:absolute!important}}#map header{{position:static!important}}dialog{{display:block;position:absolute!important;color:#262433}}"+("#brief{left:0;right:0;margin:20px auto}" if d['dg'] else '')
    h=f"<html style=\"{d['rs']}\"><head><style>{css}\n{ex}</style></head><body>{unb(d['b'])}</body></html>"
    p=pf.PdfDocument(weasyprint.HTML(string=h).write_pdf())[0].render(scale=sc*4/3).to_pil().convert('RGB');ims.append(p)
w=max(i.width for i in ims);h=max(i.height for i in ims);R=-(-len(ims)//cols);S=Image.new('RGB',(cols*(w+6),R*(h+6)),'#fff')
for k,i in enumerate(ims):S.paste(i,(k%cols*(w+6),k//cols*(h+6)))
S.save(out)
