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
      if (item.question) add(li, "small", "Ask: " + item.question);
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
}

async function analyse() {
  const text = $("message").value.trim();
  const button = $("analyseBtn");
  button.disabled = true;
  button.textContent = "Analysing…";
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
    show(data);
    $("status").textContent = data.ai ? "" : "The AI is busy. Only vague words are shown. Try again shortly.";
    if (data.ai) save([{ text, data }, ...load()].slice(0, 10));
  } catch {
    $("status").textContent = "Could not analyse. Check your connection and try again.";
    step(0);
  }
  button.textContent = "Analyse brief";
  typed();
}

function drawHistory() {
  const box = $("historyList");
  box.textContent = "";
  const list = load();
  if (!list.length) add(box, "p", "No briefs yet.");
  for (const entry of list) {
    add(box, "button", entry.text.slice(0, 80)).onclick = () => {
      $("message").value = entry.text;
      typed();
      show(entry.data);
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