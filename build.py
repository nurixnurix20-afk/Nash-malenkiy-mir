"""Rebuild the offline gift template after changes to code or assets. Python 3."""
import base64, json, mimetypes, re
from pathlib import Path

root = Path(__file__).parent
def read(name):
    return (root/name).read_text(encoding="utf-8")
def url(path):
    mime = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    return "data:"+mime+";base64,"+base64.b64encode(path.read_bytes()).decode()

def build():
    files = {f.name:url(f) for f in (root/"assets").iterdir() if f.name != "walk.png" and f.suffix in {".mp3",".webp",".png",".woff2",".svg"}}
    html = re.sub(r'<!-- SITE -->.*?<!-- END SITE -->','',read("index.html"),flags=re.S)
    html = re.sub(r'<script>if .*?giftLoading.*?</script>', '', html)
    html = re.sub(r'<meta property="og:.*?">', '', html)
    html = re.sub(r'<header.*?</header>','',html,flags=re.S)
    html = re.sub(r'<link rel="stylesheet".*?\n','<style>'+read("fonts.css")+read("style.css")+'</style>\n',html)
    html = html.replace('Играть в демо','Открыть подарок')
    html = re.sub(r'<p id="lead">.*?</p>','<p id="lead"></p>',html)
    html = html.split('<script src="story.js">')[0]
    for name in list(files):
        if name.endswith(('.svg','.woff2')) or name in ('portrait.webp','cover.webp'):
            html = html.replace('assets/'+name,files.pop(name))
    html = html.replace('assets/items.png',files["items.png"])
    # These are standard data URLs. No local fetch or network permission needed.
    for license in sorted((root / 'assets').glob('*-license.txt')):
        html += '<!--'+license.read_text(encoding="utf-8").replace('--','—')+'-->'
    html += '<script>/*STORY*/window.bundle='+json.dumps(files)+';</script>'
    html += '<script>'+read("base.js")+'</script><script>'+"\n".join(read(n) for n in ("couple.js","journey.js","game.js"))+'</script></body></html>'
    (root/'gift-template.js').write_text('window.template='+json.dumps(html,ensure_ascii=False)+';',encoding='utf-8')
if __name__ == "__main__":
    build()
