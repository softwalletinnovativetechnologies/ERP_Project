const { GoogleGenerativeAI } = require('@google/generative-ai');

const config = require('./config/env');
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

async function testGemini() {
  try {
    // Try gemini-1.5-flash
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-001' });
    const result = await model.generateContent('What is an ERP system?');
    console.log('SUCCESS:', result.response.text());
  } catch (error) {
    console.error('FAILED:', error.message);
  }
}

testGemini();
