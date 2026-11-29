const mongoose = require('mongoose');
const User = require('./models/User');
const Department = require('./models/Department');
const Employee = require('./models/Employee');
const config = require('./config/env');

const setupAllRoles = async () => {
  try {
    console.log('Connecting to MongoDB:', config.MONGO_URI);
    await mongoose.connect(config.MONGO_URI);
    console.log('Connected successfully.');

    // Ensure a default department exists for linking employees if needed
    let dept = await Department.findOne({});
    if (!dept) {
      dept = new Department({ name: 'General', code: 'GEN' });
      await dept.save();
    }

    const targetAccounts = [
      { email: 'admin@erp.com', role: 'SUPER_ADMIN', fallbackName: 'Super Admin' },
      { email: 'superadmin@erp.com', role: 'SUPER_ADMIN', fallbackName: 'Super Admin Secondary' },
      { email: 'hr@erp.com', role: 'HR_MANAGER', fallbackName: 'HR Manager' },
      { email: 'finance@erp.com', role: 'FINANCE_MANAGER', fallbackName: 'Finance Manager' },
      { email: 'sales@erp.com', role: 'SALES_MANAGER', fallbackName: 'Sales Manager' },
      { email: 'inventory@erp.com', role: 'INVENTORY_MANAGER', fallbackName: 'Inventory Manager' },
      { email: 'employee@erp.com', role: 'EMPLOYEE', fallbackName: 'Employee User' }
    ];

    const password = 'ERP@Demo123';

    for (const target of targetAccounts) {
      let user = await User.findOne({ email: target.email });
      if (user) {
        console.log(`\n[UPDATE] Existing user found: ${target.email} (Role: ${user.role}). Updating password and ensuring role/active status...`);
        user.role = target.role;
        user.password = password; // Triggers pre-save bcrypt hash middleware
        user.isActive = true;
        await user.save();
        console.log(`[UPDATED] ${target.email} successfully updated.`);
      } else {
        console.log(`\n[CREATE] User not found for ${target.email}. Creating new account with role ${target.role}...`);
        user = new User({
          email: target.email,
          password: password,
          role: target.role,
          isActive: true
        });
        await user.save();
        console.log(`[CREATED] ${target.email} successfully created.`);
      }

      // Check if corresponding Employee record exists
      let employee = await Employee.findOne({ user: user._id });
      if (!employee) {
        employee = await Employee.findOne({ email: target.email });
        if (employee) {
          console.log(`  -> Linking existing employee record (${employee.fullName}) to user ID ${user._id}`);
          employee.user = user._id;
          if (!employee.department) employee.department = dept._id;
          await employee.save();
        } else if (target.role !== 'SUPER_ADMIN') {
          console.log(`  -> Creating employee record for ${target.email}`);
          const count = await Employee.countDocuments();
          const newEmp = new Employee({
            fullName: target.fallbackName,
            email: target.email,
            employeeId: `EMP-${1000 + count}`,
            department: dept._id,
            designation: target.role.replace('_', ' '),
            phone: '9999999999',
            user: user._id,
            employmentStatus: 'Active'
          });
          await newEmp.save();
          user.employee = newEmp._id;
          await user.save();
        }
      }

      // Verify login comparison
      const verifiedUser = await User.findOne({ email: target.email });
      const isMatch = await verifiedUser.comparePassword(password);
      console.log(`  -> Verification: Email = ${target.email}, Role = ${verifiedUser.role}, Password Match = ${isMatch}, Active = ${verifiedUser.isActive}`);
    }

    console.log('\nAll ERP role accounts configured and verified successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error setting up accounts:', error);
    process.exit(1);
  }
};

setupAllRoles();
