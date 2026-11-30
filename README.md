# AI QuestionPaper

Teachers often start with a department discussion, a syllabus, or handwritten questions. QuestionPaper turns those materials into an editable exam with an answer key and a marks breakdown for grading. The teacher can review and revise the draft before exporting it to Word.

## Review a sample exam

**No API key is needed for this walkthrough.** Start the app using the instructions below, then follow the same path a teacher would:

1. Load **Try sample minutes** to see an example department brief.
2. Select **Compose paper** and review how the brief becomes questions with assigned marks.
3. Compare the sample sets and open **Answer key** to inspect the marking scheme.
4. Edit a question directly, then select **Download .docx** to export the paper.

[Watch the walkthrough](docs/AI-QuestionPaper-Hackathon-Walkthrough.mp4) · [Read the submission](docs/AI-QuestionPaper-Hackathon-Revised.pdf) · [View the slide deck](docs/AI-QuestionPaper-Hackathon-Revised.pptx)

## Build an exam from your own material

| Stage | What the teacher does |
| --- | --- |
| Brief | Type or dictate the exam requirements. Optionally attach notes, a PDF, or an image. |
| Compose | Request a paper using the topics, marks, difficulty, and internal choices in the brief. |
| Review | Edit the draft inline or use chat to ask about the current paper and request changes. |
| Export | Check the answer key, then download a Word document or use the browser’s print dialog to save a PDF. |

Dictation depends on browser speech recognition and microphone permission. Typing and pasting work without microphone access.

## Start the review build

Use Git and Docker Compose v2.24 or later with Linux containers. Run these commands with Docker running:

```sh
git clone https://github.com/sivaramakrishnan-gnanavel/ai-questionpaper.git
cd ai-questionpaper
docker compose up --build
```

Open [localhost:8012](http://localhost:8012). The first build downloads dependencies. Use `docker compose logs --tail=100 questionpaper` to inspect startup and `docker compose down` to stop the stack. If port 8012 is in use, change the host-side port in `docker-compose.yml` and open that port instead.

### Native development

With Python 3.11, Node.js 22, npm, and GNU Make available, run from the repository root on macOS, Linux, or WSL:

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
make run
```

For Windows PowerShell without Make:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8012
```

## Enable generation and review chat

1. Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` if it does not exist.
2. Set `OPENAI_API_KEY` in that local file. The default model is `gpt-4.1-mini`. The backend needs HTTPS access to `api.openai.com`.
3. Restart the native server or run `docker compose up -d --force-recreate`.

The FastAPI backend extracts text from PDFs and images locally and sends text to OpenAI for generation and review chat. The container includes Poppler and Tesseract. For native uploads, install both tools and add them to your `PATH`. OCR defaults to English. Set `OCR_LANGUAGES=eng+tam+hin` to include Tamil and Hindi when their language packs are installed. You can also paste source text directly.
