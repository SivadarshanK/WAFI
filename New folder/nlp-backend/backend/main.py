# backend/main.py

import re
import json
import httpx
import uvicorn
import spacy
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict

# Load spaCy model
nlp = spacy.load("en_core_web_md")

# In-memory session storage for demo purposes
# In production, consider using a database or Redis.
sessions = {}

# Models for API requests
class StartRequest(BaseModel):
    sessionId: str
    labelset: List[str]
    callbackUrl: str  # URL to send final responses to

class MessageRequest(BaseModel):
    sessionId: str
    message: str

class SessionData:
    def __init__(self, session_id: str, labelset: List[str], callback_url: str):
        self.session_id = session_id
        self.labelset = labelset  # All labels that need to be filled
        self.responses: Dict[str, str] = {}  # Filled answers
        self.callback_url = callback_url

    def next_label(self) -> Optional[str]:
        """Return the next unfilled label or None if complete."""
        for label in self.labelset:
            if label not in self.responses:
                return label
        return None

app = FastAPI()

# Allow CORS from the frontend (adjust origins as needed)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# NER extraction function with custom logic
def extract_data(text: str, labelset: List[str]) -> Dict[str, str]:
    data = {}
    doc = nlp(text)
    print(f"Entities found in '{text}': {[(ent.text, ent.label_) for ent in doc.ents]}") # Log found entities

    # --- Person Name Logic ---
    person_ents = [ent.text for ent in doc.ents if ent.label_ == "PERSON"]
    if person_ents:
        # If "First Name" is needed and not filled, take the first person entity found
        if "First Name" in labelset and "First Name" not in data:
            data["First Name"] = person_ents[0]
        
        # If "Last Name" is needed and not filled, take the first person entity found
        # Note: This simple logic might grab the full name or first name again.
        # More complex logic (e.g., splitting name) would be needed for better accuracy.
        if "Last Name" in labelset and "Last Name" not in data:
             data["Last Name"] = person_ents[0] 

        # If generic "Name" is needed and not filled
        if "Name" in labelset and "Name" not in data:
            data["Name"] = person_ents[0]

    # --- Age Logic --- 
    if "Age" in labelset and "Age" not in data:
        age_found = False
        # Check DATE entities like "X years old"
        for ent in doc.ents:
            if ent.label_ == "DATE" and ("year" in ent.text or "old" in ent.text):
                # Try extracting just the number part if possible
                age_match = re.search(r'\d+', ent.text)
                if age_match:
                    data["Age"] = age_match.group(0)
                    age_found = True
                    break
        # If not found via DATE, check CARDINAL entities (numbers)
        if not age_found:
            for ent in doc.ents:
                 # Check if it's a number, potentially within a reasonable age range
                if ent.label_ == "CARDINAL" and ent.text.isdigit():
                    age_num = int(ent.text)
                    if 0 < age_num < 120: # Basic sanity check
                        data["Age"] = ent.text
                        age_found = True
                        break

    # --- Location (GPE) Logic --- 
    gpe_ents = [ent.text for ent in doc.ents if ent.label_ == "GPE"]
    if gpe_ents:
         # Assign the first found GPE to the first requested GPE label
         # Note: Cannot reliably distinguish City/State/Country from just GPE
        if "City" in labelset and "City" not in data:
            data["City"] = gpe_ents[0]
        elif "State" in labelset and "State" not in data: # Use elif to avoid assigning same GPE to multiple
             data["State"] = gpe_ents[0]
        elif "Country" in labelset and "Country" not in data:
             data["Country"] = gpe_ents[0]

    # --- Date Logic --- 
    if "Date" in labelset and "Date" not in data:
        for ent in doc.ents:
            if ent.label_ == "DATE" and not ("year" in ent.text or "old" in ent.text): # Avoid grabbing age again
                data["Date"] = ent.text
                break 

    # --- Email Logic (Regex) --- 
    if "Email" in labelset and "Email" not in data:
        email_match = re.search(r'[\w\.-]+@[\w\.-]+', text)
        if email_match:
            data["Email"] = email_match.group(0)

    # --- Phone Logic (Regex for 10 digits) --- 
    if "Phone" in labelset and "Phone" not in data:
        # Improved regex to handle potential formatting but capture 10 digits
        # digits = re.sub(r'\D', '', text) # Remove non-digits - Old Method
        # phone_match = re.search(r'(\d{10})', digits) # Find 10 consecutive digits - Old Method
        
        # New Regex: Looks for more common phone patterns
        phone_pattern = r"(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}\b"
        phone_match = re.search(phone_pattern, text)
        
        if phone_match:
            # Extract the matched number and clean it (keep only digits)
            matched_phone = phone_match.group(0)
            cleaned_phone = re.sub(r'\D', '', matched_phone)
            # Optionally store only the last 10 digits if country code was included
            if len(cleaned_phone) > 10 and cleaned_phone.startswith('1'): # Simple check for US country code
                 data["Phone"] = cleaned_phone[-10:]
            else:
                 data["Phone"] = cleaned_phone
    
    print(f"Extracted data: {data}") # Log extracted data
    return data

