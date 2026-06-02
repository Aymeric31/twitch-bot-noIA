const COOLDOWN_TIME = 2000;
const QUESTION_EXPIRATION_TIME = 5000;

class CooldownManager {
    constructor() {
        this.userCooldowns = new Map();
        this.userLastQuestions = new Map();
    }

    canUserSendMessage(user) {
        const now = Date.now();
        if (this.userCooldowns.has(user) && now - this.userCooldowns.get(user) < COOLDOWN_TIME) {
            return false;
        }
        this.userCooldowns.set(user, now);
        return true;
    }

    isDuplicateQuestion(user, question) {
        const now = Date.now();
        if (this.userLastQuestions.has(user)) {
            const { lastQuestion, timestamp } = this.userLastQuestions.get(user);
            if (lastQuestion === question && now - timestamp < QUESTION_EXPIRATION_TIME) {
                return true;
            }
        }
        this.userLastQuestions.set(user, { lastQuestion: question, timestamp: now });
        return false;
    }
}

export default new CooldownManager();