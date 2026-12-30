"""Revisit the swing before and after the house appears. Check gaze, touch and replay."""
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from access import purchase

folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
webkit = os.getenv("ENGINE") == "webkit"

def visit(browser, w, h):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 1024,
                         locale="ru-RU", reduced_motion="no-preference")
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:210]) if m.type == "error" else None)
    def snap(name,ms=200):
        if folder:
            p.wait_for_timeout(ms)
            p.screenshot(path=str(folder / f"{w}-{name}.png"))
        assert not errors, (name,errors[:2])
    p.goto('http://127.0.0.1:8113/')
    purchase(p)
    p.evaluate("""() => {
      const s={...freshGift(),husband:'Марат',wife:'Саида',to:'husband',theme:6};
      Object.assign(s, Letters.build(s));
      startGame(s);
      state.opened=new Set([0,1,2,3]);
      enter(1,true,false);
    }""")
    p.wait_for_selector('#sitSwing')
    p.wait_for_function('worldLoad.hidden && !state.busy')
    assert p.evaluate("Yard.gaze(growAt+1250)>.99 && Yard.gaze(growAt+3550)===0")
    snap("glance",820)
    snap("garden",2200)
    point=p.evaluate("()=>{const q=Garden.layout(view());return [q.x*world.clientWidth/world.width,q.y*world.clientHeight/world.height]}")
    p.touchscreen.tap(*point)
    p.wait_for_selector("#yardBack")
    snap("swing",1450)
    assert p.is_hidden('#hud')
    p.tap('#summerAgain')
    assert "4 из 4" in p.inner_text('.turns')
    p.tap('#ok')
    assert p.is_visible('#yardBack')
    p.tap('#yardBack')
    p.tap('#gifts button:nth-child(4)')
    p.tap('#ok')
    p.evaluate('state.opened=new Set([0,1,2,3,4,5,6,7]);enter(3,true,false)')
    p.wait_for_selector('#openHome')
    p.wait_for_selector('#sitSwing')
    snap("night",1250)
    assert p.evaluate("""() => {
      const boxes=["sitSwing","openStars","openHome"].map(id=>$(id).getBoundingClientRect());
      return boxes.every((a,i)=>a.left>=0 && a.right<=innerWidth+1 && boxes.every((b,j)=>
         i===j||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top));
    }"""), w
    p.tap('#sitSwing')
    p.keyboard.press('Escape')
    p.tap('#openHome')
    p.wait_for_selector('.treasure:visible')
    if p.is_visible("#zones"):
        p.locator('#zones button').first.tap()
    p.wait_for_selector('.treasure[data-memory="0"]:visible')
    snap("cup",920)
    assert "Чашка" in p.get_attribute('.treasure[data-memory="0"]','aria-label')
    p.tap('.treasure[data-memory="0"]')
    assert 'чай' in p.inner_text('#panel').lower()
    p.tap('#ok')
    p.tap('#roomLetters')
    assert 'Весенний чай' in p.inner_text('#roomNotes') and 'Тёплый шарф' in p.inner_text('#roomNotes')
    for ch in [0,2,3]:
        p.locator('#roomNotes button').nth(ch+1).tap()
        p.wait_for_selector('#sceneText[aria-busy=false]')
        assert 'Твоя Саида' in p.inner_text('#sceneBy')
        snap(f"replay{ch}",2050)
        p.tap('#sceneNext')
    p.tap('#ok')
    p.tap('#gardenBack')
    p.tap('#exit')
    assert not errors,errors[:3]
    assert p.is_visible('#editor')
    print("PASS swing, gaze, memories and room scenes",w,h)
    p.close()

with sync_playwright() as pw:
    browser = (pw.webkit.launch(executable_path=os.getenv("WEBKIT")) if webkit else
               pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium")))
    for w,h in [(390,844),(1366,768),(844,390),(320,568),(768,1024)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            visit(browser,w,h)
    browser.close()
