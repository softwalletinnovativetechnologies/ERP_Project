const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/env');

async function testGemini() {
  if (!config.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set');
    return;
  }
  
  try {
    const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('Hello, are you working?');
    const response = await result.response;
    console.log('Gemini Response:', response.text());
  } catch (error) {
    console.error('Gemini Test Error:', error.message);
  }
}

testGemini();
