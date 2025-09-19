const { generatePrompts } = require('./promptGenerator');

// Example list of form labels
const labels = [
    "First Name",
    "Last Name",
    "Email Address",
    "City of Residence",
    "LinkedIn Profile (optional)"
];

// Generate conversational prompts
const prompts = generatePrompts(labels);

// Print the generated prompts
for (const [label, prompt] of Object.entries(prompts)) {
    console.log(`Label: ${label} -> Prompt: ${prompt}`);
} 