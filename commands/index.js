import fs from 'fs';

import { isScheduleQuestion, handleScheduleCommand } from './schedule.js';
import { isSocialMediaQuestion, handleSocialsCommand } from './socials.js';
import { isSubscriptionQuestion, handleSubscriptionCommand } from './subscription.js';
import { isTopClipsQuestion, handleClipsCommand } from './clips.js';
import { isRollTimeoutCommand, handleRollTimeoutCommand } from './roll_viewer.js';
import { isModoCommand, handleModoCommand } from './modoManager.js';
import { isUserModerator } from '../utils/modos.js';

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
    },
    {
        name: 'modo_manager',
        detect: isModoCommand,
        handler: handleModoCommand,
        requireMod: true
    }
];

export async function executeCommand(message, sender = null, twitchAPI = null) {
    for (const command of COMMANDS) {
        if (command.detect(message)) {

            if (command.requireMod) {
                if (!sender || !twitchAPI) {
                    return "❌ Erreur : userId ou twitchAPI manquant";
                }

                const userId = await twitchAPI.getUserIdByLogin(sender);

                if (!userId) {
                    return "❌ impossible de vérifier votre statut";
                }

                const isBroadcaster = await twitchAPI.isUserBroadcaster(userId);
                const isMod = isUserModerator(userId, twitchAPI.broadcasterId);

                if (!isMod && !isBroadcaster) {
                    return "❌ Seuls les modérateurs peuvent utiliser cette commande !";
                }
            }

            return await command.handler(message, sender, twitchAPI);
        }
    }
    return null;
}