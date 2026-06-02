# Twitch Bot Basic

A lightweight, modular Twitch bot without AI dependencies.

## 📖 About

This is a complete rewrite of [twitch-assistant-AI](https://github.com/Aymeric31/twitch-assistant-AI).

**Why?** OpenAI credits expire after 1 year, making the previous approach costly and unsustainable. This version removes external AI dependencies while maintaining core functionality.

## ✨ Features

- **Chat Commands**
  - `!brigadier <question>` - Ask the bot a question (with cooldown)
  - `!titre` - Get the current stream title
  - `!clips` - Show top 3 clips
  - `!socials` - Display social media links
  - `!roll` - Select random viewer from chat
  - `!prochain` - Next scheduled stream (time + game)

- **Smart System**
  - Real-time EventSub WebSocket connection
  - User cooldown (5 sec between messages)
  - Duplicate question detection (60 sec expiration)
  - Pejorative word filtering
  - Daily message logs
  - Auto-reconnection

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/Aymeric31/twitch-bot-basic.git
cd twitch-bot-basic
npm install
```

### 2. Setup .env

```dotenv
TWITCH_USERNAME=your_username
TWITCH_BOT_USERNAME=bot_name
TWITCH_BROADCASTER_ID=your_id
BOT_USER_ID=bot_id

TWITCH_CLIENT_ID_BOT=your_client_id
TWITCH_CLIENT_SECRET_BOT=your_secret
TWITCH_ACCESS_TOKEN_BOT=your_bot_token
TWITCH_REFRESH_TOKEN_BOT=your_bot_refresh_token

TWITCH_ACCESS_TOKEN_BROADCASTER=your_broadcaster_token
TWITCH_REFRESH_TOKEN_BROADCASTER=your_broadcaster_refresh_token

INSTAGRAM_URL=https://instagram.com/...
YOUTUBE_URL=https://youtube.com/@...
DISCORD_URL=https://discord.gg/...
X_URL=https://x.com/...
TIKTOK_URL=https://tiktok.com/@...
VOD_URL=https://youtube.com/@...
```

### 3. Get OAuth Tokens

**For Bot:**
```
https://id.twitch.tv/oauth2/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=http://localhost:3000&response_type=code&scope=chat:read+chat:edit+channel:read:subscriptions
```

### 4. Run

```bash
npm start
```

## 📁 Project Structure

```
twitch-bot-basic/
├── chatbot.js
├── utils/
│   └── twitch-api.js
├── config/
│   └── config.js
├── .env
├── package.json
└── logs/
```

## 🎮 Commands Guide

| Command | Description | Example |
|---------|-------------|---------|
| `!brigadier` | Ask a question | `!brigadier why is the sky blue?` |
| `!titre` | Get stream title | Auto-reply with current title |
| `!clips` | Top 3 clips | Shows views + game + URL |
| `!socials` | Social links | Instagram, YouTube, Discord, etc. |
| `!roll` | Random viewer fact | Random user from chat gets mentioned |
| `!prochain` | Next stream | Shows time + game title |

## 🛠️ Troubleshooting

**Bot not sending messages?**
1. Verify bot is a moderator
2. Check token scopes: `chat:read`, `chat:edit`, `channel:read:subscriptions`
3. Validate token:
```bash
curl -X GET "https://id.twitch.tv/oauth2/validate" \
  -H "Authorization: OAuth YOUR_TOKEN"
```

**EventSub errors?**
- Use broadcaster token (Twitch limitation)
- Verify broadcaster has `channel:read:subscriptions` scope

## 📊 Logs

Messages are saved daily in `logs/DD-MM-YYYY.txt` format.

## 🎯 Future Plans

- [ ] Mention Limit per stream
- [ ] WebApp
- [ ] Start a counter ( ex: !bot count 30mn )
- [ ] Personalised wordban

## 📝 License

MIT

---

Made with ❤️ for Twitch streamers
