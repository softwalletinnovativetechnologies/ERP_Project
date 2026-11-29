const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const fixAdmin = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    let adminUser = await User.findOne({ email: 'admin@erp.com' });
    const password = process.env.SUPER_ADMIN_PASSWORD || 'Admin123!';

    if (!adminUser) {
      console.log('admin@erp.com not found. Creating user with SUPER_ADMIN role...');
      adminUser = new User({
        email: 'admin@erp.com',
        password: password,
        role: 'SUPER_ADMIN',
        isActive: true
      });
    } else {
      console.log('Found existing admin@erp.com. Updating role and password...');
      adminUser.role = 'SUPER_ADMIN';
      adminUser.password = password; // Triggers pre-save hash middleware
      adminUser.isActive = true;
    }

    await adminUser.save();
    console.log('[SUCCESS] admin@erp.com saved successfully with password:', password);

    // Verify login
    const verified = await User.findOne({ email: 'admin@erp.com' });
    const match = await verified.comparePassword(password);
    console.log(`Verification -> Email: admin@erp.com, Role: ${verified.role}, Password Match: ${match}, Active: ${verified.isActive}`);

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

fixAdmin();
