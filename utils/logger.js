import fs from 'fs';
import path from 'path';

class Logger {
    getLogFileName() {
        const date = new Date().toLocaleDateString('fr-FR').split('/').join('-');
        return path.join('logs', `${date}.txt`);
    }

    logMessage(user, message, condition, response) {
        const timestamp = new Date().toLocaleString();
        const logEntry = `[${timestamp}] ${user}: ${message}\n${condition}\nBOT: ${response}\n\n`;
        const logFile = this.getLogFileName();

        if (!fs.existsSync('logs')) {
            fs.mkdirSync('logs');
        }

        fs.appendFileSync(logFile, logEntry, 'utf8');
    }
}

export default new Logger();