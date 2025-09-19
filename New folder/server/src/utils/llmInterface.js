function generatePrompt(label) {
    // Example prompt format
    const promptTemplate = `
        You are a conversational assistant. You are given a form field label. 
        Turn it into a natural question for a user. If the label is a grouped field 
        (e.g., 'First Name', 'Last Name'), try to combine into a single smart question.
        
        Label: '${label}'
        → `;

    // Simulate LLM response (replace with actual LLM call)
    const simulatedResponse = {
        "First Name": "May I know your first name?",
        "Last Name": "And your last name?",
        "Email Address": "What's your email address?",
        "City of Residence": "Which city do you currently live in?",
        "LinkedIn Profile (optional)": "Do you have a LinkedIn profile you'd like to share?"
    };

    // Return simulated response or default prompt
    return simulatedResponse[label] || `Could you please tell me your ${label.toLowerCase()}?`;
}

module.exports = { generatePrompt }; 