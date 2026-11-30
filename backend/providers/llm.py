"""OpenAI GPT-6 Luna generation only."""

import json
import os

from fastapi import HTTPException
from openai import OpenAI, APIConnectionError, APIStatusError, APITimeoutError


class LLMAdapter:
    def generate_json(self, system, parts):
        key = os.getenv("OPENAI_API_KEY", "").strip()
        if not key:
            raise HTTPException(503, "Set OPENAI_API_KEY in backend/.env.")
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
            ) as client:
                response = client.responses.create(
                    model=os.getenv("OPENAI_MODEL", "").strip() or "gpt-6-luna",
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
                503, "Cannot reach api.openai.com. Check the server network or HTTPS proxy and retry."
            ) from exc
        except APIStatusError as exc:
            messages = {
                401: "OpenAI API key was rejected.",
                402: "OpenAI credits are required.",
                429: "OpenAI rate limit or quota reached.",
            }
            raise HTTPException(
                exc.status_code if exc.status_code in (*messages, 503) else 502,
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
