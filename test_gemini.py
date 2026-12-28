from dotenv import load_dotenv
from google import genai

load_dotenv()
client = genai.Client()

response = client.models.generate_content(
    model="gemini-3.8-flash",
    contents="Which phrases are vague in this request: 'Make it eye-grabbing'? Answer in two lines.",
)
print(response.text)