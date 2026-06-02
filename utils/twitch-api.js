import fetch from 'node-fetch';
import fs from 'fs';

class TwitchAPI {
        constructor(clientId, clientSecret, botOAuth, streamerOAuth, botUserId, broadcasterId, refreshTokenBot, refreshTokenStreamer) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.botOAuth = botOAuth;
        this.streamerOAuth = streamerOAuth;
        this.botUserId = botUserId;
        this.broadcasterId = broadcasterId;
        this.refreshTokenBot = refreshTokenBot;
        this.refreshTokenStreamer = refreshTokenStreamer;
    }

    getToken(type = "streamer") {
        return type === "bot" ? this.botOAuth : this.streamerOAuth;
    }

    // ============================================
    // TOKEN MANAGEMENT
    // ============================================

    async validateToken(type) {
        try {
            const response = await fetch('https://id.twitch.tv/oauth2/validate', {
                headers: { 'Authorization': `OAuth ${this.getToken(type)}` },
            });
            return response.ok;
        } catch (error) {
            console.error('Error validating token:', error);
            return false;
        }
    }

    async refreshAccessToken(type) {
        try {
            const refreshToken = type === "bot" ? this.refreshTokenBot : this.refreshTokenStreamer;
            
            const response = await fetch('https://id.twitch.tv/oauth2/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: this.clientId,
                    client_secret: this.clientSecret,
                    grant_type: 'refresh_token',
                    refresh_token: refreshToken
                })
            });

            if (!response.ok) throw new Error('Token refresh failed');

            const data = await response.json();
            
            if (type === "bot") {
                this.botOAuth = data.access_token;
                this.refreshTokenBot = data.refresh_token;
            } else {
                this.streamerOAuth = data.access_token;
                this.refreshTokenStreamer = data.refresh_token;
            }

            this.updateEnvFile(type, data.access_token, data.refresh_token);
            console.log(`✅ Token ${type} refreshed successfully`);
            
            return true;
        } catch (error) {
            console.error(`Error refreshing ${type} token:`, error.message);
            return false;
        }
    }

    updateEnvFile(type, accessToken, refreshToken) {
        const tokenKey = type === "bot" ? "BOT" : "BROADCASTER";
        let envContent = fs.readFileSync('.env', 'utf-8');
        envContent = envContent
            .replace(new RegExp(`TWITCH_ACCESS_TOKEN_${tokenKey}=.*`), `TWITCH_ACCESS_TOKEN_${tokenKey}=${accessToken}`)
            .replace(new RegExp(`TWITCH_REFRESH_TOKEN_${tokenKey}=.*`), `TWITCH_REFRESH_TOKEN_${tokenKey}=${refreshToken}`);
        fs.writeFileSync('.env', envContent);
    }

// ============================================
    // CHAT MESSAGE SENDING
    // ============================================

    truncateMessage(message, maxLength = 500) {
        if (message.length <= maxLength) {
            return message;
        }
        return message.slice(0, maxLength).trim();
    }

    async sendChatMessage(message, messageId = null) {
        try {
            const truncatedMessage = this.truncateMessage(message);

            const body = {
                broadcaster_id: this.broadcasterId,
                sender_id: this.botUserId,
                message: truncatedMessage,
            };

            if (messageId) {
                body.reply_parent_message_id = messageId;
            }

            const response = await fetch('https://api.twitch.tv/helix/chat/messages', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.getToken("bot")}`,
                    'Client-Id': this.clientId,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                if (response.status === 401) {
                    console.error('❌ UNAUTHORIZED (401) - Token issue');
                    return false;
                } else if (response.status === 403) {
                    console.error('❌ FORBIDDEN (403) - Insufficient permissions');
                    return false;
                } else {
                    console.error('❌ Error sending message:', await response.text());
                    return false;
                }
            } else {
                console.log('✅ Message sent:', truncatedMessage.substring(0, 50) + '...');
                return true;
            }
        } catch (error) {
            console.error('❌ Unexpected error while sending message:', error);
            return false;
        }
    }

    // ============================================
    // EVENTSUB SUBSCRIPTIONS
    // ============================================

    async subscribeToChatEvents(websocketSessionId) {
        const response = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.getToken("bot")}`,
                'Client-Id': this.clientId,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: 'channel.chat.message',
                version: '1',
                condition: {
                    broadcaster_user_id: this.broadcasterId,
                    user_id: this.botUserId,
                },
                transport: {
                    method: 'websocket',
                    session_id: websocketSessionId,
                },
            }),
        });

        if (!response.ok) {
            console.error('❌ Error subscribing to EventSub:', await response.text());
            return false;
        } else {
            console.log('✅ EventSub subscription successful.');
            return true;
        }
    }

    // Get user ID by login name
    async getUserIdByLogin(login) {
        try {
            const response = await fetch(
                `https://api.twitch.tv/helix/users?login=${login}`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.getToken("streamer")}`,
                        'Client-Id': this.clientId,
                    },
                }
            );

            if (!response.ok) {
                console.error('Error fetching user:', response.statusText);
                return null;
            }

            const data = await response.json();
            return data.data[0]?.id || null;
        } catch (error) {
            console.error('Error getting user ID:', error);
            return null;
        }
    }

    // Check if a user is a moderator
    async isUserModerator(userId) {
        try {
            const response = await fetch(
                `https://api.twitch.tv/helix/moderation/moderators?broadcaster_id=${this.broadcasterId}&user_id=${userId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.getToken("streamer")}`,
                        'Client-Id': this.clientId,
                    },
                }
            );

            if (!response.ok) {
                console.error('Error checking moderator status:', response.statusText);
                return false;
            }

            const data = await response.json();
            return data.data && data.data.length > 0;
        } catch (error) {
            console.error('Error checking moderator:', error);
            return false;
        }
    }

    isUserBroadcaster(userId) {
        return userId === this.broadcasterId;
    }
    
    async getStreamTitle() {
        try {
            const response = await fetch(`https://api.twitch.tv/helix/streams?user_id=${this.broadcasterId}`, {
                headers: {
                    'Authorization': `Bearer ${this.getToken("bot")}`,
                    'Client-Id': this.clientId,
                },
            });

            if (!response.ok) throw new Error(`Failed to fetch stream title: ${response.statusText}`);

            const data = await response.json();
            const stream = data.data[0];

            return stream ? stream.title : "Le stream est actuellement hors ligne.";
        } catch (error) {
            console.error("Error fetching stream title:", error);
            return "Impossible de récupérer le titre du stream.";
        }
    }

    async getTopClips() {
        try {
            const response = await fetch(`https://api.twitch.tv/helix/clips?broadcaster_id=${this.broadcasterId}&first=3`, {
                headers: {
                    'Authorization': `Bearer ${this.getToken("bot")}`,
                    'Client-Id': this.clientId,
                },
            });

            if (!response.ok) throw new Error(`Failed to fetch clips: ${response.statusText}`);

            const data = await response.json();
            const clips = data.data;

            if (clips.length === 0) return "Aucun clip n'a été trouvé.";

            return clips.map(clip => `${clip.title} - ${clip.view_count} vues\n${clip.url}`).join('\n\n');
        } catch (error) {
            console.error("Error fetching clips:", error);
            return "Impossible de récupérer les clips.";
        }
    }
}

export default TwitchAPI;