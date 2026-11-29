const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const testLogins = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);

    const superAdmin = await User.findOne({ email: 'superadmin@erp.com' });
    const superMatch = superAdmin ? await superAdmin.comparePassword('ERP@Demo123') : false;
    console.log(`superadmin@erp.com login test: ${superMatch ? 'SUCCESS' : 'FAIL'}`);

    const admin = await User.findOne({ email: 'admin@erp.com' });
    const adminMatch = admin ? await admin.comparePassword('Admin123!') : false;
    console.log(`admin@erp.com login test: ${adminMatch ? 'SUCCESS' : 'FAIL'}`);

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

testLogins();
