const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const updateOrCreateAdmin = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    let adminUser = await User.findOne({ email: 'admin@erp.com' });

    if (!adminUser) {
      console.log('admin@erp.com does not exist. Creating admin@erp.com account...');
      adminUser = new User({
        email: 'admin@erp.com',
        password: 'ERP@Demo123',
        role: 'SUPER_ADMIN',
        isActive: true
      });
      await adminUser.save();
      console.log('[SUCCESS] admin@erp.com created successfully with hashed password and SUPER_ADMIN role.');
    } else {
      console.log('Found existing admin@erp.com user. Updating password and preserving existing properties...');
      adminUser.password = 'ERP@Demo123'; // triggers bcrypt pre-save hook
      await adminUser.save();
      console.log('[SUCCESS] admin@erp.com password updated successfully.');
    }

    // Verify login & comparePassword
    const verified = await User.findOne({ email: 'admin@erp.com' });
    const match = await verified.comparePassword('ERP@Demo123');
    console.log(`Verification -> Email: admin@erp.com, Role: ${verified.role}, Password Match: ${match}, Active: ${verified.isActive}`);

    await mongoose.disconnect();
  } catch (err) {
    console.error('[ERROR]', err);
    process.exit(1);
  }
};

updateOrCreateAdmin();
