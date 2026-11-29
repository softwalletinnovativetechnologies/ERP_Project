const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const checkAdmin = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    const adminUser = await User.findOne({ email: 'admin@erp.com' });
    if (!adminUser) {
      console.log('admin@erp.com NOT found in database.');
    } else {
      console.log('Found admin@erp.com:', {
        id: adminUser._id,
        email: adminUser.email,
        role: adminUser.role,
        isActive: adminUser.isActive,
        passwordHash: adminUser.password ? adminUser.password.substring(0, 15) + '...' : 'NONE'
      });
      const match1 = await adminUser.comparePassword('Admin123!');
      const match2 = await adminUser.comparePassword('ERP@Demo123');
      console.log('Match with "Admin123!":', match1);
      console.log('Match with "ERP@Demo123":', match2);
    }

    const superAdmin = await User.findOne({ email: 'superadmin@erp.com' });
    if (superAdmin) {
      console.log('Found superadmin@erp.com:', {
        role: superAdmin.role,
        isActive: superAdmin.isActive
      });
      const matchSuper = await superAdmin.comparePassword('ERP@Demo123');
      console.log('Superadmin match with "ERP@Demo123":', matchSuper);
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

checkAdmin();
