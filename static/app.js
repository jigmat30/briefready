const $ = id => document.getElementById(id);
const KEY = "briefready-history";
const example = "Need a page for our cross-country run where people can sign up. Make it catchy, we want it before the posters go out.";

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} }

function step(n) {
  document.querySelectorAll(".steps li").forEach((li, i) => li.classList.toggle("on", i === n));
}

function typed() {
  const text = $("message").value.trim();
  $("words").textContent = (text ? text.split(/\s+/).length : 0) + " words";
  $("analyseBtn").disabled = !text;
}

// textContent (not innerHTML) so pasted text can never run as code
function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

function show(data) {
  for (const name of ["confirmed", "unclear", "missing"]) {
    const group = document.querySelector(`[data-g="${name}"]`);
    const list = group.querySelector("ul");
    const items = data ? data[name] : [];
    list.textContent = "";
    group.querySelector("em").textContent = items.length + (items.length === 1 ? " item" : " items");
    for (const item of items) {
      const li = add(list, "li", name === "missing" ? item.label : item.point);
      if (item.quote) add(li, "small", `Client said: “${item.quote}”`);
      if (item.question && name === "unclear") add(li, "small", "Ask: " + item.question);
      if (item.quote && data.ai) {
        add(li, "button", "Show in request").onclick = () => highlight(data.text, item.quote);
        add(li, "button", name === "confirmed" ? "Mark unclear" : "Mark confirmed").onclick = () => relabel(data, item);
      }
    }
  }
  const score = data ? data.completeness : 0;
  $("bar").value = score;
  $("percent").textContent = score + "%";
  const ready = Boolean(data && data.brief);
  $("editor").hidden = !ready;
  $("brief").value = ready ? data.brief : "";
  $("questions").value = ready ? data.questions : "";
  document.querySelectorAll("[data-copy], #downloadBtn").forEach(b => b.disabled = !ready);
  step(data ? 2 : 0);
  $("source").hidden = true;
  drawTasks(ready ? data.confirmed : []);
  shownBrief = $("brief").value;
}

let shownBrief = "";

function highlight(text, quote) {
  const clean = quote.replace(/^[\s.,!?"']+|[\s.,!?"']+$/g, "");
  const at = text.toLowerCase().indexOf(clean.toLowerCase());
  if (at < 0) return;
  const box = $("source");
  box.textContent = text.slice(0, at);
  add(box, "mark", text.slice(at, at + clean.length));
  box.append(text.slice(at + clean.length));
  box.hidden = false;
  box.scrollIntoView({ block: "nearest" });
}

async function relabel(data, item) {
  if ($("brief").value !== shownBrief && !confirm("This rebuilds the brief and replaces your edits. Continue?")) return;
  const old = item.status;
  item.status = old === "Confirmed" ? "Unclear" : "Confirmed";
  try {
    const response = await fetch("/api/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: data.text, items: [...data.confirmed, ...data.unclear] })
    });
    if (!response.ok) throw new Error();
    show({ ...(await response.json()), text: data.text });
  } catch {
    item.status = old;
    $("status").textContent = "Could not change the label. Try again.";
  }
}

function drawTasks(confirmed) {
  const tasks = confirmed.filter(i => ["goal", "pages", "features", "content"].includes(i.area));
  $("deliverables").hidden = !tasks.length;
  $("tasks").textContent = "";
  const count = () => $("progressText").textContent = `${tasks.filter(t => t.done).length} of ${tasks.length} completed`;
  for (const task of tasks) {
    const label = add($("tasks"), "label", "");
    const tick = add(label, "input", "");
    tick.type = "checkbox";
    tick.checked = Boolean(task.done);
    tick.onchange = () => { task.done = tick.checked; count(); };
    label.append(" " + task.point);
  }
  count();
}

async function analyse() {
  const text = $("message").value.trim();
  const button = $("analyseBtn");
  button.disabled = true;
  button.textContent = "Checking…";
  $("status").textContent = "This can take up to a minute.";
  show(null);
  step(1);
  try {
    const response = await fetch("/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    data.text = text;
    show(data);
    $("status").textContent = data.ai ? "" : "The AI is busy. Only vague words are shown. Try again shortly.";
    if (data.ai) save([{ text, data }, ...load()].slice(0, 10));
  } catch {
    $("status").textContent = "Could not analyse. Check your connection and try again.";
    step(0);
  }
  button.textContent = "Check this request";
  typed();
}

function drawHistory() {
  const box = $("historyList");
  box.textContent = "";
  const list = load();
  if (!list.length) add(box, "p", "Nothing saved yet.");
  for (const entry of list) {
    add(box, "button", entry.text.slice(0, 80)).onclick = () => {
      $("message").value = entry.text;
      typed();
      show({ ...entry.data, text: entry.text });
      $("history").hidden = true;
    };
  }
}

function reset() { $("message").value = ""; $("status").textContent = ""; typed(); show(null); }

$("message").oninput = typed;
$("analyseBtn").onclick = analyse;
$("exampleBtn").onclick = () => { $("message").value = example; typed(); };
$("clearBtn").onclick = $("newBtn").onclick = reset;
$("historyBtn").onclick = () => { $("history").hidden = !$("history").hidden; drawHistory(); };
$("clearHistory").onclick = () => { save([]); drawHistory(); };

document.querySelectorAll("[data-copy]").forEach(b => b.onclick = async () => {
  const label = b.textContent;
  await navigator.clipboard.writeText($(b.dataset.copy).value);
  b.textContent = "Copied";
  setTimeout(() => b.textContent = label, 1500);
});

$("downloadBtn").onclick = () => {
  const link = document.createElement("a");
  const content = $("brief").value + "\n\nQUESTIONS FOR THE CLIENT\n" + $("questions").value;
  link.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  link.download = "project-brief.txt";
  link.click();
};

document.querySelectorAll("[data-f]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-f]").forEach(x => x.classList.toggle("on", x === b));
  document.querySelectorAll("[data-g]").forEach(g => g.hidden = b.dataset.f !== "all" && g.dataset.g !== b.dataset.f);
});