from flair.models import SequenceTagger
from flair.data import Sentence
import re
from typing import Dict, Optional, List
from fastapi import FastAPI
from pydantic import BaseModel

# Load the pre-trained NER model
tagger = SequenceTagger.load('ner')

# Define question types and their expected entity types/patterns
QUESTION_TYPES = {
    'name': {'entity_type': 'PER', 'pattern': r'\b(?:This is|My name is|I am)\s+([A-Za-z\s]+)\b'},
    'date': {'entity_type': 'DATE', 'pattern': r'\b(\d{1,2}\s*(?:January|February|March|April|May|June|July|August|September|October|November|December)\s*\d{4}|\d{1,2}/\d{1,2}/\d{4})\b'},
    'month': {'entity_type': None, 'pattern': r'\b(January|February|March|April|May|June|July|August|September|October|November|December)\b'},
    'amount': {'entity_type': None, 'pattern': r'\b\$?\d+(?:\.\d{2})?\b'},
    'price': {'entity_type': None, 'pattern': r'\b\$?\d+(?:\.\d{2})?\b'}
}

# Define form structure with questions
FORM_FIELDS = [
    {'name': 'name', 'question': 'What is your name?', 'value': None},
    {'name': 'date', 'question': 'When is your preferred date?', 'value': None},
    {'name': 'amount', 'question': 'What amount would you like to specify?', 'value': None}
]

# Dictionary to store session data
sessions = {}

# FastAPI app for server integration
app = FastAPI()

# Pydantic model for API requests
class ChatRequest(BaseModel):
    session_id: str
    message: str

def extract_entities(user_input: str, question_type: str) -> Optional[str]:
    """Extract the relevant entity based on the question type."""
    # Create a Sentence object for Flair
    sentence = Sentence(user_input)
    tagger.predict(sentence)

    # Get the question's expected entity type and pattern
    q_config = QUESTION_TYPES.get(question_type, {'entity_type': None, 'pattern': None})

    # Handle Flair NER entities
    if q_config['entity_type']:
        for entity in sentence.get_spans('ner'):
            if entity.tag == q_config['entity_type']:
                return entity.text

    # Handle pattern-based extraction
    if q_config['pattern']:
        match = re.search(q_config['pattern'], user_input, re.IGNORECASE)
        if match:
            return match.group(0)

    # Fallback for specific cases
    if question_type == 'name':
        match = re.search(q_config['pattern'], user_input, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    elif question_type in ('amount', 'price'):
        numbers = [token.text for token in sentence if token.text.replace('.', '', 1).isdigit()]
        if numbers:
            return numbers[0]

    return None

def process_input(session_id: str, user_input: str) -> None:
    """Process user input and update the form fields."""
    if session_id not in sessions:
        sessions[session_id] = [field.copy() for field in FORM_FIELDS]

    # Get the current unfilled field
    current_field = next((f for f in sessions[session_id] if f['value'] is None), None)
    if not current_field:
        return

    # Extract entity based on the current question type
    extracted_value = extract_entities(user_input, current_field['name'])
    if extracted_value:
        current_field['value'] = extracted_value

def generate_response(session_id: str) -> str:
    """Generate the next question or a completion message."""
    if session_id not in sessions:
        sessions[session_id] = [field.copy() for field in FORM_FIELDS]

    # Find the next unfilled field
    current_field = next((f for f in sessions[session_id] if f['value'] is None), None)
    if current_field:
        return current_field['question']

    # If all fields are filled, summarize
    summary = "Thank you! Here's what I have:\n"
    for field in sessions[session_id]:
        summary += f"{field['name'].capitalize()}: {field['value']}\n"
    summary += "Is this correct?"
    return summary

def all_fields_filled(session_id: str) -> bool:
    """Check if all fields in the session are filled."""
    if session_id not in sessions:
        return False
    return all(field['value'] is not None for field in sessions[session_id])

# API endpoint for chat
@app.post("/chat")
async def chat(request: ChatRequest):
    session_id = request.session_id
    message = request.message

    # Process the message and update form
    process_input(session_id, message)

    # Generate response
    response = generate_response(session_id)

    # Check if form is completed
    completed = all_fields_filled(session_id)

    # Return the result
    return {"response": response, "form": sessions.get(session_id, []), "completed": completed}

# Example conversation loop for testing
if __name__ == "__main__":
    session_id = "test_user"
    print("Bot: Hello! Let's get started.")
    while not all_fields_filled(session_id):
        response = generate_response(session_id)
        print(f"Bot: {response}")
        user_input = input("You: ")
        process_input(session_id, user_input)
    
    # Print final response
    print(f"Bot: {generate_response(session_id)}")
