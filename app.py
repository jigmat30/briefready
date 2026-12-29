from flask import Flask, request
from markupsafe import escape
from rules import find_vague_words
from ai import extract_points
from verify import verify
from gaps import find_missing
from brief import build_brief

app = Flask(__name__)

def section(title, lines):
    items = "".join(f"<li>{line}</li>" for line in lines) or "<li>None</li>"
    kind = title.split()[0].lower()
    return f'<div class="card {kind}"><h2>{title}</h2><ul>{items}</ul></div>'

def box(title, box_id, content):
    return f"""<div class="card"><h2>{title}</h2>
    <textarea id="{box_id}" rows="16">{escape(content)}</textarea>
    <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('{box_id}').value); this.textContent='Copied'">Copy</button></div>"""

def review(text):
    points = extract_points(text)
    kept, rejected = verify(points, text)
    print("Rejected:", rejected)

    confirmed = []
    unclear = []
    for item in kept:
        line = f"{escape(item.get('point', ''))} (client said: \"{escape(item.get('quote', ''))}\")"
        if item.get("status") == "Confirmed":
            confirmed.append(line)
        else:
            unclear.append(f"{line}<br>Ask: {escape(item.get('question', ''))}")

    missing = [f"<b>{m['label']}:</b> {m['question']}" for m in find_missing(kept)]
    brief, questions = build_brief(text, kept)
    return (section("Confirmed", confirmed)
            + section("Unclear", unclear)
            + section("Missing", missing)
            + box("Draft brief (you can edit it)", "brief", brief)
            + box("Questions for the client", "questions", questions))

@app.route("/", methods=["GET", "POST"])
def home():
    text = request.form.get("request_text", "").strip()
    result = ""
    if text:
        try:
            result = review(text)
        except Exception as error:
            print("AI error:", error)
            result = "<p><b>The AI is unavailable right now.</b> Only the word check is shown. Please try again.</p>"
        words = [f"{escape(w)}: {q}" for w, q in find_vague_words(text)]
        result += section("Vague words found", words)

        return f"""<!doctype html>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>BriefReady</title>
    <link rel="stylesheet" href="/static/style.css">
    <h1>BriefReady</h1>
    <p class="tagline">Turn a vague project request into a clear brief.</p>
    <form method="post" onsubmit="this.querySelector('button').textContent='Analysing, please wait...'">
      <textarea name="request_text" rows="6" maxlength="3000" placeholder="Paste the client's message here">{escape(text)}</textarea>
      <button>Analyse</button>
    </form>
    {result}
    """

if __name__ == "__main__":
    app.run(debug=True)