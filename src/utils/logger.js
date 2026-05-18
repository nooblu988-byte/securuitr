/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              ADVANCED LOGGER UTILITY                          ║
 * ║  Colored console logging with timestamps and log levels       ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const colors = require('colors');
const moment = require('moment');

class Logger {
    static timestamp() {
        return moment().format('YYYY-MM-DD HH:mm:ss');
    }

    static info(...args) {
        console.log(colors.cyan(`[${this.timestamp()}] [INFO]`), ...args);
    }

    static success(...args) {
        console.log(colors.green(`[${this.timestamp()}] [SUCCESS]`), ...args);
    }

    static warn(...args) {
        console.log(colors.yellow(`[${this.timestamp()}] [WARN]`), ...args);
    }

    static error(...args) {
        console.log(colors.red(`[${this.timestamp()}] [ERROR]`), ...args);
    }

    static debug(...args) {
        if (process.env.DEBUG === 'true') {
            console.log(colors.magenta(`[${this.timestamp()}] [DEBUG]`), ...args);
        }
    }

    static security(...args) {
        console.log(colors.bgRed.white(`[${this.timestamp()}] [SECURITY]`), ...args);
    }

    static music(...args) {
        console.log(colors.blue(`[${this.timestamp()}] [MUSIC]`), ...args);
    }

    static database(...args) {
        console.log(colors.gray(`[${this.timestamp()}] [DB]`), ...args);
    }
}

module.exports = Logger;
