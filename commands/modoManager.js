import { addModo, removeModo, listModos } from '../utils/modos.js';

export function isModoCommand(message) {
    return message.toLowerCase().startsWith('addmodo')
        || message.toLowerCase().startsWith('removemodo')
        || message.toLowerCase().startsWith('listmodo');
}

export async function handleModoCommand(message, sender, twitchAPI) {
    const senderId = await twitchAPI.getUserIdByLogin(sender);

    if (!twitchAPI.isUserBroadcaster(senderId)) {
        return "❌ Seul le diffuseur peut gérer les modérateurs";
    }

    const args = message.split(' ');
    const action = args[0].toLowerCase();

    // ADD
    if (action === 'addmodo') {
        if (!args[1]) return "❌ Usage : addmodo <login>";

        const login = args[1].toLowerCase();
        const userId = await twitchAPI.getUserIdByLogin(login);

        if (!userId) return `❌ Utilisateur introuvable`;

        const ok = addModo(userId, login);
        return ok ? `✅ ${login} ajouté` : `⚠️ déjà modo`;
    }

    // REMOVE
    if (action === 'removemodo') {
        if (!args[1]) return "❌ Usage : removemodo <login>";

        const login = args[1].toLowerCase();
        const userId = await twitchAPI.getUserIdByLogin(login);

        if (!userId) return `❌ Utilisateur introuvable`;

        const ok = removeModo(userId);
        return ok ? `🗑️ ${login} retiré` : `⚠️ pas modo`;
    }

    // LIST
    if (action === 'listmodo') {
        const modos = listModos();
        if (!modos.length) return "Aucun modérateur";

        return "📋 Modos : " + modos.map(m => m.login).join(', ');
    }

    return null;
}