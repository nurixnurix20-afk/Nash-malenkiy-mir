"""Integration with a local server only. Run from repo root with Playwright and Chromium."""
import base64
import gzip
import json
import os
import shutil
import time
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

host = "http://127.0.0.1:8787/"
errors = []
with sync_playwright() as pw, tempfile.TemporaryDirectory() as work:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                 args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    def tab():
        p = browser.new_page(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True, reduced_motion="reduce")
        p.set_default_timeout(35000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("dialog", lambda d: d.accept())
        p.on("console", lambda m: errors.append(m.text[:220]) if m.type == "error" else None)
        return p
    def wait(page, condition):
        # Playwright's built-in polling re-evaluates JS strings inside the page, blocked by the test server's CSP.
        end = time.monotonic() + 24
        while not page.evaluate(condition):
            if time.monotonic() >= end:
                raise TimeoutError(condition)
            page.wait_for_timeout(120)
    t = tab()
    t.goto(host)
    from access import purchase
    purchase(t)
    assert t.evaluate("Vault.enabled")
    print("Private server detected")
    t.click("#lookNext")
    t.click("#useLook")
    assert t.evaluate("Couple.selected(draft.look)") == 1
    t.click("#nextStep")
    assert t.evaluate("stepIndex") == 0
    t.fill("#wife", "Саида")
    t.fill("#husband", "Рамиль")
    t.click("[data-to=husband]")
    for role, special in (("wife", 7), ("husband", 6)):
        t.click(f"[data-to={role}]")
        for value in [*range(6), special]:
            t.select_option("#theme", str(value))
            assert t.evaluate("""() => {
              const d=cleanStory(draft);
              return !JSON.stringify(d).match(/\\{[а-я0-9]+\\}/) && d.memories.every(m=>!m.date)
                 && d.letter.endsWith(d.to==='wife'?'Твой Рамиль':'Твоя Саида');
            }""")
    print("8 themes, gender endings, undated cards")
    t.click("#detailMode")
    for i in range(7):
        t.locator(".presets button").nth(i).click()
        assert t.evaluate("Couple.selected(draft.look)") == i
    for i in [1, 2]:
        t.locator("#closetTabs button").nth(i).click()
        for row in t.locator("#options fieldset").all():
            row.locator("button").last.click()
    t.uncheck("#seasonal")
    look = t.evaluate("draft.look")
    t.click("#nextStep")
    t.fill("#caption", "Для нас <вдвоём> & навсегда")
    t.fill("#day", "2024-02-29")
    t.click("#another")
    t.click("#undoNote")
    t.click("#cardsEditor summary")
    t.locator("#illustrations button").last.click()
    assert t.evaluate("draft.memories[0].card") == 8
    print("7 outfits, both wardrobes, card edits")
    def record(sel):
        t.click(sel)
        t.wait_for_selector(sel + ".live")
        t.wait_for_timeout(1150)
        t.click(sel)
        wait(t, "!mediaBusy")
    record("#record")
    t.wait_for_selector("#preview audio")
    t.set_input_files("#photo", "assets/card1.webp")
    t.wait_for_selector("#clearMedia")
    t.click("#nextSlot")
    t.set_input_files("#voice", "assets/1.mp3")
    wait(t, "!!draft.memories[1].audio")
    t.click("#nextStep")
    t.click("#lettersPanel summary")
    t.fill("#intro", "Давай откроем нашу историю.")
    t.fill("#future", "Давай когда-нибудь научимся рисовать вместе.")
    t.fill("#letter", "С любовью, Саида. <не разметка>")
    record("#recordFinal")
    t.wait_for_selector("#previewFinal")
    t.click("#personalPanel summary")
    details = {"quality": "Люблю твой смех.", "gratitude": "Спасибо, что ты меня понимаешь.",
               "surprise": "Записка в кармане пальто.",
               "secret": "Это только для нас <3", "nickname": "Мой родной",
               "dua": "Пусть Аллах дарует нам терпение и милость."}
    for key, value in details.items():
        t.fill("#" + key, value)
    t.check("#gentle")
    t.click("[aria-controls=personalVoices]")
    for name in ["Intro", "Middle"]:
        record("#record" + name)
        t.wait_for_selector("#preview" + name)
    t.click("#designPanel summary")
    t.fill("#homeName", "Домик у озера")
    t.select_option("#garden", index=2)
    t.select_option("#seal", index=1)
    t.uncheck("#cat")
    t.click("#steps button:first-child")
    t.select_option("#theme", "2")
    t.click("#nextStep")
    t.wait_for_timeout(1100)
    t.reload()
    wait(t, "draft.homeName==='Домик у озера'")
    t.locator("[data-edit]").first.click()
    assert t.evaluate("draft.look") == look and t.evaluate("draft.seasonal===false")
    assert t.evaluate("""draft.finalAudio && draft.garden===2 && !draft.cat && draft.seal===1 &&
       draft.memories[0].photo.startsWith("data:image/jpeg")&&draft.memories[0].audio.startsWith("data:audio/")
       && draft.memories[1].audio.startsWith("data:audio/")&&draft.memories[0].date==='2024-02-29'
       && draft.memories[0].caption.includes("<вдвоём>") && draft.letter.includes("Саида") && stepIndex===3""")
    assert t.evaluate("!!(draft.introAudio && draft.middleAudio && draft.gentle)")
    print("All 4 recording locations, file audio, photo, settings, date, theme switch and IndexedDB restore")
    t.click("#makeLink")
    t.wait_for_selector("#giftUrl")
    link = t.input_value("#giftUrl")
    gift = json.loads(gzip.decompress(base64.urlsafe_b64decode(link.split("=")[-1] + "===")))
    assert gift["seasonal"] is False and gift["look"] == look and "data:" not in str(gift) and "photo" not in str(gift)
    assert all(gift[k]==v for k,v in details.items()) and gift["gentle"]
    with t.expect_download() as downloaded:
        t.click("#save")
    path = Path(work) / "gift.html"
    downloaded.value.save_as(path)
    offline = tab()
    requests = []
    offline.on("request", lambda r: requests.append(r.url[:70]) if r.url.startswith("http") else None)
    offline.route("**/*", lambda route: route.abort())
    offline.set_content(path.read_text(encoding="utf-8"))
    offline.wait_for_selector("#openSeal")
    assert offline.locator("#editor").count() == 0
    assert offline.evaluate("story.surprise") == details["surprise"] and not offline.evaluate("story.seasonal")
    offline.click("#openSeal")
    assert offline.is_visible("#introPlayer") and "Мой родной" in offline.inner_text("#dear")
    offline.click("#intoGame")
    offline.click("#go")
    offline.click("#skip")
    offline.wait_for_selector("#sceneText")
    assert offline.inner_text("#sceneQuote") == details["quality"]
    offline.click("#sceneNext")
    offline.wait_for_selector("#player")
    offline.evaluate('document.getElementById("player").play()')
    wait(offline, "document.getElementById('player').currentTime>0")
    assert not requests, requests
    offline.close()
    print("Text-only URL, offline download and playback without network")
    t.fill("#pass", "только для теста")
    t.click("#publishPrivate")
    wait(t, "document.getElementById('giftUrl').value.includes('#private=')")
    url = t.input_value("#giftUrl")
    viewer = tab()
    viewer.goto(url)
    viewer.fill("#gateCode", "только для теста")
    viewer.click("#gateSubmit")
    viewer.click("#openSeal")
    viewer.wait_for_selector("#introPlayer")
    assert viewer.evaluate("story.gentle && !!story.middleAudio")
    viewer.click("#intoGame")
    wait(viewer, "!state.busy")
    assert viewer.evaluate("data.memories[0].photo.startsWith('data:image') && !!data.finalAudio")
    assert not viewer.is_visible("header")
    assert not viewer.is_visible("#create")
    wait(viewer, "sound===true")
    viewer.click("#hud [data-sound]")
    wait(viewer, "sound===false")
    viewer.click("#hud [data-sound]")
    wait(viewer, "sound===true")
    viewer.click("#hiddenStar")
    viewer.wait_for_selector("#surpriseText")
    viewer.tap("#world", position={"x": 85, "y": 550})
    wait(viewer, "state.pos<.47")
    for i in range(8):
        wait(viewer, "!state.busy")
        viewer.tap("#go")
        viewer.tap("#skip")
        key = {0:"quality",4:"gratitude",7:"secret"}.get(i)
        if key:
            viewer.wait_for_selector("#sceneText")
            assert viewer.inner_text("#sceneQuote") == details[key]
            viewer.tap("#sceneNext")
        viewer.wait_for_selector("#ok")
        if i==0:
            viewer.evaluate('document.getElementById("player").play()')
            wait(viewer, "Soundscape.level<0.2")
        viewer.tap("#ok")
        if i == 3:
            viewer.wait_for_selector("#sceneAudio")
            viewer.evaluate('document.getElementById("sceneAudio").play()')
            wait(viewer, "Soundscape.level<0.2")
            viewer.tap("#sceneNext")
            wait(viewer, "Soundscape.level>0.3")
        if i % 2:
            wait(viewer, "state.garden&&!state.busy")
            assert viewer.evaluate("state.opened.size") == i + 1
            if i == 1:
                viewer.tap("#gifts button:first-child")
                viewer.click(".turns button:last-child")
                viewer.click("#ok")
                viewer.click("#journal")
                viewer.click("#calendar")
                assert "2024" in viewer.inner_text("#month")
                viewer.click(".dismiss")
            viewer.tap("#go")
    viewer.wait_for_selector("#panel.letter")
    assert "<не разметка>" in viewer.inner_text("#panel")
    viewer.click("#ok")
    assert "рисовать" in viewer.inner_text("#panel")
    viewer.click("#ok")
    with viewer.expect_download() as img:
        viewer.click("#take")
    image = img.value.path().read_bytes()
    assert image[:8] == bytes.fromhex("89504e470d0a1a0a")
    assert int.from_bytes(image[16:20], "big") == 1600
    viewer.click("#revealGift")
    assert viewer.inner_text(".giftMessage") == details["surprise"] and not viewer.evaluate("story.seasonal")
    viewer.click("#ok")
    viewer.click("#inside")
    viewer.click("#roomNote")
    assert details["dua"] in viewer.inner_text("#panel")
    viewer.click("#ok")
    viewer.click("#roomNotes button", timeout=20000)
    assert viewer.is_visible("#player")
    viewer.click("#ok")
    viewer.click("#ok")
    viewer.click("#gardenBack")
    viewer.click("#go")
    viewer.click("#ok")
    viewer.click("#ok")
    viewer.click("#reread")
    viewer.click("#ok")
    viewer.click("#ok")
    viewer.click("#again")
    viewer.click("#ok")
    assert viewer.evaluate("state.opened.size===0")
    viewer.close()
    print("Private recipient, voice ducking, skippable tasks, album, calendar, letter, future, PNG, replay")
    t.click("#manageVault summary")
    t.click("#owned button")
    wait(t, "document.getElementById('deleteStatus').textContent.includes('удалён')")
    assert t.evaluate("!Vault.owned().length")
    t.click("#resetDraft")
    t.reload()
    assert t.input_value("#wife") == ""
    print("Owner deletion and draft reset")
    old = ["Юсуф", "Амина", "wife", "Финал"] + ["Записка", "2020-01-01", "Письмо"] * 8
    for version, payload in [(1, old), (2, old+[look])]:
        v = tab()
        code = base64.urlsafe_b64encode(gzip.compress(json.dumps(payload).encode())).decode().rstrip("=")
        v.goto(host + "#gift%d=" % version + code)
        v.wait_for_selector("#openSeal")
        assert v.evaluate("story.letter==='Финал'")
        v.close()
    print("Legacy #gift1 and #gift2")
    browser.close()
    assert not errors, errors[:4]
    print("PASS")
