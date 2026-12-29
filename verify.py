def clean(s):
    return " ".join(s.lower().split()).strip(" .,!?\"'")

def verify(points, message):
    kept = []
    rejected = []
    for item in points:
        quote = clean(item.get("quote", ""))
        if quote and quote in clean(message):
            kept.append(item)
        else:
            rejected.append(item)
    return kept, rejected

if __name__ == "__main__":
    message = "Need a page where people can sign up."
    fake_points = [
        {"point": "Sign-up", "quote": "people can sign up"},
        {"point": "Online payment", "quote": "pay online"},
    ]
    kept, rejected = verify(fake_points, message)
    print("KEPT:", kept)
    print("REJECTED:", rejected)