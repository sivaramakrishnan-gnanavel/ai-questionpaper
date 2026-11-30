"""Gemini generation with direct OpenAI fallback."""

import json
import os
from urllib.parse import quote

import httpx
from fastapi import HTTPException
from openai import OpenAI, APIConnectionError, APIStatusError, APITimeoutError


class LLMAdapter:
    def generate_json(self, system, parts):
        gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
        openai_key = os.getenv("OPENAI_API_KEY", "").strip()
        if gemini_key:
            try:
                return self.generate_gemini(system, parts, gemini_key)
            except httpx.HTTPStatusError as exc:
                if not openai_key or exc.response.status_code not in (429, 503):
                    raise
        if not openai_key:
            raise HTTPException(
                503, "Set GEMINI_API_KEY or OPENAI_API_KEY in backend/.env."
            )
        return self.generate_openai(system, parts, openai_key)

    def generate_gemini(self, system, parts, key):
        model = os.getenv("GEMINI_MODEL") or "gemini-3.1-flash-lite"
        response = httpx.post(
            "https://generativelanguage.googleapis.com/v1beta/models/"
            + quote(model, safe="")
            + ":generateContent",
            headers={"x-goog-api-key": key},
            json={
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": {"responseMimeType": "application/json"},
            },
            timeout=100,
        )
        response.raise_for_status()
        candidate = response.json()["candidates"][0]["content"]["parts"]
        raw = "".join(part.get("text", "") for part in candidate if not part.get("thought"))
        return parse_json_object(raw)

    def generate_openai(self, system, parts, key):
        content = []
        for part in parts:
            if "text" in part:
                content.append({"type": "input_text", "text": part["text"]})
            else:
                media = part["inlineData"]
                url = f"data:{media['mimeType']};base64,{media['data']}"
                if media["mimeType"] == "application/pdf":
                    content.append(
                        {
                            "type": "input_file",
                            "filename": "source.pdf",
                            "file_data": url,
                        }
                    )
                else:
                    content.append({"type": "input_image", "image_url": url})
        try:
            with OpenAI(
                api_key=key,
                base_url="https://api.openai.com/v1",
                timeout=100,
                max_retries=0,
                http_client=httpx.Client(trust_env=False),
            ) as client:
                response = client.responses.create(
                    model=os.getenv("OPENAI_MODEL") or "gpt-4.1-mini",
                    instructions=system,
                    text={"format": {"type": "json_object"}},
                    input=[{"role": "user", "content": content}],
                )
                if response.status != "completed":
                    raise HTTPException(
                        502, "OpenAI returned an incomplete response. Please retry."
                    )
                return parse_json_object(response.output_text)
        except APITimeoutError as exc:
            raise HTTPException(504, "OpenAI generation timed out.") from exc
        except APIConnectionError as exc:
            raise HTTPException(
                503, "Cannot connect to the hosted OpenAI API."
            ) from exc
        except APIStatusError as exc:
            messages = {
                401: "OpenAI API key was rejected.",
                402: "OpenAI credits are required.",
                429: "OpenAI rate limit or quota reached.",
            }
            raise HTTPException(
                exc.status_code if exc.status_code in messages else 502,
                messages.get(
                    exc.status_code,
                    "OpenAI rejected the model or request. Check model access and supported inputs.",
                ),
            ) from exc


def parse_json_object(raw):
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.partition("\n")[2].rsplit("```", 1)[0].strip()
    result = json.loads(raw)
    if not isinstance(result, dict):
        raise ValueError("Expected a JSON object")
    return result
