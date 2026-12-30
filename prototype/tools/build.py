"""Puts src/ together into one file, index.html. Needs only Python 3.
   python3 tools/build.py          writes index.html
   python3 tools/build.py --check  writes nothing, says whether index.html matches src/"""
import base64,sys
from pathlib import Path
V=Path(__file__).resolve().parent.parent
src=lambda n:(V/'src'/n).read_text(encoding='utf-8')
st,rest=src('page.html').split('</style>',1)
me='data:image/webp;base64,'+base64.b64encode((V/'src/me.webp').read_bytes()).decode()
# the order matters: facts and helpers, the portrait, then the drawing code, and world.js last
parts=[src('kit.js'),'window.ME="'+me+'"']+[src(n+'.js') for n in('engine','many','gl','isles','span','world')]
js='\n'.join('<script>\n'+x+'\n</script>' for x in parts)
out=f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Warisul's Portfolio</title>
<meta name="claude:search" content="A personal site for SM Warisul A. Rafin told by one sheet of land. Shape its horizon, and it folds into software, AI, a website, an app and a bridge as you scroll.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
{st}</style>
{js}
</head>
<body>{rest.rstrip()}
</body>
</html>
'''
f=V/'index.html'
if '--check' in sys.argv:
    ok=f.read_text(encoding='utf-8')==out
    print('index.html matches src/' if ok else 'index.html does NOT match src/: run python3 tools/build.py');sys.exit(not ok)
f.write_text(out,encoding='utf-8');print('wrote',f,len(out.encode()),'bytes')
