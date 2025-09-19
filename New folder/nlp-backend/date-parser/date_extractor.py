import spacy
import dateparser
import re
from datetime import datetime,timedelta

nlp = spacy.load("en_core_web_sm")

# Additional fallback regex patterns
date_regex_patterns = [
    r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b",     # e.g. 3/6/2003, 12-04-1999
    r"\b\d{1,2}\s\d{1,2}\s\d{2,4}\b"          # e.g. 3 6 2003
]

def extract_raw_date_phrases(text):
    """Extracts date-like entities from text using spaCy + fallback regex."""
    doc = nlp(text)
    spaCy_dates = [ent.text for ent in doc.ents if ent.label_ in ["DATE", "TIME"]]

    # Regex fallback for strict date formats
    regex_dates = []
    for pattern in date_regex_patterns:
        regex_dates += re.findall(pattern, text)

    all_dates = list(set(spaCy_dates + regex_dates))
    return all_dates

from datetime import datetime, timedelta
import re
import dateparser

def preprocess_phrase(phrase):
    # Lowercase for easier matching
    phrase = phrase.lower()

    # Replace "coming" or "upcoming" or "the upcoming" with "next"
    phrase = re.sub(r"\b(the\s*)?(upcoming|coming)\b", "next", phrase)

    # Optional: Replace "this <weekday>" with "next <weekday>"
    phrase = re.sub(r"\bthis\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b", r"next \1", phrase)

    return phrase

def parse_and_normalize_date(date_phrase, user_format=None):
    from datetime import datetime
    settings = {
        'PREFER_DAY_OF_MONTH': 'first',
        'RETURN_AS_TIMEZONE_AWARE': False,
        'RELATIVE_BASE': datetime.now(),
        'PARSERS': ['relative-time', 'absolute-time', 'custom-formats'],
    }

    if user_format == "dd/mm/yyyy":
        settings['DATE_ORDER'] = 'DMY'
    elif user_format == "mm/dd/yyyy":
        settings['DATE_ORDER'] = 'MDY'

    # Preprocess weird phrasing like "coming Tuesday"
    cleaned_phrase = preprocess_phrase(date_phrase)

    parsed = dateparser.parse(cleaned_phrase, settings=settings)

    if parsed:
        return parsed.strftime("%d/%m/%Y")
    return None




def extract_and_normalize_dates(text):
    """Full pipeline: Extract phrases, parse them, normalize the format."""
    date_phrases = extract_raw_date_phrases(text)
    results = []

    for phrase in date_phrases:
        # Check if format is ambiguous
        if re.match(r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b", phrase) or re.match(r"\b\d{1,2}\s\d{1,2}\s\d{2,4}\b", phrase):
            print(f"⚠️ Ambiguous date detected: \"{phrase}\"")
            user_format = input("👉 Please specify the format you used (dd/mm/yyyy or mm/dd/yyyy): ").strip().lower()
        else:
            user_format = None

        normalized = parse_and_normalize_date(phrase, user_format)
        if normalized:
            results.append((phrase, normalized))

    return results