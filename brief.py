from gaps import CHECKLIST

def build_brief(message, kept):
    details = []
    tasks = []
    questions = []

    for area, label, default_question in CHECKLIST:
        items = [i for i in kept if i.get("area") == area]
        confirmed = [i.get("point", "") for i in items if i.get("status") == "Confirmed"]
        unclear = [i for i in items if i.get("status") != "Confirmed"]

        value = "; ".join(confirmed)
        if unclear:
            quotes = "; ".join(f'"{i.get("quote", "")}"' for i in unclear)
            note = f"Unclear, to be confirmed (client said {quotes})"
            value = f"{value}. {note}" if value else note
        elif not value:
            value = "Missing, to be confirmed"
        details.append(f"{label}: {value}")

        if area in ("goal", "pages", "features", "content"):
            tasks += [f"[ ] {point}" for point in confirmed]

        if not items:
            questions.append(default_question)
        for i in unclear:
            questions.append(i.get("question") or default_question)

    brief = "\n".join(
        ["PROJECT BRIEF", "", "Original request:", f'"{message}"', ""]
        + details
        + ["", "DELIVERABLES CHECKLIST"]
        + (tasks or ["To be confirmed"])
    )
    numbered = "\n".join(f"{n}. {q}" for n, q in enumerate(questions, 1))
    return brief, numbered