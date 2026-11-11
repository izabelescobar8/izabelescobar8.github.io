(function () {
  const P = window.PUZZLE;
  const STORE_KEY = "dn-headline-crossword-2026-11-09";
  const $ = (id) => document.getElementById(id);
  const gridEl = $("cw-grid");

  // ---------- Build model ----------
  const cells = [];
  for (let r = 0; r < P.rows; r++) {
    cells.push([]);
    for (let c = 0; c < P.cols; c++) cells[r].push(null);
  }
  P.words.forEach((w, i) => {
    w.cells = [];
    for (let k = 0; k < w.answer.length; k++) {
      const r = w.row + (w.dir === "down" ? k : 0);
      const c = w.col + (w.dir === "across" ? k : 0);
      if (!cells[r][c]) cells[r][c] = { r, c, ans: w.answer[k], words: {} };
      cells[r][c].words[w.dir] = i;
      w.cells.push(cells[r][c]);
    }
  });

  // Number the starting squares in reading order.
  let n = 0;
  const starts = {};
  P.words.slice().sort((a, b) => a.row - b.row || a.col - b.col).forEach((w) => {
    const key = w.row + "," + w.col;
    if (!starts[key]) starts[key] = ++n;
    w.num = starts[key];
  });

  // ---------- Render grid ----------
  gridEl.style.gridTemplateColumns = `repeat(${P.cols}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${P.rows}, 1fr)`;
  for (let r = 0; r < P.rows; r++) {
    for (let c = 0; c < P.cols; c++) {
      const cell = cells[r][c];
      const div = document.createElement("div");
      div.className = "cw-cell";
      if (!cell) {
        div.classList.add("block");
        div.setAttribute("aria-hidden", "true");
      } else {
        const num = starts[r + "," + c];
        if (num) {
          const s = document.createElement("span");
          s.className = "cw-num";
          s.textContent = num;
          div.appendChild(s);
        }
        const inp = document.createElement("input");
        inp.autocomplete = "off";
        inp.autocapitalize = "characters";
        inp.spellcheck = false;
        inp.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}`);
        div.appendChild(inp);
        cell.el = div;
        cell.input = inp;
        bindCell(cell);
      }
      gridEl.appendChild(div);
    }
  }

  // ---------- Render clues ----------
  const clueEls = [];
  ["across", "down"].forEach((dir) => {
    const ol = $("cw-" + dir);
    P.words
      .map((w, i) => ({ w, i }))
      .filter((x) => x.w.dir === dir)
      .sort((a, b) => a.w.num - b.w.num)
      .forEach(({ w, i }) => {
        const li = document.createElement("li");
        li.innerHTML = `<b>${w.num}</b><span></span>`;
        li.querySelector("span").textContent = `${w.clue} (${w.answer.length})`;
        li.addEventListener("click", (e) => {
          if (e.target.tagName === "A") return;
          const first = w.cells.find((c) => !c.input.value) || w.cells[0];
          select(first, w.dir);
        });
        ol.appendChild(li);
        clueEls[i] = li;
      });
  });

  // ---------- State ----------
  let cur = null;
  let dir = "across";
  let elapsed = 0;
  let timer = null;
  let solved = false;

  function wordAt(cell, d) {
    const i = cell.words[d];
    return i === undefined ? null : P.words[i];
  }

  function select(cell, d) {
    if (!cell) return;
    if (d && cell.words[d] !== undefined) dir = d;
    else if (cell.words[dir] === undefined) dir = dir === "across" ? "down" : "across";
    cur = cell;
    paint();
    if (document.activeElement !== cell.input) cell.input.focus({ preventScroll: window.innerWidth > 800 });
  }

  function paint() {
    document.querySelectorAll("#cw-grid .word, #cw-grid .cur").forEach((el) => el.classList.remove("word", "cur"));
    clueEls.forEach((li) => li && li.classList.remove("active"));
    if (!cur) return;
    const w = wordAt(cur, dir);
    w.cells.forEach((c) => c.el.classList.add("word"));
    cur.el.classList.add("cur");
    const li = clueEls[P.words.indexOf(w)];
    li.classList.add("active");
    if (window.innerWidth > 800) li.scrollIntoView({ block: "nearest" });
    $("cw-active").innerHTML = `<b>${w.num} ${w.dir === "across" ? "Across" : "Down"}</b><span></span>`;
    $("cw-active").querySelector("span").textContent = w.clue;
  }

  function step(delta) {
    const w = wordAt(cur, dir);
    const idx = w.cells.indexOf(cur) + delta;
    if (idx >= 0 && idx < w.cells.length) select(w.cells[idx], dir);
  }

  function nextEmptyInWord() {
    const w = wordAt(cur, dir);
    const idx = w.cells.indexOf(cur);
    const after = w.cells.slice(idx + 1).find((c) => !c.input.value);
    if (after) return select(after, dir);
    if (idx < w.cells.length - 1) return select(w.cells[idx + 1], dir);
    // End of word: move on to the next unfinished clue.
    jumpClue(1, true);
  }

  function orderedWords() {
    return ["across", "down"].flatMap((d) =>
      P.words.filter((w) => w.dir === d).sort((a, b) => a.num - b.num)
    );
  }

  function jumpClue(delta, skipFilled) {
    const list = orderedWords();
    let i = list.indexOf(wordAt(cur, dir));
    for (let t = 0; t < list.length; t++) {
      i = (i + delta + list.length) % list.length;
      const w = list[i];
      const empty = w.cells.find((c) => !c.input.value);
      if (!skipFilled || empty) return select(empty || w.cells[0], w.dir);
    }
  }

  function move(dr, dc) {
    let r = cur.r + dr, c = cur.c + dc;
    const want = dr ? "down" : "across";
    if (dir !== want && cur.words[want] !== undefined) { dir = want; return paint(); }
    while (r >= 0 && c >= 0 && r < P.rows && c < P.cols) {
      if (cells[r][c]) return select(cells[r][c], want);
      r += dr; c += dc;
    }
  }

  function setLetter(cell, ch) {
    cell.input.value = ch;
    cell.el.classList.remove("wrong");
    startTimer();
    afterChange();
  }

  // ---------- Events ----------
  function bindCell(cell) {
    let wasCur = false;
    cell.input.addEventListener("pointerdown", () => { wasCur = cur === cell; });
    cell.input.addEventListener("click", () => {
      if (wasCur && cell.words.across !== undefined && cell.words.down !== undefined) {
        dir = dir === "across" ? "down" : "across";
        paint();
      }
    });
    cell.input.addEventListener("focus", () => { if (cur !== cell) select(cell); });
    cell.input.addEventListener("keydown", (e) => onKey(e, cell));
    // Fallback for mobile keyboards that don't send key names.
    cell.input.addEventListener("beforeinput", () => { cell.last = cell.input.value; });
    // Also handles pasted or autocompleted text by spreading it across the word.
    cell.input.addEventListener("input", () => {
      let letters = cell.input.value.replace(/[^a-z]/gi, "").toUpperCase();
      const prev = cell.last || "";
      if (prev && letters.length > 1) letters = letters.replace(prev, "");
      cell.input.value = prev;
      if (solved) return;
      if (!letters) { cell.input.value = ""; cell.last = ""; afterChange(); return; }
      for (const ch of letters) {
        setLetter(cur, ch);
        const before = cur;
        nextEmptyInWord();
        if (cur === before) break;
      }
    });
  }

  function onKey(e, cell) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (/^[a-z]$/i.test(k)) {
      e.preventDefault();
      if (solved) return;
      setLetter(cell, k.toUpperCase());
      nextEmptyInWord();
    } else if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      if (solved) return;
      if (cell.input.value || k === "Delete") { cell.input.value = ""; cell.el.classList.remove("wrong"); afterChange(); }
      else { step(-1); if (cur.input.value) { cur.input.value = ""; cur.el.classList.remove("wrong"); afterChange(); } }
    } else if (k === "ArrowRight") { e.preventDefault(); move(0, 1); }
    else if (k === "ArrowLeft") { e.preventDefault(); move(0, -1); }
    else if (k === "ArrowDown") { e.preventDefault(); move(1, 0); }
    else if (k === "ArrowUp") { e.preventDefault(); move(-1, 0); }
    else if (k === "Tab" || k === "Enter") { e.preventDefault(); jumpClue(e.shiftKey ? -1 : 1, false); }
    else if (k === " ") {
      e.preventDefault();
      if (cell.words.across !== undefined && cell.words.down !== undefined) { dir = dir === "across" ? "down" : "across"; paint(); }
    }
  }

  $("cw-check").addEventListener("click", () => {
    allCells().forEach((c) => {
      if (c.input.value && c.input.value !== c.ans) c.el.classList.add("wrong");
    });
    refocus();
  });
  $("cw-reveal-word").addEventListener("click", () => {
    if (!cur) select(P.words[0].cells[0], P.words[0].dir);
    wordAt(cur, dir).cells.forEach(reveal);
    startTimer();
    afterChange();
    refocus();
  });
  $("cw-reveal-all").addEventListener("click", () => {
    if (!confirm("Reveal the whole puzzle?")) return;
    allCells().forEach(reveal);
    afterChange();
  });
  $("cw-clear").addEventListener("click", () => {
    if (!confirm("Clear the grid and reset the timer?")) return;
    allCells().forEach((c) => { c.input.value = ""; c.el.classList.remove("wrong", "revealed", "solved"); });
    solved = false;
    elapsed = 0;
    stopTimer();
    renderTime();
    $("cw-done").hidden = true;
    afterChange();
    select(P.words[0].cells[0], P.words[0].dir);
  });

  function reveal(c) {
    if (c.input.value !== c.ans) { c.input.value = c.ans; c.el.classList.add("revealed"); }
    c.el.classList.remove("wrong");
  }
  function refocus() { if (cur) cur.input.focus({ preventScroll: true }); }
  function allCells() { return cells.flat().filter(Boolean); }

  // ---------- Progress, timer, completion ----------
  function afterChange() {
    P.words.forEach((w, i) => {
      const done = w.cells.every((c) => c.input.value === c.ans);
      const li = clueEls[i];
      li.classList.toggle("done", done);
      let a = li.querySelector("a");
      if (done && !a) {
        a = document.createElement("a");
        a.href = w.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "Read story →";
        li.querySelector("span").after(a);
      } else if (!done && a) a.remove();
    });
    if (!solved && allCells().every((c) => c.input.value === c.ans)) finish();
    save();
  }

  function finish() {
    solved = true;
    stopTimer();
    allCells().forEach((c) => c.el.classList.add("solved"));
    const helped = allCells().some((c) => c.el.classList.contains("revealed"));
    $("cw-done-msg").textContent = helped
      ? `You finished in ${fmt(elapsed)}, with a little help from the reveal button.`
      : `You solved this week’s headline crossword in ${fmt(elapsed)}. Nice reporting.`;
    const ul = $("cw-stories");
    ul.innerHTML = "";
    orderedWords().forEach((w) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = w.url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = w.headline;
      li.appendChild(a);
      ul.appendChild(li);
    });
    $("cw-done").hidden = false;
    $("cw-done").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startTimer() {
    if (timer || solved) return;
    timer = setInterval(() => { elapsed++; renderTime(); if (elapsed % 5 === 0) save(); }, 1000);
  }
  function stopTimer() { clearInterval(timer); timer = null; }
  function fmt(s) {
    const m = Math.floor(s / 60), sec = String(s % 60).padStart(2, "0");
    return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
  }
  function renderTime() { $("cw-timer").textContent = fmt(elapsed); }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopTimer();
    else if (elapsed > 0 && !solved) startTimer();
  });

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        letters: allCells().map((c) => c.input.value || "."),
        revealed: allCells().map((c) => (c.el.classList.contains("revealed") ? 1 : 0)),
        elapsed,
      }));
    } catch (e) { /* storage unavailable: progress just won't persist */ }
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (!s) return;
      allCells().forEach((c, i) => {
        const ch = s.letters[i];
        if (ch && ch !== ".") c.input.value = ch;
        if (s.revealed[i]) c.el.classList.add("revealed");
      });
      elapsed = s.elapsed || 0;
      renderTime();
    } catch (e) { /* ignore bad or missing saves */ }
  }

  load();
  const wasSolved = allCells().every((c) => c.input.value === c.ans);
  if (wasSolved) {
    solved = true;
    allCells().forEach((c) => c.el.classList.add("solved"));
  }
  afterChange();
  if (wasSolved) finish();
  else if (elapsed > 0) startTimer();
  cur = P.words[0].cells[0];
  dir = P.words[0].dir;
  paint();
})();
