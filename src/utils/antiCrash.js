/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              ANTI-CRASH PROTECTION                            ║
 * ║  Catches unhandled errors and prevents bot crashes            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('./logger');

function antiCrash() {
    // Catch uncaught exceptions
    process.on('uncaughtException', (error) => {
        Logger.error('❌ Uncaught Exception:', error);
        Logger.error('Stack:', error.stack);
        // Don't exit - keep the bot running
    });

    // Catch unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
        Logger.error('❌ Unhandled Rejection at:', promise);
        Logger.error('Reason:', reason);
    });

    // Catch warnings
    process.on('warning', (warning) => {
        Logger.warn('⚠️ Warning:', warning.name, warning.message);
    });

    // Handle exit signals gracefully
    process.on('exit', (code) => {
        Logger.warn(`🛑 Process exiting with code: ${code}`);
    });

    Logger.success('✅ Anti-crash protection enabled');
}

module.exports = { antiCrash };
