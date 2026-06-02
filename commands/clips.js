import fetch from 'node-fetch';
import { CONFIG } from '../config/config.js';

export function isTopClipsQuestion(message) {
    const regex = /\b(clips?|vidéos?|top|meilleur|populaire)\b/i;
    return regex.test(message);
}

export async function handleClipsCommand(twitchAPI) {
    try {
        const response = await fetch(`https://api.twitch.tv/helix/clips?broadcaster_id=${CONFIG.twitch.broadcasterId}&first=3`, {
            headers: {
                'Authorization': `Bearer ${twitchAPI.getToken("streamer")}`,
                'Client-Id': CONFIG.twitch.clientId,
            },
        });

        if (!response.ok) {
            return "Impossible de récupérer les clips. 😕";
        }

        const data = await response.json();
        const clips = data.data;

        if (clips.length === 0) {
            return "Aucun clip trouvé. 😕";
        }

        let clipResponse = "🎬 Meilleurs clips :\n";
        clips.forEach((clip, index) => {
            clipResponse += `${index + 1}. ${clip.title}\n${clip.url}\n`;
        });

        return clipResponse;
    } catch (error) {
        console.error("Error fetching clips:", error);
        return "Impossible de récupérer les clips pour le moment. 😕";
    }
}