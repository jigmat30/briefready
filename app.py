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
    confirmed = [i for i in kept if i.get("status") == "Confirmed"]
    unclear = [i for i in kept if i.get("status") != "Confirmed"]
    done = {i.get("area") for i in confirmed} - {i.get("area") for i in unclear}
    brief, questions = build_brief(text, kept)
    return jsonify(ai=True, confirmed=confirmed, unclear=unclear,
                   missing=find_missing(kept),
                   completeness=round(100 * len(done) / len(CHECKLIST)),
                   brief=brief, questions=questions)

if __name__ == "__main__":
    app.run(debug=True)