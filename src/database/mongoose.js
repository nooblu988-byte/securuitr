/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              MONGOOSE DATABASE CONNECTION                     ║
 * ║  Manages MongoDB connection with retry logic                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');
const Logger = require('../utils/logger');

let isConnected = false;

async function connectDatabase() {
    if (isConnected) {
        Logger.database('📦 Using existing database connection');
        return mongoose.connection;
    }

    const options = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4, // Use IPv4
        retryWrites: true,
        w: 'majority',
    };

    try {
        await mongoose.connect(process.env.MONGODB_URI, options);
        isConnected = true;

        mongoose.connection.on('error', (err) => {
            Logger.error('❌ MongoDB connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            Logger.warn('⚠️ MongoDB disconnected. Attempting to reconnect...');
            isConnected = false;
        });

        mongoose.connection.on('reconnected', () => {
            Logger.success('✅ MongoDB reconnected');
            isConnected = true;
        });

        Logger.database('📦 MongoDB connected successfully');
        return mongoose.connection;

    } catch (error) {
        Logger.error('❌ Failed to connect to MongoDB:', error);
        // Retry after 5 seconds
        Logger.warn('⏳ Retrying connection in 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        return connectDatabase();
    }
}

function getConnectionStatus() {
    return {
        isConnected,
        readyState: mongoose.connection.readyState,
        states: ['disconnected', 'connected', 'connecting', 'disconnecting'],
    };
}

module.exports = { connectDatabase, getConnectionStatus };
