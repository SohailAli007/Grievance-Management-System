import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from './Shared/models.js';

dotenv.config();

const checkUser = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gms');
        console.log('Connected to MongoDB');

        const users = await User.find({}).select('userId name email role');
        console.log('\n=== All Users in Database ===');
        if (users.length === 0) {
            console.log('No users found. Please register a new account.');
        } else {
            users.forEach(user => {
                console.log(`- ${user.name} (${user.email}) - Role: ${user.role} - ID: ${user.userId}`);
            });
        }

        await mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

checkUser();
