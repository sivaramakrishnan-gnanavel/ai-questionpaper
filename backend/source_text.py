"""Extract uploaded source text locally before calling OpenAI."""

import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic


def extract_text(raw: bytes, mime: str) -> str:
    deadline = monotonic() + 45

    def run(*command: str, data: bytes | None = None) -> bytes:
        remaining = deadline - monotonic()
        if remaining <= 0:
            raise subprocess.TimeoutExpired(command, 45)
        return subprocess.run(
            command,
            input=data,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=remaining,
            check=True,
        ).stdout

    def ocr(data: bytes) -> str:
        language = os.getenv("OCR_LANGUAGES", "").strip() or "eng"
        return run("tesseract", "stdin", "stdout", "-l", language, data=data).decode(
            "utf-8", errors="replace"
        ).strip()

    if mime != "application/pdf":
        return ocr(raw)

    text = run("pdftotext", "-layout", "-enc", "UTF-8", "-", "-", data=raw).decode(
        "utf-8", errors="replace"
    )
    pages = text.removesuffix("\f").split("\f")
    if all(page.strip() for page in pages):
        return "\n\n".join(pages).strip()

    with TemporaryDirectory() as directory:
        pdf = Path(directory) / "source.pdf"
        image = Path(directory) / "page"
        pdf.write_bytes(raw)
        for index, page in enumerate(pages):
            if page.strip():
                continue
            number = str(index + 1)
            run(
                "pdftoppm", "-f", number, "-l", number, "-singlefile",
                "-scale-to", "2400", "-png", str(pdf), str(image),
            )
            pages[index] = ocr(image.with_suffix(".png").read_bytes())
    return "\n\n".join(page.strip() for page in pages if page.strip())
