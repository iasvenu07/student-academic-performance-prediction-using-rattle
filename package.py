"""Build the source download and the standalone HTML using only Python's standard library."""
from pathlib import Path
import base64, zipfile, json, re, shutil

P = Path(__file__).resolve().parent
web = P / 'website'
out = P / 'offline'
out.mkdir(exist_ok=True)
shutil.copyfile(P/'Rattle'/'analysis.R', web/'analysis.R')

def uri(f,mime):
    return 'data:'+mime+';base64,'+base64.b64encode((web/f).read_bytes()).decode()
def read(f):
    text = (web/f).read_text(encoding='utf8')
    # The hosted page versions its assets. Offline bundles inline the local copies.
    if f == 'index.html':
        text = re.sub(r'(\.(?:css|js))\?v=[\w.-]+(?=")', r'\1', text)
    return text

# Only publish the public app resources, never local class files.
assets_to_include = [
    'analysis.R', 'app.js', 'data.js', 'dataset.js', 'dm-sans.woff2',
    'FONT-LICENSE.txt', 'index.html', 'mark.svg', 'models.js', 'report.pdf',
    'study.svg', 'styles.css', 'upload.js'
]
with zipfile.ZipFile(web/'source.zip','w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
    for name in ('verify.cjs','check_dataset.cjs','README.txt','make_data.py'):
        z.write(P/name, name)
    z.write(P/'Rattle'/'analysis.R', 'Rattle/analysis.R')
    for name in assets_to_include:
        if name == 'index.html':
            z.writestr('website/index.html',read(name).replace('<script src="app.js">','<script>window.sourceEdition=true;</script>\n  <script src="app.js">'))
        else:
            z.write(web/name, 'website/'+name)
with zipfile.ZipFile(web/'source.zip') as archive:
    assert archive.testzip() is None and len(archive.namelist())==18

html=read('index.html')
html=html.replace('<link rel="stylesheet" href="styles.css">','<style>'+read('styles.css').replace('dm-sans.woff2',uri('dm-sans.woff2','font/woff2'))+'</style>')
html=html.replace('mark.svg',uri('mark.svg','image/svg+xml'))
assets={f:uri(f,mime) for f,mime in [('source.zip','application/zip'),('analysis.R','text/plain'),('report.pdf','application/pdf')]}
html=html.replace('<script src="data.js">','<script>window.localDownloads='+json.dumps(assets)+';</script>\n<script src="data.js">')
for name in ('data.js','models.js','dataset.js','upload.js','app.js'):
    script=read(name).replace('src="study.svg"','src="'+uri('study.svg','image/svg+xml')+'"')
    html=html.replace('<script src="'+name+'"></script>','<script>\n'+script+'\n</script>')
html=html.replace('</body>','<!--\n'+read('FONT-LICENSE.txt')+'\n-->\n</body>')
assert '<script src=' not in html and 'href="styles.css"' not in html
(out/'GradeLab.html').write_text(html,encoding='utf-8')
print('Built', out/'GradeLab.html')
