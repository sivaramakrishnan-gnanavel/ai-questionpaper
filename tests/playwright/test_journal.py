"""Run with make test-playwright from QuestionPaper."""

import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

from fastapi.testclient import TestClient
from playwright.sync_api import expect, sync_playwright

from backend.main import app

DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
ORIGIN = "https://question-paper.test"
QUESTION = "What do roots absorb?"
REVISION = "Name the substance roots absorb."


def model_response(system, parts):
    brief = json.loads(parts[0]["text"])
    if parts[-1]["text"] != "Roots absorb water.":
        raise AssertionError("Missing source text")
    question = (
        REVISION if brief["previous"] and "Rephrase" in brief["journal"] else QUESTION
    )
    option = dict(
        question=question,
        answer="Water",
        rubric={"Identify water": 1},
        unit="Plants",
        source="unit.txt",
        difficulty="easy",
    )
    return dict(
        total=1,
        papers=[dict(title="Botany", questions=[dict(marks=1, options=[option])])],
    )


class Journal(unittest.TestCase):
    def setUp(self):
        self.client = self.enterContext(TestClient(app))
        self.enterContext(patch.dict(os.environ, {"OPENAI_API_KEY": "offline-fixture"}))
        self.enterContext(
            patch("backend.main.LLMAdapter.generate_json", side_effect=model_response)
        )

    def test_offline_application(self):
        self.assertEqual(self.client.get("/").status_code, 200)
        brief = {
            "journal": "One mark on roots.",
            "sources": [
                {
                    "name": "unit.txt",
                    "mime": "text/plain",
                    "content": "Roots absorb water.",
                }
            ],
        }
        draft = self.client.post("/api/papers", json=brief)
        self.assertEqual(draft.status_code, 200, draft.text)
        brief.update(previous=draft.json(), journal="Rephrase the question.")
        revised = self.client.post("/api/papers", json=brief)
        self.assertEqual(
            revised.json()["papers"][0]["questions"][0]["options"][0]["question"],
            REVISION,
        )

    def test_teacher_journal_in_chrome(self):
        driver = self.enterContext(sync_playwright())
        browser = driver.chromium.launch(
            channel=os.getenv("PW_CHANNEL", "chrome") or None,
            headless=os.getenv("PW_HEADLESS", "1") != "0",
        )
        self.addCleanup(browser.close)
        page = browser.new_page(accept_downloads=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def serve(route):
            request = route.request
            response = self.client.request(
                request.method,
                urlsplit(request.url).path,
                content=request.post_data_buffer,
                headers={"content-type": request.headers.get("content-type", "")},
            )
            route.fulfill(
                status=response.status_code,
                body=response.content,
                content_type=response.headers.get("content-type"),
            )

        page.route(ORIGIN + "/**", serve)
        page.goto(ORIGIN)
        create = page.get_by_role("button", name="Compose paper")
        expect(create).to_be_disabled()
        page.locator("#file").set_input_files(dict(name="unit.txt", mimeType="text/plain", buffer=b"Roots absorb water."))
        page.locator("#journal").fill("One mark on roots.")
        create.click()
        expect(page.get_by_text(QUESTION, exact=True)).to_be_visible(timeout=12000)
        page.get_by_role("button", name="Answer key", exact=True).click()
        expect(page.locator(".key").first).to_contain_text("Identify water")
        with page.expect_download() as event:
            page.get_by_text("Download .docx").click()
        from zipfile import ZipFile
        with ZipFile(event.value.path()) as archive:
            self.assertIn(b"Identify water", archive.read("word/document.xml"))
        page.get_by_role("button",name="Paper",exact=True).click()
        expect(page.locator(".key").first).to_be_hidden()
        self.assertEqual(errors, [])
