const request = require('supertest');
const app = require('../server'); // Assuming server.js exports the express app

async function testDemoFallback() {
  try {
    const res = await request(app)
      .post('/api/ai/chat')
      .send({ message: 'Hello, are you working?' });
    
    console.log('Response Status:', res.statusCode);
    console.log('Response Body:', res.body);
  } catch (error) {
    console.error('Test Error:', error.message);
  }
}

testDemoFallback();
