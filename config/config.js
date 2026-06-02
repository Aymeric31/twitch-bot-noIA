import dotenv from 'dotenv';

dotenv.config();

export const CONFIG = {
    twitch: {
        clientId: process.env.TWITCH_CLIENT_ID_BOT,
        clientSecret: process.env.TWITCH_CLIENT_SECRET_BOT,
        oauthTokenBot: process.env.TWITCH_ACCESS_TOKEN_BOT,
        oauthTokenBroadcaster: process.env.TWITCH_ACCESS_TOKEN_BROADCASTER,
        botUserId: process.env.BOT_USER_ID,
        broadcasterId: process.env.TWITCH_BROADCASTER_ID,
        refreshTokenBot: process.env.TWITCH_REFRESH_TOKEN_BOT,
        refreshTokenBroadcaster: process.env.TWITCH_REFRESH_TOKEN_BROADCASTER
    },

    urls: {
        eventsubWebsocket: 'wss://eventsub.wss.twitch.tv/ws',
        instagram: process.env.INSTAGRAM_URL,
        tiktok: process.env.TIKTOK_URL,
        youtube: process.env.YOUTUBE_URL,
        discord: process.env.DISCORD_URL,
        x: process.env.X_URL,
        vod: process.env.VOD_URL,
    },

    intervals: {
        botAnnouncement: 278000,
    },
};