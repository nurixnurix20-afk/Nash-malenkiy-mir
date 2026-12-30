"""Static site regression matrix. Optionally select widths with positional arguments."""
import os
import shutil
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

base_url = "http://127.0.0.1:8113/"
folder = Path(os.environ["SCREEN_DIR"]) if os.getenv("SCREEN_DIR") else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
sizes = [(375,812),(390,844),(430,932),(440,956),(768,1024),(1366,768),(1920,1080),(844,390),(320,568)]
webkit = os.getenv("ENGINE") == "webkit"


def screen(browser, w, h):
    page = browser.new_page(viewport=dict(width=w,height=h), is_mobile=w<1000, has_touch=w<1000,
                            locale="ru-RU", reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:220]) if m.type=="error" else None)
    page.set_default_timeout(30000)

    def verify(name):
        widths = page.evaluate("""() => [document.body.scrollWidth-innerWidth,
           ...["editor","panel","game","arrival"].map(i=>{
             const e=document.getElementById(i);return e.scrollWidth-e.clientWidth;
           })]""")
        assert max(widths) <= 2, (name, widths)
        if folder:
            page.wait_for_timeout(330)
            page.screenshot(path=str(folder / f"{w}-{name}.png"))

    page.goto(base_url)
    from access import purchase
    purchase(page)
    page.evaluate("document.fonts.ready")
    verify("cover")
    start = time.monotonic()
    page.locator("[data-edit]").first.click()
    page.click("[data-to=husband]")
    page.fill("#husband","Юсуф")
    page.fill("#wife","Амина")
    page.locator("#gallery button").nth(3).click()
    page.select_option("#theme","1")
    page.wait_for_function("scenes[2].naturalWidth>0")
    verify("names")
    page.click("#nextStep")
    page.wait_for_selector("#test")
    assert page.evaluate("draft.memories.every(m=>!m.date&&!m.photo)&&draft.letter.endsWith('Твоя Амина')")
    verify("ready")
    page.click("#makeLink")
    page.wait_for_selector("#giftUrl")
    link = page.input_value("#giftUrl")
    assert "#gift3=" in link
    print(w,h,"quick",round(time.monotonic()-start,1),"seconds")
    page.click("#prevStep")
    assert page.is_visible("#namesPage")
    page.click("#nextStep")
    page.click("#test")
    verify("seal")
    page.click("#openSeal")
    page.wait_for_selector("#intoGame")
    verify("intro")
    page.click("#intoGame")
    page.wait_for_function("state.active&&!state.busy&&scenes[0].naturalWidth")
    verify("walk")
    page.click("#go")
    page.wait_for_selector("#skip")
    assert page.is_visible(".teaTime")
    verify("tea")
    page.click("#skip")
    page.wait_for_selector("#ok")
    assert page.locator("#panel .post small").count()==0
    verify("card")
    page.click("#ok")
    page.click("#exit")
    page.wait_for_selector("#editor")
    page.click("#toLooks")
    page.click("#tryWalk")
    page.locator("#closetTabs button").nth(2).click()
    page.locator("#options button[aria-pressed=false]").first.click()
    verify("looks")
    page.click("#nextStep")
    verify("cards")
    page.click("#cardsEditor summary")
    page.locator("#illustrations img").first.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('#illustrations img').naturalWidth>0")
    page.click("#keep")
    page.click("#designPanel summary")
    page.click("#visitHome")
    page.wait_for_selector(".treasure:visible")
    verify("roomPreview")
    page.click("#gardenBack")
    page.wait_for_selector("#editor")
    assert page.evaluate("!localStorage.getItem('semya.mir.demo')")
    page.click("#showHouse")
    page.wait_for_selector("#take")
    verify("ending")
    page.click("#ok")
    page.click("#edClose")
    page.goto(link)
    page.wait_for_selector("#openSeal")
    assert not page.locator("header").is_visible()
    assert not page.locator("#wardrobe").is_visible()
    assert page.evaluate("story.husband==='Юсуф'&&story.memories.every(m=>!m.photo&&!m.audio)")
    page.click("#openSeal")
    page.click("#intoGame")
    page.click("#go")
    page.click("#skip")
    page.wait_for_selector("#ok")
    page.reload()
    page.click("#startGame")
    page.wait_for_function("state.opened.has(0)")
    page.click("#journal")
    page.wait_for_selector("#entries")
    assert not page.is_visible("#calendar")
    page.close()
    assert not errors, errors[:4]
    print("PASS", w,h)


with sync_playwright() as pw:
    browser = (pw.webkit.launch(executable_path=os.getenv("WEBKIT")) if webkit else
               pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium")))
    for w,h in sizes:
        if len(sys.argv)==1 or str(w) in sys.argv[1:]:
            screen(browser,w,h)
    browser.close()
