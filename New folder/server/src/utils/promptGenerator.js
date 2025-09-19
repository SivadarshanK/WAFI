const fs = require('fs');
const path = require('path');
const { generatePrompt } = require('./llmInterface');

const CACHE_FILE = path.join(__dirname, 'cache.json');

// Load cache from file
let cache = {};
if (fs.existsSync(CACHE_FILE)) {
    const data = fs.readFileSync(CACHE_FILE);
    cache = JSON.parse(data);
}

function getPrompt(label) {
    // Check cache
    if (cache[label]) {
        return cache[label];
    }

    // Generate prompt using LLM
    const prompt = generatePrompt(label);

    // Update cache
    cache[label] = prompt;
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));

    return prompt;
}

function generatePrompts(labels) {
    return labels.reduce((acc, label) => {
        acc[label] = getPrompt(label);
        return acc;
    }, {});
}

module.exports = { generatePrompts }; 