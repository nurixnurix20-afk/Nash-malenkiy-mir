"""Rebuild the download template, optionally export the full editor as one HTML."""
import argparse
import base64
import json
import mimetypes
import re
from pathlib import Path

root = Path(__file__).parent
assets = root / "assets"
game = ("base.js", "sound.js", "couple.js", "journey.js", "activities.js", "reply.js", "director.js", "hearth.js", "nature.js", "stars.js", "together.js", "tea.js", "garden.js", "yard.js", "game.js", "keepsake.js")


def read(name):
    return (root / name).read_text(encoding="utf-8")


def url(path):
    mime = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    return "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode()


def inline(files):
    html = re.sub(r'<meta property="og:.*?">', '', read("index.html"))
    css = "".join(read(f) for f in ("fonts.css", "style.css", "activities.css", "studio.css", "personal.css", "reply.css", "home.css", "together.css", "stars.css", "tea.css", "stories.css"))
    html = re.sub(r'<link rel="stylesheet"[^>]+>', '', html).replace('</head>', '<style>' + css + '</style></head>')
    for name in sorted(files):
        if name.endswith(('.svg', '.woff2')) or name in ('portrait.webp', 'cover.webp', 'items.png'):
            html = html.replace('assets/' + name, files[name])
    licenses = "".join('<!--' + f.read_text(encoding="utf-8").replace('--', '—') + '-->'
                       for f in sorted(assets.glob('*-license.txt')))
    return html.replace('<body>', '<body>' + licenses)


def script(code):
    assert '</script' not in code.lower()
    return '<script>' + code + '</script>'


def payload(files):
    return json.dumps({k: v for k, v in files.items() if not k.endswith(('.svg', '.woff2'))
                       and k not in ('portrait.webp', 'cover.webp')})


def gift(files):
    html = re.sub(r'<!-- SITE -->.*?<!-- END SITE -->', '', inline(files), flags=re.S)
    html = re.sub(r'<script>if .*?giftLoading.*?</script>', '', html)
    html = re.sub(r'<header.*?</header>', '', html, flags=re.S)
    html = re.sub(r'<section id="uncover".*?</section>', '', html, flags=re.S)
    html = html.replace('Играть в демо', 'Открыть подарок')
    html = re.sub(r'<p id="lead">.*?</p>', '<p id="lead"></p>', html)
    html = html.split('<script src="story.js">')[0]
    html += script('/*STORY*/window.bundle=' + payload(files) + ';')
    html += ''.join(script(read(name)) for name in game)
    return html + '</body></html>'


def build(studio=None):
    files = {f.name: url(f) for f in sorted(assets.iterdir()) if f.name != "walk.png"
             and f.suffix in {".mp3", ".webp", ".png", ".woff2", ".svg"}}
    template = gift(files)
    assert template.count("/*STORY*/") == 1
    (root / 'gift-template.js').write_text('window.template=' + json.dumps(template, ensure_ascii=False) + ';',
                                          encoding='utf-8')
    if studio:
        # Share the game assets with the export template, so the browser reads them only once.
        embedded = set(json.loads(payload(files)))
        refs = {k: '@@' + k + '@@' if k in embedded else v for k, v in files.items()}
        text = json.dumps(gift(refs), ensure_ascii=False).replace('<', r'\u003c')
        init = 'window.bundle=' + payload(files) + ';window.template=' + text
        init += '.replace(/@@([\\w.-]+)@@/g,(_,name)=>window.bundle[name]);'
        html = inline(files).replace('<script src="story.js">', script(init) + '<script src="story.js">')
        html = re.sub(r'<script src="([a-z]+\.js)(?:\?[^"]*)?"></script>', lambda m: script(read(m[1])), html)
        assert '<script src=' not in html
        Path(studio).write_text(html, encoding="utf-8")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--studio', help='Output path for the full standalone editor')
    build(cli.parse_args().studio)
