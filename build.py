# Bundles src/hub.html + src/social.js + games/*.html + covers/*.jpg into one self-contained index.html
import json, base64, io, os
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))
s=open(f'{R}/src/hub.html').read()
ids=['beat-block','lantern-lane','deepdown','koi-pond','kapow-city']
games={i:open(f'{R}/games/{i}.html').read() for i in ids}
covers={}
for i in ids:
    im=Image.open(f'{R}/covers/{i}.jpg').convert('RGB').resize((800,500),Image.LANCZOS);b=io.BytesIO();im.save(b,'JPEG',quality=78)
    covers[i]='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
def rep(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
rep('<iframe src="games/lantern-lane.html#demo"','<iframe id="demo"')
rep('<img src="covers/${g.id}.jpg"','<img src="${COVERS[g.id]}"')
rep("if(!frame.src.endsWith('games/'+g.id+'.html')){frame.src='games/'+g.id+'.html'}","if(cur!==g.id){cur=g.id;frame.src=gameURL(g.id)}")
rep("pl.hidden=true;frame.src='about:blank';","pl.hidden=true;cur='';frame.src='about:blank';")
data='const GAMES='+json.dumps(games).replace('</','<\\/')+';\nconst COVERS='+json.dumps(covers)+';\n'
helper="let cur='';const urls={};function gameURL(id){if(!urls[id])urls[id]=URL.createObjectURL(new Blob([GAMES[id]],{type:'text/html'}));return urls[id]}\ndocument.getElementById('demo').src=gameURL('lantern-lane')+'#demo';\n"
rep("<script>\n{\nconst $=s=>document.querySelector(s);","<script>\n"+data+"{\n"+helper+"const $=s=>document.querySelector(s);")
cfg_path=f'{R}/src/firebase-config.json'
cfg=json.dumps(json.load(open(cfg_path))) if os.path.exists(cfg_path) else 'null'
social=open(f'{R}/src/social.js').read()
assert '</script' not in social
rep('<script>window.FIREBASE_CONFIG=null</script>\n<script src="social.js"></script>','<script>window.FIREBASE_CONFIG='+cfg+'</script>\n<script>\n'+social+'</script>')
print('Firebase:', 'on' if cfg!='null' else 'off (no src/firebase-config.json)')
open(f'{R}/index.html','w').write(s)
print('index.html',round(len(s)/1024),'KB')
