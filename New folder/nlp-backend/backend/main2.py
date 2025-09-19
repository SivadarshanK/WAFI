import httpx
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import re # Ensure re is imported

# Import GLiNER and potentially transformers if needed directly
from gliner import GLiNER

# --- Model Configuration ---
# Load the GLiNER model. Choose a suitable pre-trained model.
# Example: 'urchade/gliner_small-v2.1' or 'urchade/gliner_base-v2.1'
# Ensure you have the necessary dependencies (torch, transformers)
# This loads the model once when the application starts.
try:
    gliner_model = GLiNER.from_pretrained("urchade/gliner_small-v2.1")
except Exception as e:
    print(f"Error loading GLiNER model: {e}")
    print("Please ensure 'gliner', 'torch', and 'transformers' are installed.")
    # Exit or handle appropriately if model loading fails
    exit(1)

# In-memory session storage (replace with Redis/DB for production)
sessions: Dict[str, 'SessionData'] = {}

# --- Pydantic Models ---
class StartRequest(BaseModel):
    sessionId: str
    labelset: List[str]
    callbackUrl: str

class MessageRequest(BaseModel):
    sessionId: str
    message: str

# --- Session Data Class ---
class SessionData:
    def __init__(self, session_id: str, labelset: List[str], callback_url: str):
        self.session_id = session_id
        self.original_labelset: List[str] = labelset
        self.lowercase_labelset: List[str] = [label.lower() for label in labelset]
        self.responses: Dict[str, str] = {}
        self.callback_url = callback_url
        self.state: str = 'collecting' # Add state: collecting, confirming, correcting, completed
        self.field_to_correct: Optional[str] = None # Track which field user wants to correct

    def get_next_label_original_case(self) -> Optional[str]:
        """Return the next unfilled label with original casing or None."""
        for i, lower_label in enumerate(self.lowercase_labelset):
            if lower_label not in self.responses:
                return self.original_labelset[i] # Return original case label
        return None

    def next_label(self) -> Optional[str]:
        """Return the next unfilled LOWERCASE label or None if complete."""
        for label in self.lowercase_labelset: # Check against lowercase set
            if label not in self.responses: # Check lowercase keys in responses
                return label
        return None

# --- FastAPI Application ---
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- GLiNER Extraction Function ---
def extract_gliner_data(text: str, labels_to_find: List[str]) -> Dict[str, str]:
    """Extracts entities using GLiNER based on the provided labels."""
    if not labels_to_find:
        return {}
        
    print(f"GLiNER predicting for labels: {labels_to_find} in text: '{text}'")
    # Predict entities using the loaded model and dynamic labels
    # Adjust threshold as needed (0.5 is a common default)
    entities = gliner_model.predict_entities(text, labels_to_find, threshold=0.5)
    
    extracted_data: Dict[str, str] = {}
    print(f"GLiNER raw predictions: {entities}")

    # Process predictions
    for entity in entities:
        label = entity["label"] # label is lowercase
        entity_text = text[entity["start"]:entity["end"]]
        
        # If prediction is for email, validate with regex
        if label == "email":
            email_match = re.fullmatch(r'[\w\.-]+@[\w\.-]+\.[a-zA-Z]{2,}', entity_text)
            if email_match:
                if label not in extracted_data: # Store only if valid and not already filled
                    extracted_data[label] = entity_text
            else:
                 print(f"GLiNER proposed '{entity_text}' for email, but regex validation failed.")
        # For other labels, store if not already filled
        elif label in labels_to_find and label not in extracted_data:
             extracted_data[label] = entity_text
             
    print(f"GLiNER extracted data after validation: {extracted_data}") # Updated log message
    return extracted_data

