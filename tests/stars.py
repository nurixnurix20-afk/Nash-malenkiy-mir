"""Revisit the garden, trace its eight lights and export two private keepsakes."""
import os
import shutil
import struct
from pathlib import Path

from playwright.sync_api import sync_playwright


folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
webkit = os.getenv("ENGINE") == "webkit"
errors = []


def shot(name):
    if folder:
        page.wait_for_timeout(2250)
        page.screenshot(path=str(folder / f"stars-{name}.png"))


def export(name, size):
    with page.expect_download() as downloaded:
        page.tap("#skySave")
    png = downloaded.value.path().read_bytes()
    assert png[:8] == b"\x89PNG\r\n\x1a\n" and len(png) > 100000
    assert struct.unpack(">II", png[16:24]) == size
    if folder:
        downloaded.value.save_as(folder / f"stars-{name}.png")


with sync_playwright() as pw:
    if webkit:
        browser = pw.webkit.launch(executable_path=os.getenv("WEBKIT"))
    else:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True,
                            locale="ru-RU", reduced_motion="reduce" if webkit else "no-preference")
    page.set_default_timeout(30000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:210]) if m.type == "error" else None)
    page.goto("http://127.0.0.1:8113/")
    from access import purchase
    purchase(page)
    page.evaluate("localStorage.setItem('semya.mir.demo','[0,1,2,3,4,5,6,7]')")
    page.tap("#starsTour")
    page.tap("#skyAuto")
    page.wait_for_selector("#skySave")
    page.tap("#skyBack")
    assert page.evaluate("!state.active&&!Stars.active&&resume().length===8")
    page.tap("#startGame")
    page.wait_for_function("state.garden && !state.busy && worldLoad.hidden")
    page.tap("#openStars")
    shot("start")
    stars = page.locator("[data-sky-star]")
    lit = page.locator('[data-sky-star][aria-pressed="true"]')
    assert stars.count() == 8 and lit.count() == 0
    for i in [3, 2, 4]:
        stars.nth(i).tap()
    assert lit.count() == 3
    stars.nth(4).tap()
    assert lit.count() == 3 and page.inner_text("#skyHint") == page.evaluate("data.memories[4].title")
    shot("tap")
    page.tap("#skyAuto")
    assert lit.count() == 8
    assert page.inner_text("#skyTitle") == page.evaluate("data.husband + ' и ' + data.wife")
    shot("complete")
    export("portrait", (1080, 1920))
    page.tap("#skyReset")
    assert lit.count() == 0
    page.set_viewport_size(dict(width=1366, height=768))
    page.wait_for_function("decodedScenes.has(scenes[5])")
    shot("sky")
    points = stars.evaluate_all("""keys=>keys.map(b=>{
        const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
    })""")
    page.mouse.move(*points[0])
    page.mouse.down()
    for point in points[1:]:
        page.mouse.move(*point)
    page.mouse.up()
    assert lit.count() == 8
    shot("couple")
    export("landscape", (1600, 900))
    page.keyboard.press("Escape")
    page.wait_for_selector("#starlight", state="detached")
    assert page.evaluate("!Stars.active && state.garden && state.opened.size===8")
    page.tap("#openStars")
    stars.first.press("Enter")
    assert lit.count() == 1
    page.set_viewport_size(dict(width=844, height=390))
    shot("wide")
    page.set_viewport_size(dict(width=320, height=568))
    page.evaluate('data.husband="М".repeat(24);data.wife="Я".repeat(24)')
    page.tap("#skyAuto")
    shot("long")
    assert page.locator("#skyTitle").evaluate("t=>t.scrollWidth<=t.clientWidth+1")
    assert stars.nth(1).bounding_box()["y"] >= page.locator("#skyHeader").evaluate(
        "h=>h.getBoundingClientRect().bottom") - 1
    page.tap("#skyBack")
    assert page.is_visible("#openStars") and not page.is_visible("#starlight")
    assert not errors, errors[:4]
    print(("WebKit" if webkit else "Chromium"), "constellation PASS")
    browser.close()
