"""Integration test using temporary loopback HTTP and synthetic, non-personal data."""
import os
import shutil
import sqlite3
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from wsgiref.simple_server import make_server

from playwright.sync_api import sync_playwright
import app


class GiftVaultTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        app.DATA = Path(cls.folder.name)
        app.DB = app.DATA / "test.sqlite3"
        app.initialize()
        cls.srv = make_server("127.0.0.1", 0, app.application, server_class=app.PreviewServer, handler_class=app.QuietHandler)
        port = cls.srv.server_port
        app.ORIGIN = f"http://127.0.0.1:{port}"
        app.url = app.urlsplit(app.ORIGIN)
        app.API_HEADERS[1] = ("Access-Control-Allow-Origin", app.ORIGIN)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
        cls.owner = cls.page()
        cls.viewer = cls.page()

    @classmethod
    def page(cls):
        page = cls.browser.new_page()
        # Isolate the protocol from the editor, including CSP, storage and automatic UI callbacks.
        page.goto(app.ORIGIN + "/vault.js")
        page.set_content('<!doctype html><meta name="mir-vault" content="/"><script src="/vault.js"></script>')
        assert page.evaluate("Vault.enabled")
        return page

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.shutdown()
        cls.srv.server_close()
        cls.folder.cleanup()

    def create(self, code=""):
        self.story = {"letter":"Синтетическое письмо для проверки", "memories":[
            {"photo":"data:image/jpeg;base64,QSsx", "audio":"data:audio/webm;base64,Vm9pY2U="}
        ]}
        receipt = self.owner.evaluate("([s,c])=>Vault.create(s,c)", [self.story,code])
        self.assertTrue(receipt["stored"])
        self.assertNotIn(receipt["deleteToken"], receipt["url"])
        self.assertIn(receipt["deleteToken"], self.owner.evaluate("JSON.stringify(Vault.owned())"))
        self.assertNotIn(receipt["url"].split("#")[1], self.owner.evaluate("JSON.stringify(localStorage)"))
        self.assertEqual([], self.viewer.evaluate("Vault.owned()"))
        return receipt

    def read(self, receipt, code=""):
        return self.viewer.evaluate(
            "([url,c])=>Vault.open(new URL(url).hash,c).catch(e=>e.message)",[receipt["url"],code])

    def test_roundtrip(self):
        for code in ("","one good phrase"):
            with self.subTest(protected=bool(code)):
                data = self.create(code)
                self.assertEqual(bool(code),self.viewer.evaluate("u=>Vault.needsCode(new URL(u).hash)",data["url"]))
                self.assertEqual(self.story,self.read(data,code))
                if code:
                    self.assertIn("код",self.read(data,"other phrase"))
                with sqlite3.connect(app.DB) as db:
                    row = db.execute("SELECT payload,read_hash,delete_hash FROM gifts WHERE id=?", (data["id"],)).fetchone()
                    self.assertNotIn(self.story["letter"].encode(),row[0])
                    self.assertNotIn(b"data:image/jpeg",row[0])
                    self.assertNotEqual(data["deleteToken"],row[2])
                    self.assertNotEqual(row[1],row[2])
                outcome = self.viewer.evaluate("id=>Vault.remove(id,'A'.repeat(43)).catch(e=>e.message)",data["id"])
                self.assertIn("не подходит",outcome)
                self.assertTrue(self.owner.evaluate("r=>Vault.remove(r.id,r.deleteToken)",data))
                self.assertIn("недоступен",self.read(data,code))
                self.assertNotIn(data["deleteToken"],self.owner.evaluate("JSON.stringify(Vault.owned())"))

    def test_integrity(self):
        data = self.create()
        with sqlite3.connect(app.DB) as db:
            raw = db.execute("SELECT payload FROM gifts WHERE id=?", (data["id"],)).fetchone()[0]
            db.execute("UPDATE gifts SET payload=? WHERE id=?", (raw[:-1]+bytes([raw[-1]^1]),data["id"]))
        self.assertIn("целостность",self.read(data))

    def test_retention_and_quota(self):
        data = self.create()
        with sqlite3.connect(app.DB) as db:
            db.execute("UPDATE gifts SET expires=0 WHERE id=?", (data["id"],))
        self.assertIn("недоступен",self.read(data))
        app.purge()
        with sqlite3.connect(app.DB) as db:
            self.assertIsNone(db.execute("SELECT id FROM gifts WHERE id=?", (data["id"],)).fetchone())
        old = app.MAX_STORAGE
        try:
            app.MAX_STORAGE = 2
            result = self.owner.evaluate("Vault.create({hello:1}).catch(e=>e.message)")
            self.assertIn("занято",result)
        finally:
            app.MAX_STORAGE = old

    def test_protocol(self):
        with urllib.request.urlopen(app.ORIGIN) as res:
            self.assertIn(b'name="mir-vault"',res.read())
            self.assertEqual("no-referrer",res.headers["Referrer-Policy"])
        data=self.create()
        api=app.ORIGIN+"/api/v1/gifts/"+data["id"]
        for path,status in [("/server/app.py",404),("/.git/config",404),("/"+"test.sqlite3",404),
                            ("/api/v1/gifts/"+data["id"],403)]:
            with self.assertRaises(urllib.error.HTTPError) as fail:
                urllib.request.urlopen(app.ORIGIN+path)
            self.assertEqual(status,fail.exception.code)
        req=urllib.request.Request(api,method="DELETE",headers={"Origin":"https://other.invalid",
                                    "Authorization":"Bearer "+data["deleteToken"]})
        with self.assertRaises(urllib.error.HTTPError) as fail:
            urllib.request.urlopen(req)
        self.assertEqual(403,fail.exception.code)
        self.assertEqual(self.story,self.read(data))


if __name__ == "__main__":
    unittest.main(verbosity=2)
