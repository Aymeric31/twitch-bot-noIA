import WebSocket from 'ws';
import fetch from 'node-fetch';
import * as fs from 'fs';
import path from 'path';

import { getSchedule, saveScheduleToFile } from './schedule_export.js';
import { executeCommand } from './commands/index.js';
import Logger from './utils/logger.js';
import CooldownManager from './utils/cooldown.js';
import { addViewer, initViewersFile, flushViewers } from './utils/viewers.js';
import TwitchAPI from './utils/twitch-api.js';

import { CONFIG } from './config/config.js';

const BOT_ANNOUNCEMENT_INTERVAL = 278000; // 4 min 38 sec

// Load configuration
const responses = JSON.parse(fs.readFileSync('config/responses.json', 'utf-8'));

let ws;
let websocketSessionId;
let twitchAPI;

const messageQueue = [];
let isProcessingQueue = false;

// Start the bot
(async () => {
    initViewersFile(); // ← create the viewers file if it doesn't exist
    twitchAPI = new TwitchAPI(
        CONFIG.twitch.clientId, 
        CONFIG.twitch.clientSecret,
        CONFIG.twitch.oauthTokenBot, 
        CONFIG.twitch.oauthTokenBroadcaster, 
        CONFIG.twitch.botUserId,
        CONFIG.twitch.broadcasterId,
        CONFIG.twitch.refreshTokenBot,
        CONFIG.twitch.refreshTokenBroadcaster
    );

    // Validate both tokens
    console.log('🔍 Validating tokens...');
    const isBotTokenValid = await twitchAPI.validateToken("bot");
    const isBroadcasterTokenValid = await twitchAPI.validateToken("broadcaster");

    if (!isBotTokenValid) {
        console.warn('⚠️ Bot token invalid. Refreshing...');
        await twitchAPI.refreshAccessToken("bot");
    } else {
        console.log('✅ Bot token valid');
    }

    if (!isBroadcasterTokenValid) {
        console.warn('⚠️ Broadcaster token invalid. Refreshing...');
        await twitchAPI.refreshAccessToken("broadcaster");
    } else {
        console.log('✅ Broadcaster token valid');
    }
    
    const schedule = await getSchedule(
        `https://api.twitch.tv/helix/schedule?broadcaster_id=${CONFIG.twitch.broadcasterId}`,
        CONFIG.twitch.clientId,
        twitchAPI.getToken("bot")
    );
    saveScheduleToFile(schedule);
    startWebSocketConnection();
    startBotAnnouncement();
    console.log('✅ Bot started successfully');
})();

// ============================================
// WEBSOCKET CONNECTION
// ============================================

function startWebSocketConnection(url = CONFIG.urls.eventsubWebsocket) {
    ws = new WebSocket(url);

    ws.on('open', () => {
        console.log('📡 WebSocket connection established.');
    });

    ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        handleWebSocketMessage(message);
    });

    ws.on('error', (err) => {
        console.error('❌ WebSocket error:', err);
    });

    ws.on('close', () => {
        console.log('🔌 WebSocket connection closed. Reconnecting in 5 seconds...');
        setTimeout(() => startWebSocketConnection(), 5000);
    });

    ws.on('pong', () => {
        console.log('✅ Pong received.');
    });
}

async function handleWebSocketMessage(message) {
    switch (message.metadata.message_type) {
        case 'session_welcome':
            websocketSessionId = message.payload.session.id;
            await twitchAPI.subscribeToChatEvents(websocketSessionId);
            break;

        case 'session_reconnect':
            if (ws) ws.close();
            startWebSocketConnection(message.payload.session.reconnect_url);
            break;

        case 'keepalive':
            console.log('✅ Keepalive received.');
            break;

        case 'notification':
            if (message.metadata.subscription_type === 'channel.chat.message') {
                const chatMessage = message.payload.event.message.text;
                const sender = message.payload.event.chatter_user_login;
                const messageId = message.payload.event.message_id;

                // Add viewer to the list
                addViewer(sender);

                // Check for bot command prefix
                if (chatMessage.startsWith('!brigadier')) {
                    const question = chatMessage.replace('!brigadier', '').trim();
                    enqueueMessage(question, sender, messageId);
                } else if (chatMessage.trim() === '!titre') {
                    const streamTitle = await twitchAPI.getStreamTitle();
                    await twitchAPI.sendChatMessage(`Titre du stream : ${streamTitle}`, messageId);
                }
            }
            break;

        case 'ping':
            ws.send(JSON.stringify({ type: 'pong' }));
            break;
    }
}

