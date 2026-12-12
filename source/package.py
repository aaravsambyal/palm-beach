from pathlib import Path
import base64, json, zipfile, re
base=Path('public')
def uri(path, kind):
    return 'data:'+kind+';base64,'+base64.b64encode(path.read_bytes()).decode()
html=(base/'index.html').read_text()
css=(base/'style.css').read_text()
for f in base.glob('assets/fonts/*.woff2'):
    css=css.replace(str(f.relative_to(base)),uri(f,'font/woff2'))
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=re.sub(r'<a href="palm-shift.zip".*?</a>','',html)
models={str(f.relative_to(base)):uri(f,'model/gltf-binary') for f in base.glob('assets/*/*.glb')}
code=(base/'game.js').read_text()
html=html.replace('<script defer src="game.js"></script>','<script>window.glbData='+json.dumps(models)+'</script><script>'+code+'</script>')
Path('Palm Shift.html').write_text(html)
with zipfile.ZipFile(base/'palm-shift.zip','w',zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    for f in ['README.md','Palm Shift.html','THREE-LICENSE.txt']:
        z.write(f)
    for f in ['README.md','game.js','scenery.js','generate.mjs','package.json','package-lock.json','package.py','THREE-LICENSE.txt']:
        z.write(f,'source/'+f)
    for f in base.rglob('*'):
        if f.is_file() and f.suffix!='.zip':
            z.write(f,'source/'+str(f))
print(len(models),'models packaged')
