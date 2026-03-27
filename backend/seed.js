const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/salespulse';

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Demo users to create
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

        // Check and create missing users
        const createdUsers = [];
        const existingUsers = [];

        for (const demoUser of demoUsers) {
            const existing = await User.findOne({ username: demoUser.username });
            if (existing) {
                existingUsers.push(demoUser.username);
            } else {
                const user = await User.create(demoUser);
                createdUsers.push(user);
            }
        }

        if (createdUsers.length > 0) {
            console.log('\n🎉 Demo users created successfully!');
            console.log('────────────────────────────────────');
            createdUsers.forEach(user => {
                const creds = demoUsers.find(u => u.username === user.username);
                console.log(`\n   Username: ${user.username}`);
                console.log(`   Password: ${creds.passwordHash}`);
                console.log(`   Email:    ${user.email}`);
                console.log(`   Role:     ${user.role}`);
            });
        }

        if (existingUsers.length > 0) {
            console.log('\n⚠️  Already existing users: ' + existingUsers.join(', '));
        }

        console.log('\n────────────────────────────────────');
        console.log('✅ Total users in database:');
        const allUsers = await User.find({}, 'username email role');
        allUsers.forEach(user => {
            console.log(`   - ${user.username} (${user.email}) [${user.role}]`);
        });

        await mongoose.disconnect();
        console.log('\n✅ Done');
    } catch (err) {
        console.error('❌ Seed error:', err.message);
        process.exit(1);
    }
}

seed();