// ============================================
// MESSAGE QUEUE & COOLDOWN
// ============================================

function enqueueMessage(message, sender, messageId) {
    if (!CooldownManager.canUserSendMessage(sender)) {
        twitchAPI.sendChatMessage(`Patiente un peu avant de poser une autre question, ${sender} !`, messageId);
        return;
    }

    if (CooldownManager.isDuplicateQuestion(sender, message)) {
        sendChatMessage(`Tu as déjà envoyé cette question, ${sender}! 😊`, messageId);
        return;
    }

    messageQueue.push({ message, sender, messageId });
    processMessageQueue();
}

async function processMessageQueue() {
    if (isProcessingQueue || messageQueue.length === 0) return;

    isProcessingQueue = true;

    while (messageQueue.length > 0) {
        const { message, sender, messageId } = messageQueue.shift();
        try {
            await handleBotCommand(message, sender, messageId);
        } catch (error) {
            console.error(`❌ Error processing message from ${sender}:`, error);
        }
    }

    isProcessingQueue = false;
}

// ============================================
// COMMAND HANDLING
// ============================================

async function handleBotCommand(message, sender, messageId) {
    if (!message || message.trim().length <= 3) {
        await twitchAPI.sendChatMessage(responses.errors.empty, messageId);
        Logger.logMessage(sender, message, "Message trop court", responses.errors.empty);
        return;
    }

    try {

        // Execute the appropriate command
        
        const response = await executeCommand(message, sender, twitchAPI);

        if (response) {
            await twitchAPI.sendChatMessage(response, messageId);
            Logger.logMessage(sender, message, "Commande exécutée", response);
        } else {
            // Aucune commande ne correspond
            Logger.logMessage(sender, message, "Aucune commande", "Message ignoré");
        }
    } catch (error) {
        console.error("❌ Error in handleBotCommand:", error);
        const errorResponse = responses.errors.fetch_error || "Je n'arrive pas à répondre pour le moment. 😕";
        await twitchAPI.sendChatMessage(errorResponse, messageId);
        Logger.logMessage(sender, message, "Erreur", error.message);
    }
}

// ============================================
// BOT ANNOUNCEMENTS
// ============================================

function startBotAnnouncement() {
    const announcements = responses.announcements || [];
    
    if (announcements.length === 0) {
        console.warn('⚠️ No announcements configured.');
        return;
    }

    setInterval(() => {
        const randomIndex = Math.floor(Math.random() * announcements.length);
        twitchAPI.sendChatMessage(announcements[randomIndex]);
    }, BOT_ANNOUNCEMENT_INTERVAL);
}

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

async function sendRandomCiao() {
    const ciaoMessages = responses.ciao || ["À bientôt! 👋"];
    if (Array.isArray(ciaoMessages) && ciaoMessages.length > 0) {
        const randomIndex = Math.floor(Math.random() * ciaoMessages.length);
        await twitchAPI.sendChatMessage(ciaoMessages[randomIndex]);
    }
}

process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down gracefully...');
    flushViewers(); // Clear viewers list on shutdown
    await sendRandomCiao();
    process.exit();
});

process.on('SIGTERM', async () => {
    console.log('\n👋 Shutting down gracefully...');
    flushViewers(); // Clear viewers list on shutdown
    await sendRandomCiao();
    process.exit();
});