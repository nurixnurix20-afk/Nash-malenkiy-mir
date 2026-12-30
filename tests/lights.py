"""Both routes through the shared winter garland. A cancelled press never wins later."""
import os
import shutil
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
webkit = os.getenv("ENGINE") == "webkit"


def visit(browser, w, h):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 1024,
                         locale="ru-RU", reduced_motion="reduce" if webkit else "no-preference")
    errors = []
    p.set_default_timeout(22000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:210]) if m.type == "error" else None)
    p.goto("http://127.0.0.1:8113/")
    from access import purchase
    purchase(p)
    p.evaluate("localStorage.setItem('semya.mir.demo','[0,1,2,3,4,5]')")
    p.tap("#startGame")
    p.wait_for_function("!state.busy && state.chapter===3 && worldLoad.hidden")
    p.tap("#go")
    p.wait_for_selector(".act-lamp")
    lamps = p.locator(".act-lamp")
    assert lamps.count()==5
    p.wait_for_timeout(570)
    if folder:
        p.screenshot(path=str(folder / f"{w}-garland.png"))
    for el in lamps.all():
        box = el.bounding_box()
        assert box['width']>=43 and box['x']>=0 and box['x']+box['width']<=w+1
        assert el.evaluate("""b=>{const r=b.getBoundingClientRect();
            return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
    lamps.first.tap()
    p.wait_for_timeout(690)
    assert p.locator(".act-lamp.lit").count()==1
    if w==390:
        p.tap(".act-back")
        p.tap("#go")
        p.wait_for_selector(".act-lamp")
        assert p.locator(".act-lamp.lit").count()==0
    if w == 320:
        for b in lamps.all():
            b.tap()
    else:
        pos=lamps.nth(2).bounding_box()
        p.mouse.move(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
        p.mouse.down()
        p.wait_for_selector(".sharing-light")
        p.mouse.up()
        if not webkit and folder:
            p.wait_for_timeout(520)
            p.screenshot(path=str(folder / f"{w}-lit.png"))
    p.wait_for_selector('#ok')
    assert p.evaluate("state.opened.size===7 && state.opened.has(6)")
    assert not errors, errors[:2]
    print(w,h,'PASS')
    p.close()

with sync_playwright() as pw:
    browser = (pw.webkit.launch(executable_path=os.getenv("WEBKIT")) if webkit else
               pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium")))
    for w,h in [(390,844),(1366,768),(844,390),(320,568)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            visit(browser,w,h)
    browser.close()