# --- API Endpoints ---
@app.post("/api/conversational-form/start")
async def start_conversation(start_request: StartRequest):
    """Starts or resumes a chat session."""
    print("--- /start endpoint entered ---")
    print(f"Received request for sessionId: {start_request.sessionId}")

    session = sessions.get(start_request.sessionId)
    if session:
        print(f"Resuming existing session: {start_request.sessionId}")
        # Optionally update labelset/callback if needed
        # session.original_labelset = start_request.labelset
        # session.lowercase_labelset = [label.lower() for label in start_request.labelset]
        # session.callback_url = start_request.callbackUrl
    else:
        print(f"Creating new session: {start_request.sessionId}")
        # Pass the original labelset to SessionData constructor
        session = SessionData(start_request.sessionId, start_request.labelset, start_request.callbackUrl)
        sessions[start_request.sessionId] = session

    # Log session details (lowercase_labelset)
    print(f"Current session data for {start_request.sessionId}: {{'session_id': session.session_id, 'lowercase_labelset': session.lowercase_labelset, 'responses': session.responses}}")
    print(f"Full sessions dictionary keys: {list(sessions.keys())}")

    next_label_original = session.get_next_label_original_case() # Use new helper
    if next_label_original:
        message = f"Okay, let's continue. What is your {next_label_original.replace('_', ' ')}?" 
    else:
        message = "It looks like we have all the information. Conversation complete."

    return {"message": "Conversation started or resumed", "nextQuestion": message}

@app.post("/api/conversational-form/message")
async def process_message(msg: MessageRequest):
    print(f"--- /message: Session {msg.sessionId}, State: {session.state if session else 'N/A'} ---")
    session = sessions.get(msg.sessionId)
    if not session:
        print(f"Error: Session not found for ID: {msg.sessionId}")
        raise HTTPException(status_code=404, detail="Session not found.")

    user_message = msg.message.strip()
    bot_response_message = ""
    response_payload = {}

    # --- STATE: COLLECTING ---    
    if session.state == 'collecting':
        current_next_label_lower = session.next_label() # lowercase label we are waiting for
        
        # If correcting a specific field, only look for that label
        labels_to_extract = [session.field_to_correct] if session.field_to_correct else session.lowercase_labelset
        extracted = extract_gliner_data(user_message, labels_to_extract)

        # Handle blunt reply for the current question
        if current_next_label_lower and current_next_label_lower not in extracted and user_message:
             # If correcting, only accept blunt reply for the specific field being corrected
            if session.field_to_correct is None or session.field_to_correct == current_next_label_lower:
                print(f"Assuming blunt reply '{user_message}' is for label '{current_next_label_lower}'")
                extracted[current_next_label_lower] = user_message

        # Update responses
        updated = False
        for label, value in extracted.items():
            if label not in session.responses:
                print(f"Session {msg.sessionId}: Storing '{value}' for label '{label}'")
                session.responses[label] = value
                updated = True
            # Allow overwriting if we are correcting this specific field
            elif label == session.field_to_correct:
                 print(f"Session {msg.sessionId}: Correcting '{value}' for label '{label}'")
                 session.responses[label] = value
                 updated = True
            else:
                 print(f"Session {msg.sessionId}: Label '{label}' already filled.")
        
        session.field_to_correct = None # Reset correction field after attempting update
        next_label_lower = session.next_label()

        if next_label_lower:
            next_label_original = session.get_next_label_original_case()
            bot_response_message = f"Thanks! Could you please provide your {next_label_original.replace('_', ' ')}?"
        else:
            # --- All collected, move to CONFIRMING --- 
            session.state = 'confirming'
            summary = "\n".join([f"- {session.original_labelset[i]}: {v}" 
                                for i, k in enumerate(session.lowercase_labelset) 
                                if (v := session.responses.get(k)) is not None]) # Use original labels for summary
            bot_response_message = f"Great! Here is the information I have collected:\n{summary}\n\nIs this correct? (yes/no)"

    # --- STATE: CONFIRMING --- 
    elif session.state == 'confirming':
        confirmation = user_message.lower()
        if confirmation in ['yes', 'y', 'correct', 'ok', 'yeah', 'yep']:
            bot_response_message = "Thank you. Submitting your information."
            print(f"Session {msg.sessionId}: Confirmation received. Triggering callback.")
            await send_callback(session)
            session.state = 'completed' 
            if msg.sessionId in sessions: del sessions[msg.sessionId]
        elif confirmation in ['no', 'n', 'nope', 'wrong', 'incorrect', 'change']:
            session.state = 'correcting'
            bot_response_message = "Okay, which field needs correction? Please tell me the field name."
        else:
             bot_response_message = "Sorry, I didn't understand. Please reply with 'yes' if the summary is correct, or 'no' to make changes."

    # --- STATE: CORRECTING --- 
    elif session.state == 'correcting':
        # Try to find a mentioned field label (case-insensitive)
        field_to_fix = None
        for original_label in session.original_labelset:
            if original_label.lower() in user_message.lower():
                field_to_fix = original_label.lower()
                break
        
        if field_to_fix:
            print(f"Session {msg.sessionId}: User wants to correct field '{field_to_fix}'")
            if field_to_fix in session.responses:
                del session.responses[field_to_fix] # Clear the incorrect value
            session.field_to_correct = field_to_fix # Set field to correct next
            session.state = 'collecting' # Go back to collecting for this field
            original_case_to_fix = next((ol for ol in session.original_labelset if ol.lower() == field_to_fix), field_to_fix)
            bot_response_message = f"Okay, let's correct {original_case_to_fix}. What should the value be?"
        else:
            bot_response_message = "Sorry, I couldn't identify the field name. Which field needs correction? (e.g., 'Email', 'City')"

    # --- STATE: COMPLETED --- 
    elif session.state == 'completed':
         bot_response_message = "This conversation is complete. Thank you!"

    # Prepare final response payload
    response_payload = {
        "botMessage": bot_response_message,
        "filled": session.responses, # Still lowercase keys here
        "remaining": [label for label in session.lowercase_labelset if label not in session.responses],
        "sessionState": session.state # Include state for potential frontend use
    }
    
    # Delete session if completed (redundant check, but safe)
    if session.state == 'completed' and msg.sessionId in sessions:
         del sessions[msg.sessionId]
         print(f"Session {msg.sessionId}: Deleted from memory after completion response.")

    return response_payload

