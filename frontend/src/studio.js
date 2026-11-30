import { requestPaper, toStudio } from "./papers";
export function startStudio() {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  const toast = (m) => {
    const t = $("#toast");
    t.textContent = m;
    t.classList.add("show");
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove("show"), 2200);
  };
  const SAMPLE = `Minutes of Meeting – Department of Computer Science, 14 Nov
Subject: Operating Systems – Internal Assessment 2
Agreed: prepare a 100 mark paper with 2 mark and 16 mark questions. Give more importance to Units 3 and 4. Keep it mostly moderate, a few hard questions, include internal choice.
Unit 1: Operating system structure, System calls, Process concept
Unit 2: CPU scheduling, Process synchronization, Critical section problem
Unit 3: Deadlock detection and recovery, Memory management, Paging and segmentation
Unit 4: Virtual memory, Page replacement algorithms, Thrashing
Unit 5: File system implementation, Disk scheduling, Protection and security`;

  /* ---------- sources ---------- */
  let refs = [];
  function addFiles(list) {
    [...list].forEach((f) => {
      const r = { file: f, name: f.name, size: f.size, text: "" };
      refs.push(r);
      if (/\.(txt|md|markdown)$/i.test(f.name))
        f.text().then((t) => {
          r.text = t;
          r.note = "Text read";
          draw();
          upd();
        });
      else if (f.type.startsWith("image/")) {
        r.url = URL.createObjectURL(f);
        r.note = "Handwritten source";
      } else r.note = "PDF source";
    });
    draw();
    upd();
  }
  function draw() {
    $$("#src .file").forEach((e) => e.remove());
    refs.forEach((r, i) => {
      const d = document.createElement("div");
      d.className = "file";
      d.innerHTML =
        (r.url
          ? `<img src="${r.url}">`
          : `<div class="ic">${esc((r.name.split(".").pop() || "").slice(0, 4).toUpperCase())}</div>`) +
        `<div class="nm"><div>${esc(r.name)}</div><div>${r.note || "Reading…"}</div></div><button class="x" aria-label="Remove">×</button>`;
      d.querySelector(".x").onclick = () => {
        refs.splice(i, 1);
        draw();
        upd();
      };
      $("#src").append(d);
    });
  }
  $("#addf").onclick = () => $("#file").click();
  $("#file").onchange = (e) => addFiles(e.target.files);
  $("#cam").onclick = () => $("#camIn").click();
  $("#camIn").onchange = (e) => addFiles(e.target.files);
  $("#pm").onclick = () => {
    const j = $("#journal");
    if (!j.value) j.value = "Minutes of Meeting\n";
    j.focus();
    upd();
  };
  let dc = 0;
  const veil = $("#veil");
  addEventListener("dragenter", (e) => {
    e.preventDefault();
    dc++;
    if (!document.body.classList.contains("studio")) veil.classList.add("show");
  });
  addEventListener("dragleave", (e) => {
    dc--;
    if (dc <= 0) {
      dc = 0;
      veil.classList.remove("show");
    }
  });
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => {
    e.preventDefault();
    dc = 0;
    veil.classList.remove("show");
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });

  /* ---------- voice (with real mic level on the orb) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function voice(btn, onText, onState) {
    let rec = null,
      on = false,
      stream,
      ctx,
      raf;
    async function meter() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        (function loop() {
          an.getByteFrequencyData(buf);
          const v = buf.reduce((a, b) => a + b, 0) / buf.length / 110;
          btn.style.setProperty("--lvl", Math.min(1, v).toFixed(3));
          raf = requestAnimationFrame(loop);
        })();
      } catch (e) {}
    }
    function stopMeter() {
      cancelAnimationFrame(raf);
      stream && stream.getTracks().forEach((t) => t.stop());
      ctx && ctx.close();
      btn.style.setProperty("--lvl", 0);
    }
    btn.onclick = () => {
      if (!SR) {
        toast("Voice needs Chrome or Safari. You can type instead.");
        return;
      }
      if (on) {
        rec.stop();
        return;
      }
      rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-IN";
      rec.onresult = (e) => {
        let s = "";
        for (let i = e.resultIndex; i < e.results.length; i++)
          if (e.results[i].isFinal) s += e.results[i][0].transcript + " ";
        if (s.trim()) onText(s.trim());
        const partial = Array.from(e.results)
          .filter((x) => !x.isFinal)
          .map((x) => x[0].transcript)
          .join(" ");
        if (btn.id === "mic")
          $("#cap").textContent = partial || "Listening… tap to finish";
        else $("#cin").value = partial;
      };
      rec.onstart = () => {
        on = true;
        btn.classList.add("on");
        meter();
        onState && onState(true);
      };
      rec.onend = () => {
        on = false;
        btn.classList.remove("on");
        stopMeter();
        onState && onState(false);
      };
      rec.onerror = (e) => toast("Mic: " + e.error);
      rec.start();
    };
  }
  voice(
    $("#mic"),
    (t) => {
      const j = $("#journal");
      j.value += (j.value && !/\s$/.test(j.value) ? " " : "") + t;
      upd();
    },
    (on) => {
      $("#cap").innerHTML = on
        ? "<b>Listening…</b> tap to finish"
        : "Tap to speak · or <b>type below</b>";
    },
  );

  /* ---------- compose state ---------- */
  $$("#starters .chip:not(#demo)").forEach(
    (c, i) =>
      (c.onclick = () => {
        const j = $("#journal");
        j.value +=
          (j.value ? " " : "") +
          [
            "Prepare a 100-mark paper with 2-mark and 16-mark questions.",
            "Weekly test of 25 marks with 2-mark and 5-mark questions.",
            "Give more importance to Units 3 and 4.",
            "Keep most questions easy with a few hard ones.",
          ][i];
        upd();
      }),
  );
  $("#demo").onclick = () => {
    $("#journal").value = SAMPLE;
    upd();
    toast("Sample minutes loaded");
  };
  $("#journal").oninput = upd;
  $("#total").oninput = $("#diff").onchange = $("#dur").onchange = upd;
  let typesTouched = false;
  $$(".tg2 input").forEach(
    (i) =>
      (i.onchange = () => {
        typesTouched = true;
        upd();
      }),
  );
  const allText = () =>
    $("#journal").value + "\n" + refs.map((r) => r.text).join("\n");
  function effTypes(p, total) {
    const c = $$(".tg2 input[value]:checked").map((i) => +i.value);
    const t = c.length
      ? c
      : p.types.length
        ? p.types
        : total <= 30
          ? [2, 5]
          : [2, 16];
    return [...new Set(t)].sort((a, b) => a - b);
  }
  function upd() {
    const t = allText(),
      p = parse(t),
      tot = +$("#total").value || p.total;
    $("#go").disabled = !(t.trim().length > 8 || refs.length);
    const e = [];
    if (tot) e.push(["Total", tot + " marks"]);
    const manual = $$(".tg2 input[value]:checked").length;
    if (manual || p.types.length)
      e.push([
        "Types",
        effTypes(p, tot || 100)
          .map((x) => x + "-mark")
          .join(" · "),
      ]);
    if (p.prio.length) e.push(["Priority", "Unit " + p.prio.join(", ")]);
    const d = $("#diff").value !== "mix" ? $("#diff").value : p.diff;
    if (d !== "mix") e.push(["Level", d]);
    if (p.choice) e.push(["Choice", "Internal"]);
    if (p.subject) e.push(["Subject", p.subject.slice(0, 26)]);
    if (refs.length)
      e.push(["Sources", refs.length + " file" + (refs.length > 1 ? "s" : "")]);
    $("#read").innerHTML =
      '<span class="mono">Understood</span>' +
      (e.length
        ? e
            .map((x) => `<span class="ent"><em>${x[0]}</em>${esc(x[1])}</span>`)
            .join("")
        : '<span class="none">Say how many marks, which question types and which units matter.</span>');
    $("#hint").textContent = $("#go").disabled
      ? "Add a few words to begin."
      : "Anything missing is filled with sensible defaults.";
  }
  addEventListener("keydown", (e) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      e.key === "Enter" &&
      !document.body.classList.contains("studio") &&
      !$("#go").disabled
    )
      $("#go").click();
    if (document.body.classList.contains("studio")) {
      if (
        e.key === "/" &&
        !/INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
        !document.activeElement.isContentEditable
      ) {
        e.preventDefault();
        $("#cin").focus();
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "z" &&
        !document.activeElement.isContentEditable &&
        document.activeElement.tagName !== "INPUT"
      ) {
        e.preventDefault();
        undo();
      }
    }
  });

  /* ---------- understanding the narration ---------- */
  function parse(t) {
    const o = {
      total: 0,
      types: [],
      prio: [],
      diff: "mix",
      subject: "",
      choice: /choice|either|or question/i.test(t),
    };
    let m =
      t.match(/(\d{2,3})\s*[- ]?\s*marks?\s+(?:paper|exam|test)/i) ||
      t.match(/(?:total|paper of|out of)\s*(\d{2,3})/i) ||
      t.match(/(\d{2,3})\s*[- ]marks?\b(?!\s*questions?)/i);
    if (m) o.total = +m[1];
    [2, 5, 8, 10, 13, 15, 16].forEach((n) => {
      if (
        new RegExp(
          "\\b" +
            n +
            "\\s*[- ]?\\s*marks?\\s+(?:and\\s+\\d+\\s*[- ]?\\s*marks?\\s+)?question|\\b" +
            n +
            "\\s*[- ]?\\s*marks?\\s*(?:,|and|&|questions)",
          "i",
        ).test(t) &&
        n !== o.total
      )
        o.types.push(n);
    });
    const pm = t.match(
      /(?:importance|priority|focus|emphasis|weightage)[^.]*?units?\s*([\d,\s&and]+)/i,
    );
    if (pm) o.prio = (pm[1].match(/\d/g) || []).map(Number);
    if (/mostly (easy|simple)/i.test(t) && !/hard/i.test(t)) o.diff = "easy";
    if (/challeng|difficult|mostly hard/i.test(t)) o.diff = "hard";
    const s = t.match(/subject\s*[:\-]\s*([^\n]+)/i);
    if (s) o.subject = s[1].replace(/\s[–-].*$/, "").trim();
    return o;
  }
  function topics(t) {
    const out = [],
      re = /unit\s*(\d+)\s*[:\-–]\s*(.+)/gi;
    let m;
    while ((m = re.exec(t)))
      m[2]
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((x) => out.push({ u: +m[1], t: x }));
    if (out.length) return out;
    t.split(/[.\n]/)
      .map((s) => s.trim())
      .filter(
        (s) => s.split(" ").length > 3 && !/mark|paper|minutes|attend/i.test(s),
      )
      .slice(0, 15)
      .forEach((s, i) =>
        out.push({
          u: (i % 5) + 1,
          t: s
            .split(" ")
            .slice(0, 6)
            .join(" ")
            .replace(/[^\w\s-]/g, ""),
        }),
      );
    if (!out.length)
      for (let u = 1; u <= 5; u++)
        ["Fundamentals", "Core concepts", "Applications"].forEach((x) =>
          out.push({ u, t: `Unit ${u} ${x}` }),
        );
    return out;
  }

  /* ---------- question engine (swap generate() / command() for an LLM) ---------- */
  const TPL = {
    2: [
      (t) => `Define ${t}.`,
      (t) => `State any two features of ${t}.`,
      (t) => `What is the need for ${t}?`,
      (t) => `List the advantages of ${t}.`,
      (t) => `Differentiate ${t} from a related concept.`,
    ],
    5: [
      (t) => `Explain ${t} with a suitable example.`,
      (t) => `Write short notes on ${t}.`,
      (t) => `Describe the working of ${t}.`,
      (t) => `Compare any two approaches to ${t}.`,
    ],
    16: [
      (t) => `Discuss ${t} in detail with neat diagrams and examples.`,
      (t) => `Explain in detail the concepts and algorithms involved in ${t}.`,
      (t) => `Analyse ${t} and evaluate its limitations with a case study.`,
      (t) => `Describe ${t} and solve a numerical problem to illustrate it.`,
    ],
  };
  const HARD = {
    2: (t) => `Justify why ${t} is essential and identify one failure case.`,
    5: (t) => `Critically compare the trade-offs involved in ${t}.`,
    16: (t) =>
      `Design a solution that applies ${t} to a real system and evaluate it critically.`,
  };
  const EASY = {
    2: (t) => `What is ${t}?`,
    5: (t) => `Briefly explain ${t}.`,
    16: (t) => `Explain ${t} with an example.`,
  };
  let S = null,
    seed = 1;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function keyFor(t, m) {
    if (m <= 2)
      return `Correct definition/statement of ${t} (${m} mark${m > 1 ? "s" : ""}).`;
    if (m <= 8)
      return `Concept of ${t} (2) · Explanation/steps (${m - 4}) · Example or diagram (2).`;
    return `Introduction to ${t} (2) · Core concepts/algorithm (${m - 10}) · Diagram (3) · Worked example (3) · Conclusion (2).`;
  }
  function mkQ(topic, marks, diff) {
    const fam = TPL[marks] ? marks : marks <= 3 ? 2 : marks <= 8 ? 5 : 16;
    const text =
      diff === "hard" && HARD[fam]
        ? HARD[fam](topic.t)
        : diff === "easy" && EASY[fam]
          ? EASY[fam](topic.t)
          : pick(TPL[fam])(topic.t);
    return {
      text,
      marks,
      unit: topic.u,
      topic: topic.t,
      diff,
      key: keyFor(topic.t, marks),
    };
  }
  function wpick(tops, prio, used) {
    const pool = tops.filter((x) => !used.has(x.t)),
      src = pool.length ? pool : tops;
    const w = src.map((x) => (prio.includes(x.u) ? 2.5 : 1));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < src.length; i++) {
      r -= w[i];
      if (r <= 0) {
        used.add(src[i].t);
        return src[i];
      }
    }
    return src[0];
  }
  function generate(setName = "A") {
    const text = allText(),
      p = parse(text);
    const total = +$("#total").value || p.total || 100;
    const types = effTypes(p, total);
    const diff = $("#diff").value !== "mix" ? $("#diff").value : p.diff;
    const choice = $("#choice").checked || p.choice;
    const tops = topics(text),
      prio = [...p.prio],
      used = new Set();
    const shares =
      types.length === 1
        ? [1]
        : types.length === 2
          ? [0.2, 0.8]
          : [0.2, 0.3, 0.5];
    const sizes = [];
    const secs = types.map((m, i) => {
      const done = sizes.reduce((a, b) => a + b, 0),
        count = Math.max(
          1,
          i === types.length - 1 && types.length > 1
            ? Math.round((total - done) / m)
            : Math.round((total * (shares[i] || 0.2)) / m),
        ),
        qs = [];
      sizes.push(count * m);
      for (let k = 0; k < count; k++) {
        const d =
          diff === "mix"
            ? rnd() < 0.2 && m >= 5
              ? "hard"
              : rnd() < 0.3
                ? "easy"
                : "med"
            : diff;
        const q = mkQ(wpick(tops, prio, used), m, d);
        if (choice && m >= 5) q.alt = mkQ(wpick(tops, prio, used), m, d);
        qs.push(q);
      }
      return { marks: m, questions: qs };
    });
    secs.forEach((s, i) => {
      s.name = `Part ${"ABCDE"[i]}`;
      const c = s.questions.length;
      s.ins =
        choice && s.marks >= 5
          ? `Answer all questions, choosing either (a) or (b) · ${c} × ${s.marks} = ${c * s.marks}`
          : `Answer ${s.marks <= 2 ? "all" : "any " + c} questions · ${c} × ${s.marks} = ${c * s.marks}`;
    });
    const sub =
      $("#subject").value ||
      p.subject ||
      (/operating|process|deadlock/i.test(text)
        ? "Operating Systems"
        : "Subject");
    const dur =
      $("#dur").value !== "Auto"
        ? $("#dur").value
        : total >= 75
          ? "3 hours"
          : total >= 40
            ? "2 hours"
            : "1 hour";
    return {
      subject: sub,
      set: setName,
      dur,
      secs,
      target: total,
      total: 0,
      prio,
      tops,
      choice,
    };
  }

  let demoMode = false,
    pending = false;
  async function composeSet(set, instruction = "") {
    if (pending) throw Error("A paper is already being prepared.");
    pending = true;
    try {
      const defaults = generate(set);
      const settings = {
        subject: $("#subject").value,
        total: defaults.target,
        duration: defaults.dur,
        marks: effTypes(parse(allText()), defaults.target),
        internalChoice: $("#choice").checked,
        difficulty: $("#diff").value,
      };
      const current =
        instruction && S
          ? S.secs
              .map((s) =>
                s.questions.map((q) => ({
                  question: q.text,
                  marks: q.marks,
                  alternative: q.alt?.text,
                })),
              )
              .flat()
          : null;
      const journal = [
        $("#journal").value,
        "Create one paper for Set " +
          set +
          ". Maximum two alternatives per question. Exam settings: " +
          JSON.stringify(settings),
        instruction,
        current && JSON.stringify(current),
      ]
        .filter(Boolean)
        .join("\n");
      const paper = await requestPaper(
        refs.map((r) => r.file),
        journal,
      );
      return toStudio(paper, defaults, set);
    } finally {
      pending = false;
    }
  }
  async function revise(text, set = S.set) {
    try {
      const next = await composeSet(set, text);
      snap();
      S = next;
      render();
      say("Set " + set + " updated.");
    } catch (error) {
      say(error.message);
    }
  }
  /* ---------- undo ---------- */
  let hist = [];
  function snap() {
    const j = JSON.stringify(S);
    if (hist[hist.length - 1] !== j) hist.push(j);
    if (hist.length > 40) hist.shift();
    $("#undo").disabled = false;
  }
  function undo() {
    const cur = JSON.stringify(S);
    let j;
    while (hist.length && (j = hist.pop()) === cur);
    if (j && j !== cur) {
      S = JSON.parse(j);
      render();
      say("Undone.");
    } else toast("Nothing to undo");
    $("#undo").disabled = !hist.length;
  }
  $("#undo").onclick = undo;

  /* ---------- render ---------- */
  const COL = ["#d4ff4f", "#8ab8ff", "#ff9bd0", "#ffd166", "#7ee0c3"];
  const qNum = (a, c) =>
    S.secs.slice(0, a).reduce((x, s) => x + s.questions.length, 0) + c + 1;
  const locate = (n) => {
    for (let a = 0; a < S.secs.length; a++) {
      if (n <= S.secs[a].questions.length) return [a, n - 1];
      n -= S.secs[a].questions.length;
    }
    return null;
  };
  const usedTopics = () => {
    const u = new Set();
    S.secs.forEach((s) =>
      s.questions.forEach((q) => {
        u.add(q.topic);
        q.alt && u.add(q.alt.topic);
      }),
    );
    return u;
  };
  function render(flashN) {
    S.total = S.secs.reduce(
      (a, s) => a + s.questions.reduce((x, q) => x + q.marks, 0),
      0,
    );
    const P = $("#paper");
    let n = 0;
    const DL = { easy: "Easy", med: "Mod", hard: "Hard" };
    const sec = S.secs
      .map((s, si) => {
        s.ins = s.ins.replace(
          /\d+ × \d+ = \d+$/,
          `${s.questions.length} × ${s.marks} = ${s.questions.length * s.marks}`,
        );
        return (
          `<div class="sec2">${s.name.toUpperCase()}</div><div class="ins">${esc(s.ins)}</div>` +
          s.questions
            .map((q, qi) => {
              n++;
              const id = `${si}.${qi}`;
              const body = q.alt
                ? `<div class="qbody"><div>(a) <span class="t" contenteditable data-id="${id}" data-f="text">${esc(q.text)}</span></div><div class="or">(OR)</div><div>(b) <span class="t" contenteditable data-id="${id}" data-f="alt">${esc(q.alt.text)}</span></div></div>`
                : `<span class="t qbody" contenteditable data-id="${id}" data-f="text">${esc(q.text)}</span>`;
              return `<div class="q" data-n="${n}"><div class="marg"><b>U${q.unit}</b> · <span class="${q.diff === "hard" ? "h" : ""}">${DL[q.diff]}</span></div>
      <div class="acts"><button data-a="swap" data-id="${id}">Replace</button><button data-a="easy" data-id="${id}">Easier</button><button data-a="hard" data-id="${id}">Harder</button></div>
      <div class="n">${n}.</div>${body}<div class="m">(${q.marks})</div></div><div class="key"><b>Marking scheme · </b>${esc(q.key)}</div>`;
            })
            .join("")
        );
      })
      .join("");
    P.innerHTML = `<div class="hd"><h4>${esc(S.subject)}</h4><div>Internal Assessment Examination · Set ${S.set}</div></div>
    <div class="meta"><span>Time: ${S.dur}</span><span>Max. Marks: ${S.total}</span></div>${sec}
    <div style="text-align:center;margin-top:34px;font-weight:bold">— End of paper —</div>`;
    $("#ttl").innerHTML = `${esc(S.subject)} <span>· ${S.total} marks</span>`;
    P.querySelectorAll(".t").forEach((el) => {
      el.onfocus = () => snap();
      el.onblur = () => {
        const [a, b] = el.dataset.id.split(".").map(Number),
          q = S.secs[a]?.questions[b];
        if (!q) return;
        if (el.dataset.f === "alt") q.alt.text = el.textContent;
        else q.text = el.textContent;
      };
    });
    P.querySelectorAll(".acts button").forEach(
      (b) =>
        (b.onclick = () => {
          const [a, c] = b.dataset.id.split(".").map(Number),
            nn = qNum(a, c);
          snap();
          if (!demoMode) return revise(b.textContent + " Q" + nn);
          if (b.dataset.a === "swap") replaceQ(a, c);
          else restyle(a, c, b.dataset.a);
          render(nn);
          say(
            `Q${nn} ${b.dataset.a === "swap" ? "replaced" : b.dataset.a === "easy" ? "made easier" : "made harder"}.`,
          );
        }),
    );
    $("#setSeg").innerHTML = ["A", "B", "C"]
      .map(
        (x) =>
          `<button class="${x === S.set ? "on" : ""}" data-s="${x}">Set ${x}</button>`,
      )
      .join("");
    $$("#setSeg button").forEach(
      (b) => (b.onclick = () => newSet(b.dataset.s)),
    );
    blueprint();
    if (flashN) {
      const el = P.querySelector(`.q[data-n="${flashN}"]`);
      if (el) {
        el.classList.add("flash");
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }
  }
  function blueprint() {
    $("#bTot").textContent = S.total;
    $("#bTgt").textContent = S.total === S.target ? "" : "target " + S.target;
    const parts = S.secs.map((s, i) => ({
      n: s.name,
      m: s.questions.reduce((a, q) => a + q.marks, 0),
      c: s.questions.length,
      k: s.marks,
      col: COL[i],
    }));
    $("#bStack").innerHTML = parts
      .map((p) => `<i style="flex:${p.m};background:${p.col}"></i>`)
      .join("");
    $("#bParts").innerHTML = parts
      .map(
        (p) =>
          `<div class="prow" style="--c:${p.col}"><span>${p.n} · ${p.c} × ${p.k}</span><b>${p.m}</b></div>`,
      )
      .join("");
    const um = {};
    S.tops.forEach((t) => (um[t.u] = um[t.u] || 0));
    S.secs.forEach((s) =>
      s.questions.forEach((q) => {
        if (q.alt) {
          um[q.unit] = (um[q.unit] || 0) + q.marks / 2;
          um[q.alt.unit] = (um[q.alt.unit] || 0) + q.marks / 2;
        } else um[q.unit] = (um[q.unit] || 0) + q.marks;
      }),
    );
    const us = Object.keys(um)
        .map(Number)
        .sort((a, b) => a - b),
      mx = Math.max(...Object.values(um), 1);
    $("#bUnits").innerHTML = us
      .map(
        (u) =>
          `<button class="ub ${S.prio.includes(u) ? "p" : ""} ${um[u] ? "" : "z"}" data-u="${u}" title="Shift more questions to Unit ${u}"><span class="${S.prio.includes(u) ? "pri" : ""}">U${u}${S.prio.includes(u) ? " ★" : ""}</span><div class="tr"><i style="width:${(um[u] / mx) * 100}%"></i></div><b>${Math.round(um[u])}</b></button>`,
      )
      .join("");
    $$("#bUnits .ub").forEach(
      (b) => (b.onclick = () => command(`More from unit ${b.dataset.u}`)),
    );
    const dd = { easy: 0, med: 0, hard: 0 };
    S.secs.forEach((s) => s.questions.forEach((q) => (dd[q.diff] += q.marks)));
    const dc = { easy: "#8ab8ff", med: "#f2f0e7", hard: "#ff7a45" };
    $("#bDiff").innerHTML = Object.keys(dd)
      .map((k) => `<i style="flex:${dd[k] || 0.001};background:${dc[k]}"></i>`)
      .join("");
    $("#bDiffL").innerHTML = Object.keys(dd)
      .map(
        (k) =>
          `<span style="--c:${dc[k]}">${{ easy: "Easy", med: "Mod", hard: "Hard" }[k]} <b>${Math.round((dd[k] / (S.total || 1)) * 100)}%</b></span>`,
      )
      .join("");
    const all = [];
    S.secs.forEach((s) =>
      s.questions.forEach((q) => {
        all.push(q.topic);
        q.alt && all.push(q.alt.topic);
      }),
    );
    const dup = all.length - new Set(all).size,
      miss = us.filter((u) => !um[u]);
    const chk = [
      [
        S.total === S.target,
        `Marks add up to ${S.target}`,
        `Marks total ${S.total}, target ${S.target}`,
      ],
      [
        !dup,
        "No repeated topics",
        `${dup} repeated topic${dup > 1 ? "s" : ""}`,
      ],
      [
        !miss.length,
        "Every unit covered",
        `Unit ${miss.join(", ")} not covered`,
      ],
    ];
    $("#bChecks").innerHTML = chk
      .map(
        (c) =>
          `<div class="chk ${c[0] ? "" : "bad"}"><i>${c[0] ? "✓" : "!"}</i>${c[0] ? c[1] : c[2]}</div>`,
      )
      .join("");
  }
  function replaceQ(a, c, unit) {
    const old = S.secs[a].questions[c];
    let tops = S.tops;
    if (unit) tops = tops.filter((t) => t.u === unit);
    const u = usedTopics();
    const q = mkQ(
      wpick(tops.length ? tops : S.tops, S.prio, u),
      old.marks,
      old.diff,
    );
    if (old.alt) q.alt = mkQ(wpick(S.tops, S.prio, u), old.marks, old.diff);
    S.secs[a].questions[c] = q;
  }
  function restyle(a, c, d) {
    const q = S.secs[a].questions[c],
      nq = mkQ({ u: q.unit, t: q.topic }, q.marks, d);
    q.text = nq.text;
    q.diff = d;
    if (q.alt) q.alt = mkQ({ u: q.alt.unit, t: q.alt.topic }, q.marks, d);
  }
  function newSet(name) {
    if (name === S.set) return;
    if (!demoMode)
      return revise(
        "Create an equivalent alternative set with fresh questions.",
        name,
      );
    snap();
    const prev = S;
    seed = name.charCodeAt(0) * 7919;
    const g = generate(name);
    g.prio = prev.prio;
    S = g;
    render();
    say(
      `Set ${name} is ready. Same pattern and unit weightage, fresh questions.`,
    );
  }

  /* ---------- conversation ---------- */
  function say(t, user) {
    const d = document.createElement("div");
    d.className = "msg " + (user ? "u" : "");
    d.textContent = t;
    $("#feed").append(d);
    setTimeout(
      () => {
        d.style.transition = "opacity .6s";
        d.style.opacity = 0;
        setTimeout(() => d.remove(), 650);
      },
      user ? 5000 : 9000,
    );
  }
  function suggest() {
    $("#sug").innerHTML = "";
    [
      "Replace Q3",
      "Make Q2 harder",
      "Give me Set B",
      "More from Unit 4",
      "Show answer key",
      "Make Q4 5 marks",
    ].forEach((s) => {
      const c = document.createElement("button");
      c.className = "chip";
      c.textContent = s;
      c.onclick = () => {
        $("#cin").value = s;
        $("#cin").focus();
      };
      $("#sug").append(c);
    });
  }
  function command(raw) {
    say(raw, 1);
    const t = raw.toLowerCase();
    snap();
    const num = (t.match(/(?:q|question|number)\s*(\d+)/) || [])[1],
      loc = num && locate(+num);
    if (
      /set\s*([abc])\b/.test(t) ||
      /another set|different set|new set/.test(t)
    ) {
      const nx = { A: "B", B: "C", C: "A" }[S.set];
      return newSet((t.match(/set\s*([abc])\b/) || [, nx])[1].toUpperCase());
    }
    if (/answer key|marking scheme/.test(t)) {
      const on = !/hide|remove|without/.test(t);
      setKey(on);
      return say(
        on
          ? "Marking scheme is now shown under every question."
          : "Answer key hidden.",
      );
    }
    if (/(more|focus|increase|emphasi[sz]e).*unit\s*(\d)/.test(t)) {
      if (!demoMode) return revise(raw);
      const u = +t.match(/unit\s*(\d)/)[1];
      if (!S.prio.includes(u)) S.prio.push(u);
      let c = 0;
      S.secs.forEach((s, a) =>
        s.questions.forEach((q, i) => {
          if (q.unit !== u && !S.prio.includes(q.unit) && c < 2) {
            replaceQ(a, i, u);
            c++;
          }
        }),
      );
      render();
      return say(
        c
          ? `Moved ${c} question${c > 1 ? "s" : ""} toward Unit ${u}.`
          : `Unit ${u} already has the weight it needs.`,
      );
    }
    if (!demoMode && !/undo|revert|docx|word|download|print|pdf/.test(t))
      return revise(raw);
    if (
      loc &&
      /replace|swap|change|different|another/.test(t) &&
      !/mark/.test(t)
    ) {
      replaceQ(loc[0], loc[1]);
      render(+num);
      return say(`Q${num} replaced with a fresh question.`);
    }
    if (loc && /harder|difficult|tougher|challeng/.test(t)) {
      restyle(loc[0], loc[1], "hard");
      render(+num);
      return say(`Q${num} is now harder.`);
    }
    if (loc && /easier|simpler|easy/.test(t)) {
      restyle(loc[0], loc[1], "easy");
      render(+num);
      return say(`Q${num} is now easier.`);
    }
    const mk = t.match(/(\d+)\s*marks?/);
    if (loc && mk) {
      const q = S.secs[loc[0]].questions[loc[1]];
      q.marks = +mk[1];
      if (q.alt) q.alt.marks = +mk[1];
      q.key = keyFor(q.topic, q.marks);
      render(+num);
      return say(
        S.total === S.target
          ? `Q${num} is now ${mk[1]} marks.`
          : `Q${num} is now ${mk[1]} marks. The paper totals ${S.total}, target was ${S.target}.`,
      );
    }
    if (/harder|difficult|tougher/.test(t)) {
      S.secs.forEach((s, a) =>
        s.questions.forEach((q, i) => {
          if (q.diff !== "hard" && i % 2 === 0) restyle(a, i, "hard");
        }),
      );
      render();
      return say("Made every alternate question harder.");
    }
    if (/easier|simpler/.test(t)) {
      S.secs.forEach((s, a) =>
        s.questions.forEach((q, i) => {
          if (i % 2 === 0) restyle(a, i, "easy");
        }),
      );
      render();
      return say("Made every alternate question easier.");
    }
    if (/undo|revert/.test(t)) return undo();
    if (/docx|word|download/.test(t)) return downloadDocx();
    if (/print|pdf/.test(t)) return print();
    say(
      "Try: “Replace Q3”, “Make Q2 harder”, “Make Q4 5 marks”, “More from Unit 4”, “Give me Set B” or “Show answer key”.",
    );
  }
  $("#send").onclick = () => {
    const v = $("#cin").value.trim();
    if (v) {
      $("#cin").value = "";
      command(v);
    }
  };
  $("#cin").onkeydown = (e) => {
    if (e.key === "Enter") $("#send").onclick();
    if (e.key === "Escape") e.target.blur();
  };
  voice($("#cmic"), (t) => command(t));

  /* ---------- flow ---------- */
  function setKey(on) {
    document.body.classList.toggle("keys", on);
    $("#vK").classList.toggle("on", on);
    $("#vQ").classList.toggle("on", !on);
  }
  $("#vQ").onclick = () => setKey(false);
  $("#vK").onclick = () => setKey(true);
  $("#print").onclick = () => print();
  $("#docx").onclick = () => downloadDocx();
  $("#back").onclick = () => {
    document.body.classList.remove("studio");
    scrollTo(0, 0);
  };
  $("#go").onclick = async () => {
    if (pending || $("#go").disabled) return;
    const loader = $("#loader");
    $("#lsteps").innerHTML = '<li class="show cur"><i></i>Generating your question paper…</li><li class="show">You can return to your brief while this finishes.</li>';
    const back = document.createElement("button");
    back.className = "btn";
    back.textContent = "Return to brief";
    back.onclick = () => loader.classList.remove("show");
    $("#lsteps").append(back);
    loader.classList.add("show");
    $("#go").disabled = true;
    try {
      demoMode = false;
      if ($("#journal").value.trim() === SAMPLE.trim() && !refs.length) {
        const health = await fetch("/api/health", { signal: AbortSignal.timeout(5000) });
        if (!health.ok) throw Error("Could not check AI availability. Please retry.");
        demoMode = !(await health.json()).aiConfigured;
      }
      seed = 42;
      S = demoMode ? generate("A") : await composeSet("A");
      hist = [];
      $("#undo").disabled = true;
      $("#feed").innerHTML = "";
      render();
      document.body.classList.add("studio");
      $("#deskarea").scrollTop = 0;
      say(demoMode
        ? "Offline sample ready. Edit questions or download the document."
        : "AI-generated paper ready. Review the questions and marks before exporting.");
      suggest();
    } catch (error) {
      document.body.classList.remove("studio");
      $("#hint").textContent = error.message;
      toast(error.message);
    } finally {
      loader.classList.remove("show");
      $("#go").disabled = false;
    }
  };
  upd();

  /* ---------- .docx writer (no libraries) ---------- */
  function para(txt, o = {}) {
    const rpr = `<w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="${o.sz || 24}"/></w:rPr>`;
    const run = (s) =>
      `<w:r>${rpr}<w:t xml:space="preserve">${esc(s)}</w:t></w:r>`;
    const body =
      o.right != null
        ? run(txt) + `<w:r>${rpr}<w:tab/></w:r>` + run(o.right)
        : run(txt);
    return `<w:p><w:pPr>${o.right != null ? '<w:tabs><w:tab w:val="right" w:pos="9400"/></w:tabs>' : ""}${o.bt ? '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="000000"/></w:pBdr>' : ""}<w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 80 : o.after}"/>${o.ind ? `<w:ind w:left="${o.ind}"/>` : ""}<w:jc w:val="${o.c ? "center" : "left"}"/></w:pPr>${body}</w:p>`;
  }
  function docXml(withKey) {
    let x =
      para(S.subject.toUpperCase(), { b: 1, c: 1, sz: 32, after: 0 }) +
      para(`Internal Assessment Examination · Set ${S.set}`, {
        c: 1,
        bt: 1,
        after: 160,
      }) +
      para(`Time: ${S.dur}`, {
        b: 1,
        right: `Max. Marks: ${S.total}`,
        after: 160,
      });
    let n = 0;
    S.secs.forEach((s) => {
      x +=
        para(s.name.toUpperCase(), { b: 1, c: 1, before: 200, after: 20 }) +
        para(s.ins, { i: 1, c: 1, sz: 22, after: 120 });
      s.questions.forEach((q) => {
        n++;
        if (q.alt)
          x +=
            para(`${n}. (a) ${q.text}`, { right: `(${q.marks})` }) +
            para("(OR)", { b: 1, c: 1, after: 20 }) +
            para(`(b) ${q.alt.text}`, { ind: 360 });
        else x += para(`${n}. ${q.text}`, { right: `(${q.marks})` });
        if (withKey)
          x += para(`Marking scheme: ${q.key}`, { i: 1, sz: 20, ind: 360 });
      });
    });
    return x + para("— End of paper —", { b: 1, c: 1, before: 300 });
  }
  const CT = (() => {
    const t = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc = (b) => {
    let c = ~0;
    for (const x of b) c = CT[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  };
  function zip(files) {
    const enc = new TextEncoder(),
      parts = [],
      cd = [];
    let off = 0;
    const w16 = (a, v) => a.push(v & 255, (v >> 8) & 255),
      w32 = (a, v) =>
        a.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
    files.forEach(([name, str]) => {
      const nb = enc.encode(name),
        d = enc.encode(str),
        c = crc(d),
        h = [];
      w32(h, 0x04034b50);
      w16(h, 20);
      w16(h, 0);
      w16(h, 0);
      w16(h, 0);
      w16(h, 0x21);
      w32(h, c);
      w32(h, d.length);
      w32(h, d.length);
      w16(h, nb.length);
      w16(h, 0);
      parts.push(new Uint8Array(h), nb, d);
      const e = [];
      w32(e, 0x02014b50);
      w16(e, 20);
      w16(e, 20);
      w16(e, 0);
      w16(e, 0);
      w16(e, 0);
      w16(e, 0x21);
      w32(e, c);
      w32(e, d.length);
      w32(e, d.length);
      w16(e, nb.length);
      w16(e, 0);
      w16(e, 0);
      w16(e, 0);
      w16(e, 0);
      w32(e, 0);
      w32(e, off);
      cd.push(new Uint8Array(e), nb);
      off += h.length + nb.length + d.length;
    });
    const cs = cd.reduce((a, b) => a + b.length, 0),
      end = [];
    w32(end, 0x06054b50);
    w16(end, 0);
    w16(end, 0);
    w16(end, files.length);
    w16(end, files.length);
    w32(end, cs);
    w32(end, off);
    w16(end, 0);
    return new Blob([...parts, ...cd, new Uint8Array(end)], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
  }
  function downloadDocx() {
    const withKey = document.body.classList.contains("keys"),
      W =
        'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const blob = zip([
      [
        "[Content_Types].xml",
        '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      ],
      [
        "_rels/.rels",
        '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      ],
      [
        "word/document.xml",
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${docXml(withKey)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`,
      ],
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${S.subject.replace(/\W+/g, "_")}_Set${S.set}${withKey ? "_with_key" : ""}.docx`;
    a.click();
    toast("Downloaded " + a.download);
  }
  if (location.hash === "#demo") {
    $("#journal").value = SAMPLE;
    upd();
    $("#go").click();
  }
}
