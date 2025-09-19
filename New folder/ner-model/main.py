from fastapi import FastAPI
from pydantic import BaseModel
import spacy
import re

# Load spaCy model
nlp = spacy.load("en_core_web_sm")

# Define the form template and extraction patterns
form_template = {"name": None, "age": None, "favorite_color": None}
patterns = {
    "name": r"(?:my name is|I'm|call me)\s+([A-Za-z]+)",
    "age": r"(\d+)\s*(years old|years|yrs)?",
    "favorite_color": r"(?:favorite color is|I like)\s+([A-Za-z]+)"
}

# Initialize FastAPI app
app = FastAPI()

# In-memory storage for form states
form_states = {}

# Helper functions
def extract_fields(message: str, form: dict) -> dict:
    doc = nlp(message)
    for ent in doc.ents:
        if ent.label_ == "PERSON" and "name" in form and form["name"] is None:
            form["name"] = ent.text
        elif ent.label_ == "DATE" and "age" in form and form["age"] is None:
            age_match = re.search(r"\d+", ent.text)
            if age_match:
                form["age"] = age_match.group(0)
    for field, pattern in patterns.items():
        match = re.search(pattern, message, re.IGNORECASE)
        if match:
            form[field] = match.group(1)
    return form

def get_next_unfilled_field(form: dict) -> str:
    for field, value in form.items():
        if value is None:
            return field
    return None

def generate_response(form: dict) -> str:
    next_field = get_next_unfilled_field(form)
    if next_field:
        questions = {
            "name": "What’s your name?",
            "age": "How old are you?",
            "favorite_color": "What’s your favorite color?"
        }
        return questions[next_field]
    return "Looks like we’ve got everything! Is this correct?"

# Pydantic model for request body
class ChatRequest(BaseModel):
    session_id: str
    message: str

# API endpoint for chat
@app.post("/chat")
async def chat(request: ChatRequest):
    session_id = request.session_id
    message = request.message

    # Get or create form for this session
    if session_id not in form_states:
        form_states[session_id] = form_template.copy()
    form = form_states[session_id]

    # Process the message and update form
    form = extract_fields(message, form)

    # Generate response
    response = generate_response(form)

    # Check if form is completed
    completed = get_next_unfilled_field(form) is None

    # Return the result
    return {"response": response, "form": form, "completed": completed}