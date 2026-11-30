# AI QuestionPaper

Turn a teacher’s brief or meeting notes into an editable exam, answer key, and Word document.

## Quick start (Windows, macOS, Linux)

Install [Docker](https://docs.docker.com/get-docker/) with Compose **v2.24 or later** and Git. Start Docker Desktop on Windows or macOS. On Linux, start Docker Engine and use the Compose plugin. Use Linux containers on Windows.

Clone the repo and run these commands from a terminal. If you already cloned it, start in the directory containing `docker-compose.yml`.

```sh
git clone https://github.com/sivaramakrishnan-gnanavel/ai-questionpaper.git
cd ai-questionpaper
docker compose up --build
```

**Open [http://localhost:8012](http://localhost:8012).** Leave the terminal running. The first build downloads dependencies and can take a few minutes. **The sample works without an API key or a `.env` file.**

Choose **Try sample minutes**, then **Compose paper**. Compare sets, open **Answer key**, and try **Download .docx**.

To stop, press **Ctrl+C**, then run `docker compose down` from the same directory.

> For automated runners: from the repository root, run `docker compose up -d --build`. Poll `http://127.0.0.1:8012/` until it responds with HTTP 200 and the app HTML. Use `docker compose logs --tail=100 questionpaper` if startup fails and `docker compose down` at teardown. The sample needs no credentials or interactive setup.

## Run without Docker

Install **Python 3.11**, **Node.js 22** (includes npm), and Git. Run these commands from the repository root.

### macOS, Linux, or Windows with WSL

Use a shell with GNU Make. In WSL, install the prerequisites inside WSL and run the commands there.

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
make run
```

Open [http://localhost:8012](http://localhost:8012). Press **Ctrl+C** to stop.

### Windows PowerShell

Use these commands with standard Windows Python and Node.js installations.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8012
```

Open [http://localhost:8012](http://localhost:8012). Press **Ctrl+C** to stop.

## Enable live AI (optional)

Create `backend/.env` from [`backend/.env.example`](backend/.env.example) only if you want live AI. Keep API keys private. If the file already exists, edit it in place.

```sh
# macOS, Linux, or WSL
cp backend/.env.example backend/.env
```

```powershell
# Windows PowerShell
Copy-Item backend/.env.example backend/.env
```

Set `OPENAI_API_KEY` to generate papers and use review chat with `gpt-4.1-mini`. The built-in sample paper opens offline. The backend needs HTTPS access to `api.openai.com`. Set `HTTPS_PROXY` if your network requires a proxy.

QuestionPaper extracts text from PDF and image uploads locally before calling OpenAI. Docker includes Poppler and English, Tamil, and Hindi OCR. For native runs, install Poppler and Tesseract and make their commands available on `PATH`, or paste the source text. For Tamil and Hindi OCR, install the corresponding Tesseract language packs and set `OCR_LANGUAGES=eng+tam+hin` in `backend/.env`.

After editing the file, restart the native server or run `docker compose up -d --force-recreate`. Browser dictation needs microphone permission and a browser that supports speech recognition. You can also type or paste text.

## Startup troubleshooting

| Symptom | What to do |
|---|---|
| Docker cannot connect to its daemon | Start Docker, then rerun `docker compose up --build`. |
| Port 8012 is occupied | Stop the process using it, or change the host-side port in `docker-compose.yml` and open that port. |
| Make fails or is unavailable on Windows | Use the Docker or PowerShell instructions above. |
| A live AI request asks for a key | Add a provider key and restart, or try the sample workflow. |

## Submission materials

[Pitch PDF](docs/AI-QuestionPaper-Hackathon-Submission.pdf) · [Editable deck](docs/AI-QuestionPaper-Hackathon-Submission.pptx) · [Demo video](docs/AI-QuestionPaper-Hackathon-Demo.mp4)
