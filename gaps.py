CHECKLIST = [
    ("goal", "Goal", "What should this project achieve?"),
    ("pages", "Pages", "Which pages or screens do you need?"),
    ("features", "Features", "What should users be able to do?"),
    ("done", "Definition of done", "What must work for you to approve it?"),
    ("deadline", "Deadline", "What date do you need it by?"),
    ("budget", "Budget", "What budget range do you have?"),
    ("content", "Content", "Who will provide the text and images?"),
    ("audience", "Audience", "Who will use it?"),
    ("design", "Design", "Is there a look or example you like?"),
    ("responsibilities", "Responsibilities", "Who handles updates and approvals?"),
]

def find_missing(kept):
    covered = {item.get("area") for item in kept}
    missing = []
    for area, label, question in CHECKLIST:
        if area not in covered:
            missing.append({"area": area, "label": label, "question": question})
    return missing

if __name__ == "__main__":
    fake_kept = [{"area": "goal"}, {"area": "design"}, {"area": "deadline"}]
    for item in find_missing(fake_kept):
        print(item["label"], "->", item["question"])