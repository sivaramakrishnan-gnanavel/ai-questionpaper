import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import { startStudio } from "./studio";
import "./studio.css";
function QuestionPaper() {
  useEffect(() => {
    startStudio();
  }, []);
  return (
    <>
      <div className="dropveil" id="veil">
        Drop to add sources
      </div>

      <div className="view" id="compose">
        <div className="nav">
          <div className="logo">
            paper<i>.</i>
          </div>
          <div className="steps">
            <span className="on"></span>
            <span></span>
          </div>
        </div>
        <div className="wrap">
          <div className="mono eyebrow">For teachers · Voice-first</div>
          <h1>
            Talk it through.
            <br />
            <em>We'll set the paper.</em>
          </h1>
          <p className="lede">
            Speak your plan, drop in meeting minutes or photograph your
            handwritten notes. Get a syllabus-aligned exam you can reshape by
            conversation.
          </p>

          <div className="stage">
            <button className="orb" id="mic" aria-label="Record narration">
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0014 0M12 18v3" />
              </svg>
            </button>
            <div className="cap" id="cap">
              Tap to speak · or <b>type below</b>
            </div>
          </div>

          <div className="desk">
            <textarea
              id="journal"
              rows={3}
              placeholder="“Prepare a 100-mark paper with 2-mark and 16-mark questions. Give more importance to Units 3 and 4.”"
            ></textarea>
            <div className="read" id="read"></div>
            <div className="src" id="src">
              <button className="tile" id="addf">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add sources
              </button>
              <button className="tile" id="cam">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                Scan handwriting
              </button>
              <button className="tile" id="pm">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7" />
                </svg>
                Paste minutes
              </button>
            </div>
            <details className="tune">
              <summary>
                Fine-tune <b>+</b>
              </summary>
              <div className="tg">
                <label>
                  <span className="mono">Subject</span>
                  <input id="subject" placeholder="Auto-detect" />
                </label>
                <label>
                  <span className="mono">Total marks</span>
                  <input
                    id="total"
                    type="number"
                    min="5"
                    max="200"
                    placeholder="Auto"
                  />
                </label>
                <label>
                  <span className="mono">Duration</span>
                  <select id="dur">
                    <option>Auto</option>
                    <option>1 hour</option>
                    <option>2 hours</option>
                    <option>3 hours</option>
                  </select>
                </label>
                <label>
                  <span className="mono">Difficulty</span>
                  <select id="diff">
                    <option value="mix">Balanced</option>
                    <option value="easy">Easier</option>
                    <option value="hard">Harder</option>
                  </select>
                </label>
              </div>
              <div className="tg2">
                <span className="mono" style={{ marginRight: "6px" }}>
                  Types
                </span>
                <label>
                  <input type="checkbox" value="2" />
                  <span>2-mark</span>
                </label>
                <label>
                  <input type="checkbox" value="5" />
                  <span>5-mark</span>
                </label>
                <label>
                  <input type="checkbox" value="16" />
                  <span>16-mark</span>
                </label>
                <label style={{ marginLeft: "12px" }}>
                  <input type="checkbox" id="choice" defaultChecked />
                  <span>Internal choice</span>
                </label>
              </div>
            </details>
            <input
              type="file"
              id="file"
              multiple
              hidden
              accept=".pdf,.txt,.md,.markdown,image/*"
            />
            <input
              type="file"
              id="camIn"
              hidden
              accept="image/*"
              capture="environment"
            />
          </div>

          <div className="cta">
            <span className="hint" id="hint">
              Add a few words to begin.
            </span>
            <button className="go" id="go" disabled>
              Compose paper <kbd>⌘↵</kbd>
            </button>
          </div>
          <div className="starters" id="starters">
            <button className="chip">100 marks · 2 &amp; 16 mark</button>
            <button className="chip">Weekly test · 25 marks</button>
            <button className="chip">Focus on Units 3 &amp; 4</button>
            <button className="chip">Mostly easy, few hard</button>
            <button className="chip" id="demo">
              ✦ Try sample minutes
            </button>
          </div>
        </div>
      </div>

      <div id="loader">
        <ul id="lsteps"></ul>
      </div>

      <div className="view" id="studio">
        <aside className="rail">
          <div className="logo">
            <span>
              paper<i style={{ color: "var(--a)", fontStyle: "normal" }}>.</i>
            </span>
            <button id="back">← New</button>
          </div>
          <div className="sec">
            <div className="mono">Total marks</div>
            <div className="big">
              <span id="bTot">0</span>
              <small id="bTgt"></small>
            </div>
            <div className="stack" id="bStack"></div>
            <div id="bParts"></div>
          </div>
          <div className="sec">
            <div className="mono">
              <span>Unit coverage</span>
              <span>marks</span>
            </div>
            <div id="bUnits"></div>
          </div>
          <div className="sec">
            <div className="mono">Difficulty</div>
            <div
              className="stack"
              id="bDiff"
              style={{ marginBottom: "8px" }}
            ></div>
            <div
              id="bDiffL"
              className="prow"
              style={{ gap: "10px", justifyContent: "flex-start" }}
            ></div>
          </div>
          <div className="sec">
            <div className="mono">Checks</div>
            <div id="bChecks"></div>
          </div>
        </aside>
        <section className="main">
          <div className="tb">
            <h2 id="ttl"></h2>
            <div className="seg" id="setSeg"></div>
            <div className="seg">
              <button id="vQ" className="on">
                Paper
              </button>
              <button id="vK">Answer key</button>
            </div>
            <button className="btn" id="undo" disabled>
              ↶ Undo
            </button>
            <button className="btn" id="print">
              PDF
            </button>
            <button className="btn p" id="docx">
              Download .docx
            </button>
          </div>
          <div className="deskarea" id="deskarea">
            <div className="sheetwrap">
              <div className="paper" id="paper"></div>
            </div>
          </div>
          <div className="dock">
            <div className="feed" id="feed" role="log" aria-label="Paper chat"></div>
            <div className="sug" id="sug" role="group" aria-label="Suggested messages">
              {[
                "Replace Q3",
                "Make Q2 harder",
                "Give me Set B",
                "More from Unit 4",
                "Show answer key",
                "Make Q4 5 marks",
              ].map((prompt) => (
                <button className="chip" key={prompt} type="button">
                  {prompt}
                </button>
              ))}
            </div>
            <div className="bar">
              <button className="orb sm" id="cmic" aria-label="Speak">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0014 0M12 18v3" />
                </svg>
              </button>
              <input
                id="cin"
                placeholder="Ask about this paper or tell me what to change…"
                aria-label="Message the paper assistant"
                maxLength={4000}
              />
              <kbd>/</kbd>
              <button className="send" id="send" aria-label="Send message">
                ↑
              </button>
            </div>
          </div>
        </section>
      </div>
      <div className="toast" id="toast"></div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<QuestionPaper />);
