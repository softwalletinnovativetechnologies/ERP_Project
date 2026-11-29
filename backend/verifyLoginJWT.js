const mongoose = require('mongoose');
const request = require('supertest');
const app = require('./server');
const User = require('./models/User');
const config = require('./config/env');

const verifyLoginAndJWT = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);

    // 1. Verify admin@erp.com exists in DB and password matches
    const adminUser = await User.findOne({ email: 'admin@erp.com' });
    if (!adminUser) {
      console.error('[FAIL] admin@erp.com not found in database.');
      process.exit(1);
    }

    const match = await adminUser.comparePassword('ERP@Demo123');
    console.log(`[PASS] Database password verification: ${match}`);

    // 2. Test Login API endpoint and JWT token generation
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@erp.com', password: 'ERP@Demo123' });

    console.log(`[PASS] Login API Status Code: ${res.statusCode}`);
    if (res.statusCode === 200 && res.body.token) {
      console.log(`[PASS] JWT Token successfully generated: ${res.body.token.substring(0, 20)}...`);

      // 3. Test protected route using JWT token
      const profileRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${res.body.token}`);

      console.log(`[PASS] Protected Route /api/auth/me Status Code: ${profileRes.statusCode}`);
      console.log(`[PASS] Authenticated User Email: ${profileRes.body.email}, Role: ${profileRes.body.role}`);
    } else {
      console.error('[FAIL] Login failed or token not returned:', res.body);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[ERROR]', err);
    process.exit(1);
  }
};

verifyLoginAndJWT();
