import { CONFIG } from '../config/config.js';

const SOCIALS = {
    instagram: CONFIG.urls.instagram,
    youtube: CONFIG.urls.youtube,
    discord: CONFIG.urls.discord,
    tiktok: CONFIG.urls.tiktok,
    x: CONFIG.urls.x,
    vod: CONFIG.urls.vod,
};

export function isSocialMediaQuestion(message) {
    const socialKeywords = ['instagram', 'youtube', 'réseaux', 'discord', 'tiktok', 'twitter', 'vod', 'insta'];
    return socialKeywords.some(keyword => message.toLowerCase().includes(keyword));
}

export function handleSocialsCommand(args) {
    // Si l'utilisateur demande un réseau spécifique
    if (args && args.trim().length > 0) {
        const network = args.toLowerCase().trim();
        if (SOCIALS[network]) {
            return `${network.toUpperCase()}: ${SOCIALS[network]}`;
        }
    }

    // Sinon, afficher tous les réseaux
    let response = "📱 Retrouve-moi sur :\n";
    response += `Instagram: ${SOCIALS.instagram}\n`;
    response += `YouTube: ${SOCIALS.youtube}\n`;
    response += `Discord: ${SOCIALS.discord}\n`;
    response += `TikTok: ${SOCIALS.tiktok}\n`;
    response += `X (Twitter): ${SOCIALS.x}`;

    return response;
}