"""OpenAI Responses API adapter."""

import json
import os

import httpx
from fastapi import HTTPException
from openai import OpenAI, APIConnectionError, APIStatusError, APITimeoutError


DEFAULT_OPENAI_MODEL = "gpt-4.1-mini"


def configured_model():
    return os.getenv("OPENAI_MODEL", "").strip() or DEFAULT_OPENAI_MODEL


class LLMAdapter:
    def generate_json(self, system, parts):
        key = os.getenv("OPENAI_API_KEY", "").strip()
        if not key:
            raise HTTPException(503, "Set OPENAI_API_KEY in backend/.env.")
        content = [{"type": "input_text", "text": part["text"]} for part in parts]
        model = configured_model()
        try:
            with OpenAI(
                api_key=key,
                base_url="https://api.openai.com/v1",
                timeout=httpx.Timeout(100.0, connect=8.0),
                max_retries=0,
            ) as client:
                response = client.responses.create(
                    model=model,
                    instructions=system,
                    text={"format": {"type": "json_object"}},
                    input=[{"role": "user", "content": content}],
                )
                if response.status != "completed":
                    raise HTTPException(
                        502, "OpenAI returned an incomplete response. Please retry."
                    )
                try:
                    return parse_json_object(response.output_text)
                except ValueError as exc:
                    raise HTTPException(502, "OpenAI returned no valid paper JSON. Please retry.") from exc
        except ImportError as exc:
            if "socksio" not in str(exc):
                raise
            raise HTTPException(
                503, "The configured SOCKS proxy needs the backend dependencies reinstalled."
            ) from exc
        except APITimeoutError as exc:
            raise HTTPException(504, "OpenAI generation timed out.") from exc
        except APIConnectionError as exc:
            raise HTTPException(
                503, "Cannot reach api.openai.com. Check the server network or HTTPS proxy and retry."
            ) from exc
        except APIStatusError as exc:
            status = exc.status_code
            if status == 401:
                detail = "OpenAI API key was rejected. Check OPENAI_API_KEY in backend/.env."
            elif status == 402 or exc.code in {"insufficient_quota", "billing_hard_limit_reached"}:
                detail = "OpenAI API quota is exhausted. Check the project's billing and limits."
            elif exc.code in {"model_not_found", "model_not_supported", "unsupported_model"} or status == 404:
                raise HTTPException(
                    503, f'OpenAI model "{model}" is unavailable to this project. Check OPENAI_MODEL and the API key’s project permissions.'
                ) from exc
            elif status == 403:
                detail = f'OpenAI denied access to "{model}". Check the API key’s project permissions.'
            elif status == 429:
                detail = "OpenAI rate limit reached. Wait briefly and retry."
            elif status in {400, 413, 422}:
                detail = f'OpenAI could not process the text request with "{model}". Check that the model supports Responses API JSON mode, or try a shorter brief.'
            else:
                detail = "OpenAI is temporarily unavailable. Your brief is ready to retry."
            raise HTTPException(
                status if status in {401, 402, 403, 429, 503} else 502, detail
            ) from exc


def parse_json_object(raw):
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.partition("\n")[2].rsplit("```", 1)[0].strip()
    result = json.loads(raw)
    if not isinstance(result, dict):
        raise ValueError("Expected a JSON object")
    return result
