const { GoogleGenerativeAI } = require('@google/generative-ai');
const { authenticateUser } = require('../middleware/authMiddleware');

const config = require('../config/env');
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

const chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    if (config.AI_PROVIDER === 'gemini' && config.GEMINI_API_KEY) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(message);
        const response = await result.response;
        const text = response.text();

        return res.status(200).json({
          message: 'AI Assistant response',
          response: text
        });
      } catch (geminiError) {
        console.error('Gemini API Error:', geminiError);
        // Fallback to Demo Mode if Gemini fails
        return res.status(200).json({
          message: 'AI Assistant response (Demo Mode - Fallback)',
          response: 'Gemini is currently unavailable. This is a demo response.'
        });
      }
    } else {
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
