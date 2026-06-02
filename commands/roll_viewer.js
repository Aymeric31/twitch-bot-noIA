import { getActiveViewers, getViewersCount } from '../utils/viewers.js';

export function isRollTimeoutCommand(message) {
    const regex = /\b(roll|rollban|rollbantime|roll_timeout|roll_ban)\b/i;
    return regex.test(message);
}

export async function handleRollTimeoutCommand() {
    try {
        const viewers = getActiveViewers();
        
        if (viewers.length === 0) {
            return "❌ Aucun viewer en liste pour le roll. Attends que quelqu'un poste en chat !";
        }

        // Sélectionner un viewer aléatoire
        const randomIndex = Math.floor(Math.random() * viewers.length);
        const selectedViewer = viewers[randomIndex];

        return `🎲 Le viewer sélectionné est : @${selectedViewer} (${viewers.length} viewers en total)`;
    } catch (error) {
        console.error('Error in roll timeout command:', error);
        return "Impossible de faire le roll pour le moment. 😕";
    }
}