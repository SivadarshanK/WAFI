import json
import os
from llm_interface import generate_prompt

CACHE_FILE = 'cache.json'

# Load cache from file
if os.path.exists(CACHE_FILE):
    with open(CACHE_FILE, 'r') as f:
        cache = json.load(f)
else:
    cache = {}


def get_prompt(label):
    """Get or generate a conversational prompt for a given label."""
    if label in cache:
        return cache[label]

    # Generate prompt using LLM
    prompt = generate_prompt(label)
    
    # Update cache
    cache[label] = prompt
    with open(CACHE_FILE, 'w') as f:
        json.dump(cache, f)

    return prompt


def generate_prompts(labels):
    """Generate prompts for a list of labels."""
    return {label: get_prompt(label) for label in labels} 