"""Seasonal outfits, private hint, free exploration and album re-entry."""
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:8113/"
folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
webkit = os.getenv("ENGINE") == "webkit"


def exercise(browser, w, h):
    errors = []
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 1024,
                         locale="ru-RU", reduced_motion="reduce" if webkit else "no-preference")
    p.set_default_timeout(20000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:180]) if m.type == "error" else None)

    def shot(name, ms=220):
        p.wait_for_timeout(ms)
        assert not errors, (name, errors[:2])
        assert p.evaluate("document.body.scrollWidth <= innerWidth+1"), name
        if folder:
            p.screenshot(path=str(folder / f"{w}-{name}.png"))

    def wake():
        if p.evaluate("$('quietUI').classList.contains('asleep')"):
            p.touchscreen.tap(22, h // 2)
            p.wait_for_timeout(620)

    def ready():
        p.wait_for_function("Quiet.active && !$('quietPhoto').disabled && worldLoad.hidden")
        assert not p.is_visible('#controls') and not p.is_visible('#hud')
        assert p.evaluate("!$('quietUI').scrollWidth || $('quietUI').scrollWidth<=innerWidth+2")

    p.goto(url)
    from access import purchase
    purchase(p)
    p.evaluate("localStorage.setItem('semya.mir.demo','[0,1]')")
    p.locator('.dawnSample').scroll_into_view_if_needed()
    p.wait_for_function("document.fonts.ready")
    shot("sample", 700)
    p.tap("#quietTour")
    ready()
    shot("dawn", 2120)
    if not webkit:
        p.wait_for_selector("#quietUI.asleep",timeout=23000)
        wake()
    with p.expect_download() as save:
        p.tap("#quietPhoto")
    assert save.value.suggested_filename.endswith(".png")
    p.tap("#quietHide")
    assert p.evaluate("$('quietUI').classList.contains('asleep')")
    wake()
    p.tap("#quietAct")
    p.touchscreen.tap(w * .86, h * .79)
    p.wait_for_function("!state.walking && state.target===null && state.pos>.53")
    wake()
    p.tap("#quietAct")
    p.wait_for_function("!state.walking && $('quietAct').textContent==='Пройтись'")
    for n in (0,1,2,3,5,6,7):
        # Wake the overlay before selecting another place, also on slow software renderers.
        p.touchscreen.tap(22, max(75,int(h*.22)))
        p.tap('#placesButton')
        assert p.locator("[data-spot]").count()==8
        if n==0:
            shot('places',520)
        p.tap(f'[data-spot="{n}"]')
        ready()
        if n == 5:
            p.touchscreen.tap(w*.48,h*.625)
        if n in (0,3,7):
            p.wait_for_timeout(880)
        shot("rest"+str(n), 630)
        assert not p.is_visible(".treasure") and not p.is_visible("#openStars")
    if w >= 1024:
        # Exercise mouse wakeup on desktop after the controls disappear.
        if not webkit:
            p.wait_for_selector("#quietUI.asleep",timeout=23000)
        p.mouse.move(110, 150)
        p.mouse.move(160, 185)
    else:
        p.touchscreen.tap(22, max(75,int(h*.22)))
    p.wait_for_selector("#quietUI:not(.asleep)")
    p.tap('#quietBack')
    assert p.evaluate("!state.active&&resume().length===2")
    print(w, "8 places, photo, walk, sit, progress OK")
    if w == 390:
        # Legacy builds have two fewer settings per person.
        assert p.evaluate("""() => {
          const old=Couple.initial().map(part=>part.slice(0,-2));
          return Couple.valid(old) && Couple.valid(Couple.upgrade(old)) && Couple.upgrade(old)[0].length===12;
        }""")
        p.locator("[data-edit]").first.tap()
        p.fill('#husband','Рамиль')
        p.fill('#wife','Саида')
        p.tap('#detailMode')
        for n in (0,1,2,3):
            p.locator('#seasonFit button').nth(n).tap()
            p.wait_for_function(f'fitSeason==={n}&&scenes[{n}].naturalWidth')
        p.locator('#closetTabs button').nth(1).tap()
        p.locator('#options fieldset').last.locator('button').last.tap()
        shot('fitting',520)
        p.tap('#seasonal')
        assert p.evaluate("draft.seasonal===false")
        p.tap('#nextStep')
        p.tap('#nextStep')
        p.tap('#personalPanel summary')
        assert not p.is_visible('#showSurprise')
        msg="В кармане пальто тебя ждёт ещё один конверт. <Для нас>"
        p.fill('#surprise',msg)
        p.tap('#showSurprise')
        assert p.inner_text('.giftMessage') == msg
        shot("note",740)
        p.tap('#ok')
        p.tap('#makeLink')
        p.wait_for_selector('#giftUrl')
        link=p.input_value('#giftUrl')
        assert '#gift3=' in link and msg not in link
        p.goto(link)
        p.wait_for_selector('#openSeal')
        assert p.evaluate("story.surprise") == msg and p.evaluate("story.seasonal===false")
        p.tap('#openSeal')
        p.tap('#intoGame')
        p.wait_for_function("state.active && !state.busy && worldLoad.hidden")
        p.evaluate("""() => {
          state.opened=new Set([0,1,2,3,4,5,6,7]);enter(3,true,false);
          data.introAudio=asset('1.mp3');data.finalAudio=asset('2.mp3');
        }""")
        p.wait_for_selector('#openStars')
        p.tap('#openHome')
        p.tap('#roomLetters')
        p.locator('#roomNotes button').filter(has_text='Ещё один сюрприз').tap()
        assert p.inner_text('.giftMessage') == msg
        p.tap('#ok')
        p.tap('#panel .dismiss')
        p.tap('#roomAlbum')
        p.tap('#albumQuiet')
        ready()
        p.tap('#quietListen')
        p.locator('#quietTracks button').first.tap()
        p.wait_for_function("!$('quietAudio').paused")
        shot('listening')
        p.tap('#closeListen')
        p.tap('#quietBack')
        p.wait_for_selector('#roomUI')
        assert p.evaluate("state.room && state.opened.size===8 && $('quietAudio').paused")
        p.tap('#gardenBack')
        p.evaluate('Moments.end(data)')
        p.wait_for_selector('#take')
        shot("souvenir")
        p.tap("#revealGift")
        assert p.inner_text('.giftMessage') == msg
        p.tap("#ok")
        p.tap("#stay")
        ready()
        p.tap("#quietBack")
        assert p.evaluate("state.garden && !state.room && state.opened.size===8")
        print(w, "legacy, surprise, voice and return OK")
    assert not errors, errors[:3]
    p.close()

with sync_playwright() as pw:
    browser = (pw.webkit.launch(executable_path=os.getenv("WEBKIT")) if webkit else
               pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium")))
    for w,h in [(390,844),(1366,768),(844,390),(320,568)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            exercise(browser,w,h)
    browser.close()
