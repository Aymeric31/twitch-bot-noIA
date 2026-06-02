import { isScheduleQuestion, handleScheduleCommand } from './schedule.js';
import { isSocialMediaQuestion, handleSocialsCommand } from './socials.js';
import { isSubscriptionQuestion, handleSubscriptionCommand } from './subscription.js';
import { isTopClipsQuestion, handleClipsCommand } from './clips.js';
import { isRollTimeoutCommand, handleRollTimeoutCommand } from './roll_viewer.js';


export const COMMANDS = [
    {
        name: 'schedule',
        detect: isScheduleQuestion,
        handler: handleScheduleCommand,
        requireMod: false
    },
    {
        name: 'socials',
        detect: isSocialMediaQuestion,
        handler: handleSocialsCommand,
        requireMod: false
    },
    {
        name: 'subscription',
        detect: isSubscriptionQuestion,
        handler: handleSubscriptionCommand,
        requireMod: false
    },
    {
        name: 'clips',
        detect: isTopClipsQuestion,
        handler: handleClipsCommand,
        requireMod: false
    },
    {
        name: 'roll_viewer',
        detect: isRollTimeoutCommand,
        handler: handleRollTimeoutCommand,
        requireMod: true
    }
];

export async function executeCommand(message, sender = null, twitchAPI = null) {
    for (const command of COMMANDS) {
        if (command.detect(message)) {
            // Modérateur check if required
            if (command.requireMod) {
                if (!sender || !twitchAPI) {
                    return "❌ Erreur : userId ou twitchAPI manquant";
                }

                // Get user ID from login name
                const userId = await twitchAPI.getUserIdByLogin(sender);
                console.log(`User ID for ${sender}: ${userId}`);
                
                if (!userId) {
                    return "❌ Erreur : impossible de vérifier votre statut";
                }

                // Check if user is mod or broadcaster
                const isMod = await twitchAPI.isUserModerator(userId);
                const isBroadcaster = twitchAPI.isUserBroadcaster(userId);

                if (!isMod && !isBroadcaster) {
                    return "❌ Seuls les modérateurs peuvent utiliser cette commande !";
                }
            }

            // Exécuter le handler
            if (command.name === 'clips') {
                return await command.handler(twitchAPI);
            }
            return await command.handler(twitchAPI);
        }
    }
    return null;
}