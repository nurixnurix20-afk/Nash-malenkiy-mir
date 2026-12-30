"""Reopen a completed gift, visit every room object, replay scenes and return from the finale."""
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
webkit = os.getenv("ENGINE") == "webkit"
errors = []


def check(browser, w, h):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 1024, locale="ru-RU")
    p.set_default_timeout(25000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:210]) if m.type == "error" else None)
    p.on("dialog", lambda d: d.accept())
    def snap(name, wait=360):
        p.wait_for_timeout(wait)
        assert not errors, errors[:3]
        if folder:
            p.screenshot(path=str(folder / f"{w}-{name}.png"))
    def tap(sel, n=0):
        p.locator(sel).nth(n).tap()
    p.goto("http://127.0.0.1:8113/")
    from access import purchase
    purchase(p)
    p.evaluate("localStorage.setItem('semya.mir.demo','[0,1,2,3,4,5,6,7]')")
    tap("#startGame")
    p.wait_for_function("state.garden && !state.busy")
    p.wait_for_selector("#openHome")
    snap("garden", 1100)
    tap("#openHome")
    p.wait_for_selector(".treasure:visible")
    for zone, ids in [(1,[2,3]), (0,[0,1,4]), (2,[5,6,7])]:
        if p.is_visible("#zones"):
            tap("#zones button", zone)
            snap(f"room{zone}", 1100)
        elif zone == 1:
            snap("room1", 1100)
        for i in ids:
            tap(f'.treasure[data-memory="{i}"]')
            p.wait_for_selector("#panel.memory")
            assert f"{i+1} из 8" in p.inner_text(".turns")
            tap("#ok")
            assert p.is_visible("#roomUI")
        print(w, "objects", ids)
    tap("#roomAlbum")
    assert p.locator("#entries button:enabled").count() == 8
    tap(".dismiss")
    tap("#roomLetters")
    snap("letters")
    for i in range(4):
        tap("#roomNotes button", i+1)
        p.wait_for_selector(f'#sceneText[aria-busy=false][data-chapter="{i}"]')
        snap(f"scene{i}", 2000)
        if i==1 and not webkit:
            with p.expect_download() as shot:
                tap("#sceneShot")
            assert shot.value.path().stat().st_size>100000
            if folder:
                shot.value.save_as(folder/f"{w}-keepsake.png")
        tap("#sceneNext")
    tap("#ok")
    tap("#roomReply")
    p.fill("#replyText", "А я люблю тебя. Давай вечером ещё раз пройдёмся вдвоём?")
    snap("reply")
    if not webkit and w == 390:
        tap("#replyRecord")
        p.wait_for_selector("#replyRecord.live")
        p.wait_for_timeout(800)
        tap("#replyRecord")
        p.wait_for_selector("#replyDownload")
        tap("#replyRemove")
    tap(".dismiss")
    tap("#gardenBack")
    tap("#go")
    p.wait_for_selector("#panel.letter")
    tap("#ok")
    if p.is_visible("#panel.letter"):
        tap("#ok")
    p.wait_for_selector('#sceneText[aria-busy=false][data-chapter="4"]')
    snap("scene4", 2250)
    # The standard ending advances on its own. Do not race its timer.
    p.wait_for_selector("#inside")
    snap("after")
    tap("#inside")
    tap("#roomAlbum")
    tap("#roam button", 2)
    p.wait_for_function("!state.garden && !state.busy && state.chapter === 2")
    assert p.evaluate("state.opened.size") == 8
    tap("#house")
    p.wait_for_selector("#openHome")
    tap("#exit")
    assert not errors, errors[:4]
    print(w, "PASS")
    p.close()

with sync_playwright() as pw:
    if webkit:
        browser = pw.webkit.launch(executable_path=os.getenv("WEBKIT"))
    else:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                    args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    for w,h in [(390,844), (1366,768), (844,390), (320,568), (768,1024), (440,956), (375,812), (430,932), (1920,1080)]:
        if len(sys.argv) > 1 and str(w) not in sys.argv[1:]:
            continue
        check(browser, w, h)
    browser.close()
