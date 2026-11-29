const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const testAllLogins = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    console.log('Connected to DB for testing...');

    const accounts = [
      { email: 'superadmin@erp.com', password: 'ERP@Demo123' },
      { email: 'hr@erp.com', password: 'ERP@Demo123' },
      { email: 'finance@erp.com', password: 'ERP@Demo123' },
      { email: 'sales@erp.com', password: 'ERP@Demo123' },
      { email: 'inventory@erp.com', password: 'ERP@Demo123' },
      { email: 'employee@erp.com', password: 'ERP@Demo123' }
    ];

    for (const acc of accounts) {
      const user = await User.findOne({ email: acc.email });
      if (!user) {
        console.log(`${acc.email}: NOT FOUND`);
        continue;
      }
      const isMatch = await user.comparePassword(acc.password);
      console.log(`${acc.email}: ${isMatch ? 'SUCCESS' : 'FAIL'}`);
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

testAllLogins();
