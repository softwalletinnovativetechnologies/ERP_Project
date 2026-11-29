const mongoose = require('mongoose');
const User = require('./models/User');
const Employee = require('./models/Employee');
const config = require('./config/env');

const inspectAllDbsAndUsers = async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017');
    const admin = mongoose.connection.db.admin();
    const dbs = await admin.listDatabases();
    
    for (const dbInfo of dbs.databases) {
      const dbConn = mongoose.createConnection('mongodb://127.0.0.1:27017/' + dbInfo.name);
      await dbConn.asPromise();
      const collections = await dbConn.db.listCollections().toArray();
      if (collections.some(c => c.name === 'users')) {
        const users = await dbConn.db.collection('users').find({}).toArray();
        console.log(`=== DB: ${dbInfo.name} | Users Count: ${users.length} ===`);
        users.forEach(u => {
          console.log(`  - ID: ${u._id}, Email: ${u.email}, Role: ${u.role}, Active: ${u.isActive}`);
        });
      }
      await dbConn.close();
    }
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

inspectAllDbsAndUsers();
