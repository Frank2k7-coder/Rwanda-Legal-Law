import os
import traceback
from pathlib import Path
from dotenv import load_dotenv
from langchain_groq import ChatGroq

# Explicitly load .env from the backend directory
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

api_key = os.getenv("GROQ_API_KEY")
if not api_key:
    raise RuntimeError(f"GROQ_API_KEY is missing. Looked in: {env_path}")

llm = ChatGroq(
    groq_api_key=api_key,
     model="openai/gpt-oss-120b",
    temperature=0.1,
    max_tokens=2048,
    timeout=60,
)

def get_llm_response(prompt: str):
    try:
        response = llm.invoke(prompt)
        return response.content
    except Exception as e:
        # Capture the entire error traceback as a string
        full_error = traceback.format_exc()
        
        # Print it to your terminal console
        print("--- FULL LLM ERROR TRACEBACK ---")
        print(full_error)
        
        # Return the detailed traceback string back to the application response
        return f"LLM Error Details:\n{full_error}"