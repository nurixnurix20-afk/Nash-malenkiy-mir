"""Public sample -> both perspectives -> demo purchase -> fresh recipient -> reset."""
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

def visit(browser, w, h):
    errors = []
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 1024,
                         locale="ru-RU", reduced_motion="reduce")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:210]) if m.type == "error" else None)
    def snap(name):
        assert not errors, (name, errors[:2])
        assert p.evaluate("""() => document.documentElement.scrollWidth <= innerWidth+1 &&
            $('purchase').scrollWidth <= $('purchase').clientWidth+1"""), name
        if folder:
            p.wait_for_timeout(300)
            p.screenshot(path=str(folder / f"{w}-{name}.png"))
    p.goto(url)
    assert p.evaluate('Shop.locked')
    assert p.locator('[data-edit]:visible,.feature:visible,#examples:visible,#quietTour:visible').count()==0
    snap("storefront")
    p.locator('.season').nth(1).tap()
    assert p.is_visible('#mockBuy') and not p.is_visible('#game')
    p.tap('#closeOrder')
    p.tap('#startGame')
    snap("choice")
    for to in ['wife','husband']:
        p.tap('[data-trial='+to+']')
        p.wait_for_selector('#go')
        assert p.evaluate("isTrial() && remaining().join()==='0'") and p.locator('.hot').count()==1
        assert p.locator('#journal:visible,#house:visible,#hiddenStar:visible').count()==0
        assert ('чашку' if to=='husband' else 'цветок') in p.inner_text('#go')
        p.tap('#go')
        p.wait_for_selector('#skip')
        if to=='wife':
            for j in range(3):
                p.locator('.act-flower').nth(j).tap()
            p.tap('.act-action')
        else:
            assert p.is_disabled('.pour')
            p.locator('.teaBar button').nth(1).tap()
            snap("flavour")
            p.tap('.pour')
        p.wait_for_selector('#sceneText[aria-busy=false]')
        assert ('Твой Юсуф' if to=='wife' else 'Твоя Амина') in p.inner_text('#sceneBy')
        snap("scene-"+to)
        p.tap('#sceneNext')
        p.wait_for_selector('#ok')
        assert p.is_hidden('#panel .gain')
        if to=='husband':
            assert 'чай' in p.inner_text('#panel').lower()
        snap("post-"+to)
        p.tap('#ok')
        p.wait_for_selector('#mockBuy')
        assert not p.evaluate("state.active || localStorage.getItem('semya.mir.demo')")
        if to=='wife':
            p.tap('#retryTrial')
    snap("offer")
    p.tap('#mockBuy')
    snap("purchased")
    assert not p.evaluate("Shop.locked")
    p.tap('#createNow')
    assert p.evaluate("draft.to==='husband'")
    p.fill('#wife','Саида')
    p.fill('#husband','Марат')
    p.tap('#nextStep')
    p.tap('#makeLink')
    p.wait_for_selector('#giftUrl')
    link = p.input_value('#giftUrl')
    p.tap('#edClose')
    p.reload()
    p.wait_for_function('restoredDraft')
    assert p.evaluate("!Shop.locked&&draft.to==='husband'")
    assert p.evaluate("window.story.to==='husband'")
    p.evaluate("localStorage.setItem(progressKey(),'[0]')")
    p.tap('[data-demo-for=wife]')
    assert p.evaluate("!resume().length && window.story.to==='wife'")
    p.tap('[data-demo-for=husband]')
    assert p.evaluate("resume().length===1 && window.story.to==='husband'")
    p.tap('#resetPurchase')
    p.reload()
    p.wait_for_function('restoredDraft')
    assert p.evaluate("Shop.locked && draft.husband==='Марат'")
    p.tap('#startGame')
    p.tap('[data-trial=wife]')
    p.tap('#exit')
    p.locator('[data-buy]').first.tap()
    p.tap('#mockBuy')
    p.tap('#createNow')
    assert p.evaluate("draft.to==='husband' && draft.husband==='Марат'")
    p.close()
    receiver=browser.new_page(viewport=dict(width=w,height=h), has_touch=True, is_mobile=w<1024, reduced_motion="reduce")
    receiver.on('pageerror',lambda e: errors.append(str(e)))
    receiver.goto(link)
    receiver.wait_for_selector('#openSeal')
    assert receiver.locator('#purchase:visible,[data-buy]:visible,#editor:visible,#resetPurchase:visible').count()==0
    assert receiver.evaluate('!window.Shop && story.to==="husband"')
    receiver.tap("#openSeal")
    receiver.tap("#intoGame")
    receiver.tap("#go")
    receiver.wait_for_selector(".teaTime")
    receiver.tap("#skip")
    receiver.tap("#ok")
    assert receiver.evaluate('!isTrial() && remaining().join()==="1"')
    receiver.close()
    assert not errors,errors[:5]
    print('PASS store, both trial paths, restore, fresh receiver',w,h)

with sync_playwright() as pw:
    browser = (pw.webkit.launch(executable_path=os.getenv("WEBKIT")) if webkit else
               pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium")))
    for w,h in [(390,844),(1366,768),(844,390),(320,568)]:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            visit(browser,w,h)
    browser.close()
