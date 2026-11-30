async function reference(file) {
  if (file.size > 4000000) throw Error("Choose sources under 4 MB each.");
  if (/\.(md|markdown|txt)$/i.test(file.name))
    return { name: file.name, mime: "text/plain", content: await file.text() };
  const mime =
    file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "");
  if (
    !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mime)
  )
    throw Error("Use PDF, JPEG, PNG, WebP, Markdown or text.");
  const content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(Error("Could not read " + file.name));
    reader.readAsDataURL(file);
  });
  return { name: file.name, mime, content };
}

async function request(path, files, payload) {
  const sources = await Promise.all(files.map(reference));
  const response = await fetch(path, {
    signal: AbortSignal.timeout(210000),
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, sources }),
  }).catch(error => {
    if (error.name === "TimeoutError") throw Error("Generation took too long. Please retry with fewer questions.");
    throw Error("The server connection failed. Your brief is still available.");
  });
  if (path === "/api/papers/chat" && (response.status === 404 || response.status === 405)) {
    throw Error("Restart QuestionPaper to load the updated chat backend.");
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Error(
      typeof error.detail === "string"
        ? error.detail
        : "Could not compose this paper. Check the sources and brief.",
    );
  }
  return response.json();
}

export async function requestPaper(files, journal) {
  const result = await request("/api/papers", files, { journal });
  return result.papers[0];
}

export function requestPaperChat(files, payload) {
  return request("/api/papers/chat", files, payload);
}

export function toStudio(paper, defaults, set) {
  const units = new Map(),
    sections = new Map(),
    tops = [];
  function option(o, marks) {
    if (!units.has(o.unit))
      units.set(o.unit, Number(o.unit.match(/\d+/)?.[0]) || units.size + 1);
    const unit = units.get(o.unit);
    tops.push({ u: unit, t: o.question });
    return {
      unit,
      topic: o.question,
      text: o.question,
      marks,
      diff: o.difficulty === "medium" ? "med" : o.difficulty,
      key:
        o.answer +
        " · " +
        Object.entries(o.rubric)
          .map(([criterion, value]) => criterion + " (" + value + ")")
          .join(" · "),
    };
  }
  for (const slot of paper.questions) {
    const q = option(slot.options[0], slot.marks);
    if (slot.options[1]) {
      q.alt = option(slot.options[1], slot.marks);
      q.key = "(a) " + q.key + " · (b) " + q.alt.key;
    }
    if (!sections.has(slot.marks)) sections.set(slot.marks, []);
    sections.get(slot.marks).push(q);
  }
  const secs = Array.from(sections, ([marks, questions], i) => ({
    marks,
    questions,
    name: "Part " + String.fromCharCode(65 + i),
    ins:
      "Answer all questions" +
      (questions.some((q) => q.alt)
        ? " with either alternative where offered"
        : "") +
      " · " +
      questions.length +
      " × " +
      marks +
      " = " +
      questions.length * marks,
  }));
  return {
    ...defaults,
    subject: paper.title,
    secs,
    tops,
    set,
    total: paper.questions.reduce((n, q) => n + q.marks, 0),
  };
}
