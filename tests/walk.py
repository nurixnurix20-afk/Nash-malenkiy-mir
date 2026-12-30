"""Play all eight activities through touch controls in a fresh Chromium context."""
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base_url = "http://127.0.0.1:8113/"
folder = Path(sys.argv[1]) if len(sys.argv)>1 else None
if folder:
    folder.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    w, h = int(os.getenv("WIDTH", "390")), int(os.getenv("HEIGHT", "844"))
    page = browser.new_page(viewport=dict(width=w,height=h), has_touch=True, is_mobile=w < 1024,
                            reduced_motion="reduce" if os.getenv("FAST") else "no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:220]) if m.type == "error" else None)
    page.set_default_timeout(25000)
    page.goto(base_url)
    from access import purchase
    purchase(page)

    def snap(name):
        if folder:
            page.wait_for_timeout(450)
            page.screenshot(path=str(folder / f"{name}.png"))

    def tap(selector):
        page.locator(selector).first.tap()

    husband = os.getenv("TO") == "husband"
    if husband:
        tap("[data-demo-for=husband]")
    tap("#startGame")
    assert page.evaluate("data.to") == ("husband" if husband else "wife")
    for i in range(8):
        page.wait_for_function("!state.busy")
        if i%2 == 0:
            snap(f"season-{i//2+1}")
        tap("#go")
        page.wait_for_selector("#skip")
        snap(f"task-{i+1}")
        if i == 0 and husband:
            tap(".teaBar button")
            tap(".pour")
        elif i == 0:
            for j in range(3):
                page.locator(".act-flower").nth(j).tap()
            tap(".act-action")
        elif i == 1:
            tap(".act-note:has(.heart)")
            tap(".act-seal")
        elif i == 2:
            for k in [0,3,4]:
                for shell in page.locator(f'.act-shell[data-treasure="{k}"]').all():
                    shell.tap()
        elif i == 3:
            for _ in range(4):
                tap(".act-buoy:enabled")
        elif i == 4:
            for point in page.locator(".act-drop").all():
                point.tap()
        elif i == 5:
            for token in page.locator(".act-token").all():
                token.tap()
        elif i == 6:
            for lamp in page.locator(".act-lamp").all():
                lamp.tap()
        else:
            for _ in range(4):
                tap(".act-drift")
            tap(".act-key")
        page.wait_for_selector("#ok")
        assert page.evaluate("state.opened.size")==i+1
        snap(f"memory-{i+1}")
        tap("#ok")
        if i%2:
            page.wait_for_function("state.garden && !state.busy")
            page.wait_for_timeout(1300)
            snap(f"garden-{i//2+1}")
            if i == 3:
                tap("#sitSwing")
                tap("#summerAgain")
                tap("#ok")
                tap("#yardBack")
            tap("#go")
        print("Completed", i+1)
    page.wait_for_selector("#panel.letter")
    snap("letter")
    tap("#ok")
    page.wait_for_selector("#take")
    snap("final")
    if folder:
        with page.expect_download() as downloaded:
            tap("#take")
        downloaded.value.save_as(folder/"souvenir.png")
    tap("#ok")
    tap("#journal")
    assert page.locator("#entries button:enabled").count() == 8
    tap("#entries button")
    tap(".turns button:last-child")
    assert "2 из 8" in page.inner_text(".turns")
    tap("#ok")
    tap(".dismiss")
    tap("#exit")
    page.reload()
    tap("#startGame")
    page.wait_for_function("state.garden && !state.busy")
    assert page.evaluate("state.opened.size") == 8
    browser.close()
    assert not errors, errors[:4]
    print("PASS")
