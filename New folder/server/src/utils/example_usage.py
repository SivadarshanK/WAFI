from prompt_generator import generate_prompts

# Example list of form labels
labels = [
    "First Name",
    "Last Name",
    "Email Address",
    "City of Residence",
    "LinkedIn Profile (optional)"
]

# Generate conversational prompts
prompts = generate_prompts(labels)

# Print the generated prompts
for label, prompt in prompts.items():
    print(f"Label: {label} -> Prompt: {prompt}") 