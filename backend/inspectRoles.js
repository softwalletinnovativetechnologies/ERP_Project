const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const inspectAndFixRoles = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    const users = await User.find({});
    console.log(`Total users in database: ${users.length}`);
    
    users.forEach(u => {
      console.log(`- Email: ${u.email}, Role: ${u.role}, Active: ${u.isActive}, ID: ${u._id}`);
    });

    const rolesNeeded = [
      'SUPER_ADMIN',
      'HR_MANAGER',
      'FINANCE_MANAGER',
      'SALES_MANAGER',
      'INVENTORY_MANAGER',
      'EMPLOYEE'
    ];

    console.log('\nChecking coverage for the 6 roles:');
    for (const r of rolesNeeded) {
      const match = users.find(u => u.role === r);
      if (match) {
        console.log(`[FOUND] Role ${r} exists with email: ${match.email}`);
      } else {
        console.log(`[MISSING] No account found for role: ${r}`);
      }
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

inspectAndFixRoles();
