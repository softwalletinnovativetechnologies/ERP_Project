const request = require('supertest');
const { app } = require('./server');
const mongoose = require('mongoose');
const config = require('./config/env');

const testAllLoginsAndApis = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    
    const accounts = [
      { email: 'superadmin@erp.com', role: 'SUPER_ADMIN' },
      { email: 'admin@erp.com', role: 'SUPER_ADMIN' },
      { email: 'hr@erp.com', role: 'HR_MANAGER' },
      { email: 'finance@erp.com', role: 'FINANCE_MANAGER' },
      { email: 'sales@erp.com', role: 'SALES_MANAGER' },
      { email: 'inventory@erp.com', role: 'INVENTORY_MANAGER' },
      { email: 'employee@erp.com', role: 'EMPLOYEE' }
    ];

    for (const acc of accounts) {
      console.log(`\nTesting login for: ${acc.email} (${acc.role})...`);
      const password = 'ERP@Demo123';
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: acc.email, password });

      if (res.statusCode === 200 && res.body.token) {
        console.log(`[PASS] Login successful for ${acc.email}. Role returned: ${res.body.role}`);
        
        // Test protected route /api/auth/me
        const meRes = await request(app)
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${res.body.token}`);
        
        if (meRes.statusCode === 200) {
          console.log(`[PASS] Protected API /api/auth/me working. Email: ${meRes.body.email}`);
        } else {
          console.log(`[FAIL] Protected API /api/auth/me failed with status ${meRes.statusCode}:`, meRes.body);
        }
      } else {
        console.log(`[FAIL] Login failed for ${acc.email} with status ${res.statusCode}:`, res.body);
      }
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error during testing:', error);
    process.exit(1);
  }
};

testAllLoginsAndApis();
