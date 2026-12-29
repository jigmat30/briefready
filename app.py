from flask import Flask, request, jsonify
from rules import find_vague_words
from ai import extract_points
from verify import verify
from gaps import find_missing, CHECKLIST
from brief import build_brief

app = Flask(__name__)

@app.route("/")
def home():
    return app.send_static_file("index.html")

@app.route("/api/analyse", methods=["POST"])
def analyse():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", ""))[:3000].strip()
    if not text:
        return jsonify(error="Paste a message first."), 400

    try:
        kept, rejected = verify(extract_points(text), text)
    except Exception as error:
        print("AI error:", error)
        words = [{"point": f"\"{w}\" is vague", "quote": w, "question": q}
                 for w, q in find_vague_words(text)]
        return jsonify(ai=False, confirmed=[], unclear=words, missing=[],
                       completeness=0, brief="", questions="")

    print("Rejected:", rejected)
    return jsonify(make_result(text, kept))

@app.route("/api/update", methods=["POST"])
def update():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", ""))[:3000]
    items = [i for i in data.get("items", []) if isinstance(i, dict)]
    kept, _ = verify(items, text)
    return jsonify(make_result(text, kept))

PRIORITY = {"High": ["goal", "pages", "features", "done", "deadline"],
            "Medium": ["budget", "content", "audience"],
            "Low": ["design", "responsibilities"]}

def make_result(text, kept):
    confirmed = [i for i in kept if i.get("status") == "Confirmed"]
    unclear = [i for i in kept if i.get("status") != "Confirmed"]
    missing = find_missing(kept)
    done = {i.get("area") for i in confirmed} - {i.get("area") for i in unclear}
    brief, _ = build_brief(text, kept)

    defaults = {area: question for area, label, question in CHECKLIST}
    asks = []
    for areas in PRIORITY.values():   # most important questions come first
        asks += [i.get("question") or defaults[i["area"]] for i in unclear if i.get("area") in areas]
        asks += [m["question"] for m in missing if m["area"] in areas]
    message = ""
    if asks:
        numbered = "\n".join(f"{n}. {q}" for n, q in enumerate(asks, 1))
        message = ("Hi,\n\nThank you for your request. Before I start, "
                   "could you help me with these details?\n\n"
                   f"{numbered}\n\nThank you!")

    return dict(ai=True, confirmed=confirmed, unclear=unclear, missing=missing,
                completeness=round(100 * len(done) / len(CHECKLIST)),
                brief=brief, questions=message)

if __name__ == "__main__":
    app.run(debug=True)