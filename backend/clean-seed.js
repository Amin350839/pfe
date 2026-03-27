require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Activity = require('./models/Activity');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/salespulse';

async function cleanAndSeed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing users
        await User.deleteMany({});
        console.log('🗑️  Cleared existing users');

        // Create demo users
        const demoUsers = [
            {
                username: 'admin',
                email: 'admin@salespulse.com',
                passwordHash: 'admin123',
                role: 'admin',
                isActive: true,
            },
            {
                username: 'manager',
                email: 'manager@salespulse.com',
                passwordHash: 'manager123',
                role: 'manager',
                isActive: true,
            },
            {
                username: 'viewer',
                email: 'viewer@salespulse.com',
                passwordHash: 'viewer123',
                role: 'viewer',
                isActive: true,
            },
        ];

        // Use create() instead of insertMany() to trigger password hashing pre-save hook
        const users = await Promise.all(
            demoUsers.map(userData => User.create(userData))
        );

        console.log('\n🎉 Demo users created successfully!');
        console.log('────────────────────────────────────');
        users.forEach(user => {
            const creds = demoUsers.find(u => u.username === user.username);
            console.log(`\n   Username: ${user.username}`);
            console.log(`   Password: ${creds.passwordHash}`);
            console.log(`   Email:    ${user.email}`);
            console.log(`   Role:     ${user.role}`);
        });

        console.log('\n────────────────────────────────────');
        console.log('✅ Ready to login with these accounts!');

        await mongoose.disconnect();
        console.log('✅ Done');
    } catch (err) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

cleanAndSeed();
