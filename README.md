# QuestionPaper

Run `docker compose up --build` with Docker Compose 2.24 or newer.
Open http://localhost:8012. The sample walkthrough works without an environment
file or API key. In a native development environment, run
`npm --prefix frontend ci`, install `backend/requirements.txt`, and run `make run`.

Choose **Try sample minutes**, then **Compose paper** for the reference design’s offline demonstration. For your own minutes, narrations, handwriting or PDFs, configure an AI provider before starting the server. Live dictation depends on browser speech recognition and microphone permission. The studio supports inline edits, sets, answer keys, undo, print/PDF and DOCX.


### AI providers

Copy `backend/.env.example` to `backend/.env` if you do not already have one. Add
`GEMINI_API_KEY`, `OPENAI_API_KEY`, or both. Gemini is tried first when its key
is present. With both keys set, OpenAI handles requests when Gemini returns a
quota or service-unavailable error. An OpenAI key alone enables direct OpenAI
generation. Restart the backend after changing its environment.
