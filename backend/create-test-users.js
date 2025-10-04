const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config({ path: './config.env' });

async function createTestUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/rentease');
    console.log('Connected to MongoDB');

    // Test users data
    const testUsers = [
      {
        firstName: 'John',
        lastName: 'Landlord',
        email: 'landlord@test.com',
        password: 'password123',
        phone: '+1234567890',
        role: 'landlord',
        isVerified: true
      },
      {
        firstName: 'Jane',
        lastName: 'Tenant',
        email: 'tenant@test.com',
        password: 'password123',
        phone: '+1234567891',
        role: 'tenant',
        isVerified: true
      },
      {
        firstName: 'Mike',
        lastName: 'Smith',
        email: 'mike@test.com',
        password: 'password123',
        phone: '+1234567892',
        role: 'landlord',
        isVerified: true
      },
      {
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah@test.com',
        password: 'password123',
        phone: '+1234567893',
        role: 'tenant',
        isVerified: true
      }
    ];

    console.log('Creating test users...\n');

    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        console.log(`✅ User already exists: ${userData.email} (${userData.role})`);
        continue;
      }

      // Create user
      const user = await User.create(userData);
      console.log(`✅ Created user: ${user.email} (${user.role})`);
    }

    console.log('\n📋 Test Users Created:');
    console.log('Admin: admin@rentease.com / admin123');
    console.log('Landlord: landlord@test.com / password123');
    console.log('Tenant: tenant@test.com / password123');
    console.log('Landlord: mike@test.com / password123');
    console.log('Tenant: sarah@test.com / password123');
    console.log('\nAll users are verified and ready to login!');

  } catch (error) {
    console.error('Error creating test users:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

createTestUsers();

