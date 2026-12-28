import re

VAGUE_WORDS = {
    "simple": "What must it include, and what can be left out?",
    "modern": "Can you share a page whose look you like?",
    "catchy": "What feeling or style should it have?",
    "soon": "What exact date do you need it by?",
    "quickly": "What exact date do you need it by?",
    "asap": "What is the latest date that works?",
}

def find_vague_words(text):
    found = []
    for word, question in VAGUE_WORDS.items():
        match = re.search(rf"\b{word}\b", text, re.IGNORECASE)
        if match:
            found.append((match.group(), question))
    return found