async def send_callback(session: SessionData):
    """Sends the completed form data to the callback URL with ORIGINAL label casing."""
    # Create responses with original label casing
    original_case_responses = {}
    for original_label in session.original_labelset:
        lower_label = original_label.lower()
        if lower_label in session.responses:
            original_case_responses[original_label] = session.responses[lower_label]
        # else: Handle case where a label wasn't filled? Maybe skip.

    payload = {
        "formId": session.session_id,
        "responses": original_case_responses # Send the dictionary with original case keys
    }
    print(f"Session {session.session_id}: Sending callback to {session.callback_url} with payload: {payload}")
    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(session.callback_url, json=payload, timeout=10.0)
            res.raise_for_status() # Raise exception for bad status codes (4xx or 5xx)
            print(f"Callback sent successfully for session {session.session_id}, response status: {res.status_code}")
        except httpx.RequestError as exc:
            print(f"Error sending callback request for session {session.session_id}: {exc}")
        except httpx.HTTPStatusError as exc:
             print(f"Callback request failed for session {session.session_id}: Status {exc.response.status_code} - {exc.response.text}")
        except Exception as e:
            print(f"An unexpected error occurred during callback for session {session.session_id}: {e}")

# --- Main Execution ---
if __name__ == "__main__":
    print("Starting GLiNER FastAPI backend...")
    # Consider adding log_level="info" or "debug" for more FastAPI/Uvicorn logs
    uvicorn.run("main2:app", host="0.0.0.0", port=8000, reload=True, log_level="info")
