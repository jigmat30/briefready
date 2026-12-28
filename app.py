from flask import Flask, request
from markupsafe import escape
from rules import find_vague_words

app = Flask(__name__)

@app.route("/", methods=["GET", "POST"])
def home():
    text = request.form.get("request_text", "")
    items = ""
    for word, question in find_vague_words(text):
        items += f"<li><b>Unclear:</b> '{escape(word)}'. Ask: {question}</li>"
    return f"""
    <h1>BriefReady</h1>
    <form method="post">
      <textarea name="request_text" rows="8" cols="60">{escape(text)}</textarea><br>
      <button>Analyse</button>
    </form>
    <p>{escape(text)}</p>
    <ul>{items}</ul>
    """

if __name__ == "__main__":
    app.run(debug=True)