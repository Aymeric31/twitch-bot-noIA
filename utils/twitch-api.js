import fetch from 'node-fetch';
import fs from 'fs';

class TwitchAPI {
        constructor(clientId, clientSecret, botOAuth, botUserId, broadcasterId, refreshTokenBot) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.botOAuth = botOAuth;
        this.botUserId = botUserId;
        this.broadcasterId = broadcasterId;
        this.refreshTokenBot = refreshTokenBot;
    }

    // ============================================
    // TOKEN MANAGEMENT
    // ============================================

    getToken() {
        return this.botOAuth;
    }

    async validateToken() {
        try {
            const response = await fetch('https://id.twitch.tv/oauth2/validate', {
                headers: { 'Authorization': `OAuth ${this.botOAuth}` },
            });
            return response.ok;
        } catch (error) {
            console.error('Error validating token:', error);
            return false;
        }
    }

    async refreshAccessToken() {
        try {
            const response = await fetch('https://id.twitch.tv/oauth2/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: this.clientId,
                    client_secret: this.clientSecret,
                    grant_type: 'refresh_token',
                    refresh_token: this.refreshTokenBot
                })
            });

            if (!response.ok) throw new Error('Token refresh failed');

            const data = await response.json();
            
            this.botOAuth = data.access_token;
            this.refreshTokenBot = data.refresh_token;

            this.updateEnvFile(data.access_token, data.refresh_token);
            console.log(`✅ Token refreshed successfully`);
            
            return true;
        } catch (error) {
            console.error(`Error refreshing token:`, error.message);
            return false;
        }
    }

    updateEnvFile(accessToken, refreshToken) {
        let envContent = fs.readFileSync('.env', 'utf-8');
        envContent = envContent
            .replace(new RegExp(`TWITCH_ACCESS_TOKEN_BOT=.*`), `TWITCH_ACCESS_TOKEN_BOT=${accessToken}`)
            .replace(new RegExp(`TWITCH_REFRESH_TOKEN_BOT=.*`), `TWITCH_REFRESH_TOKEN_BOT=${refreshToken}`);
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
                    'Authorization': `Bearer ${this.botOAuth}`,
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
                'Authorization': `Bearer ${this.botOAuth}`,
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
                        'Authorization': `Bearer ${this.botOAuth}`,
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

    // Check if a user is broadcaster
    isUserBroadcaster(userId) {
        return userId === this.broadcasterId;
    }
    
    async getStreamTitle() {
        try {
            const response = await fetch(`https://api.twitch.tv/helix/streams?user_id=${this.broadcasterId}`, {
                headers: {
                    'Authorization': `Bearer ${this.botOAuth}`,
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

}

export default TwitchAPI;