# Endpoint to start a conversation session
@app.post("/api/conversational-form/start")
async def start_conversation(start_request: StartRequest):
    print("--- /start endpoint entered ---") # Simple entry log
    print(f"Received request for sessionId: {start_request.sessionId}")

    if start_request.sessionId in sessions:
        # Session exists, retrieve it instead of erroring
        print(f"Resuming existing session: {start_request.sessionId}")
        session = sessions[start_request.sessionId]
        # Optionally, update labelset/callbackUrl if they can change? For now, just reuse.
        # session.labelset = start_request.labelset
        # session.callback_url = start_request.callbackUrl
    else:
        # Create new session
        print(f"Creating new session: {start_request.sessionId}")
        session = SessionData(start_request.sessionId, start_request.labelset, start_request.callbackUrl)
        sessions[start_request.sessionId] = session
    
    print(f"Current session data for {start_request.sessionId}: {vars(sessions.get(start_request.sessionId)) if sessions.get(start_request.sessionId) else 'None'}") # Log session attributes
    print(f"Full sessions dictionary keys: {list(sessions.keys())}") # Log only keys for brevity

    next_label = session.next_label()
    if next_label:
        # Ask the next question based on current session state
        message = f"Okay, let's continue. What is your {next_label}?"
        # If resuming, might want a different intro message like:
        # message = f"Welcome back! Let's continue where we left off. What is your {next_label}?"
    else:
        # Session was already complete or had no labels initially
        message = "It looks like we have all the information. Conversation complete."
        # Consider if callback should be resent? Maybe not if it was already sent.

    return {"message": "Conversation started or resumed", "nextQuestion": message}

# Endpoint to process a user message
@app.post("/api/conversational-form/message")
async def process_message(msg: MessageRequest):
    print("--- /message endpoint entered ---") # Simple entry log
    if msg.sessionId not in sessions:
        raise HTTPException(status_code=404, detail="Session not found.")

    session = sessions[msg.sessionId]
    
    # Use our extraction function to parse the message.
    extracted = extract_data(msg.message, session.labelset)
    
    # Update session responses with any newly extracted data.
    for label, value in extracted.items():
        # Only update if not already provided.
        if label not in session.responses:
            session.responses[label] = value

    # Decide next steps based on unfilled labels.
    next_label = session.next_label()

    if next_label:
        # Ask for the next label
        response_message = f"Thanks! Could you please provide your {next_label}?"
        response_payload = {
            "botMessage": response_message,
            "filled": session.responses,
            "remaining": [label for label in session.labelset if label not in session.responses]
        }
    else:
        # All labels are filled – complete the conversation.
        response_message = "Thank you. All required information has been collected."
        response_payload = {
            "botMessage": response_message,
            "filled": session.responses,
            "remaining": []
        }
        # Trigger callback to your existing form server.
        await send_callback(session)

        # Optionally, delete the session after submission.
        del sessions[msg.sessionId]

    return response_payload

async def send_callback(session: SessionData):
    """Send the completed form data to the provided callback URL."""
    payload = {
        "formId": session.session_id,
        "responses": session.responses
    }
    async with httpx.AsyncClient() as client:
        try:
            # Log the callback or handle the response accordingly.
            print(payload)
            res = await client.post(session.callback_url, json=payload)
            print(f"Callback sent for session {session.session_id}, response status: {res.status_code}")
        except Exception as e:
            print(f"Error sending callback for session {session.session_id}: {e}")

# Run the application (for development use)
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
