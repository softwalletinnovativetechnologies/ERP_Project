const mongoose = require('mongoose');
const User = require('./models/User');
const config = require('./config/env');

const inspectUsers = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    const users = await User.find({});
    console.log(`Total users in DB: ${users.length}`);
    users.forEach(u => {
      console.log({
        id: u._id,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt
      });
    });
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

inspectUsers();
