const { GoogleGenerativeAI } = require('@google/generative-ai');
const { authenticateUser } = require('../middleware/authMiddleware');

const config = require('../config/env');
let genAI;
if (config.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
}

const chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    if (config.AI_PROVIDER === 'gemini' && config.GEMINI_API_KEY && genAI) {
      try {
        console.log(`[AI Diagnostic] Provider: ${config.AI_PROVIDER}, Model: ${config.GEMINI_MODEL}`);
        const model = genAI.getGenerativeModel({ model: config.GEMINI_MODEL });
        const result = await model.generateContent(message);
        const response = await result.response;
        const text = response.text();

        console.log(`[AI Diagnostic] Request successful.`);
        return res.status(200).json({
          message: 'AI Assistant response',
          response: text
        });
      } catch (geminiError) {
        console.error('[AI Diagnostic] Gemini API Error:', geminiError.message);
        // Fallback to Demo Mode if Gemini fails
        return res.status(200).json({
          message: 'AI Assistant response (Demo Mode - Fallback)',
          response: 'Gemini is currently unavailable. This is a demo response.'
        });
      }
    } else {
      console.log(`[AI Diagnostic] Provider not configured or invalid.`);
      // Demo Mode Fallback
      return res.status(200).json({
        message: 'AI Assistant response (Demo Mode)',
        response: 'This is a demo response. Please configure a valid AI provider.'
      });
    }
  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
};

module.exports = {
  chat
};
