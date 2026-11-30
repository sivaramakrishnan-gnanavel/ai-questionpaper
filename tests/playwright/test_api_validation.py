import os
import unittest
from unittest.mock import patch
import httpx
from openai import NotFoundError
from fastapi.testclient import TestClient
from backend.main import app, Bundle

class Validation(unittest.TestCase):
    def test_empty_input(self):
        self.assertEqual(TestClient(app).post("/api/papers",json={}).status_code,422)

    def test_invalid_file(self):
        with patch.dict(os.environ,{"OPENAI_API_KEY":"fixture"}):
            result=TestClient(app).post("/api/papers",json={"sources":[{"name":"bad.pdf","mime":"application/pdf","content":"invalid"}]})
        self.assertEqual(result.status_code,422)

    def test_openai_model_rejection_identifies_the_configured_model(self):
        response = httpx.Response(
            404, request=httpx.Request("POST", "https://api.openai.com/v1/responses")
        )
        rejection = NotFoundError(
            "Rejected model", response=response, body={"code": "model_not_found"}
        )
        with (
            patch.dict(os.environ, {"OPENAI_API_KEY": "fixture", "OPENAI_MODEL": ""}),
            patch("backend.providers.llm.OpenAI") as sdk,
            TestClient(app) as client,
        ):
            create = sdk.return_value.__enter__.return_value.responses.create
            create.side_effect = rejection
            self.assertEqual(client.get("/api/health").json()["model"], "gpt-4.1-mini")
            result = client.post("/api/papers", json={"journal": "One mark on roots."})
            self.assertEqual(result.status_code, 503)
            self.assertIn("gpt-4.1-mini", result.json()["detail"])
            self.assertEqual(create.call_count, 1)
            self.assertEqual(create.call_args.kwargs["model"], "gpt-4.1-mini")

    def test_marking_and_duplicates(self):
        option=dict(question="Q?",answer="A",rubric={"A":2},unit="1",source="Teacher journal",difficulty="easy")
        slot=dict(marks=2,options=[option])
        valid=dict(total=2,papers=[dict(title="Test",questions=[slot])])
        Bundle.model_validate(valid)
        for invalid in [
            dict(total=3,papers=valid["papers"]),
            dict(total=4,papers=[dict(title="Test",questions=[slot,slot])]),
            dict(total=2,papers=[dict(title="Test",questions=[dict(marks=2,options=[{**option,"rubric":{"A":1}}])])])
        ]:
            with self.assertRaises(ValueError):
                Bundle.model_validate(invalid)
