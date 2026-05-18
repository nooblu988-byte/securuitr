# 🛡️ Discord Security Bot

An advanced, production-ready Discord Anti-Nuke & Security Bot built with **Node.js**, **Discord.js v14**, **Lavalink**, and **MongoDB**.

## ⚡ Quick Start (4 Steps)

```bash
# 1. Install dependencies
npm install

# 2. Fill in the 4 required values in .env
#    DISCORD_TOKEN, CLIENT_ID, OWNER_ID, MONGODB_URI
#    (see .env.example for where to get each)

# 3. Deploy slash commands (one-time)
npm run deploy

# 4. Start the bot
npm start
```

That's it. The bot auto-configures everything else on first join.

---

## 🔧 What You Actually Need to Configure

| Setting | Where to Get It | Required? |
|---------|-----------------|-----------|
| `DISCORD_TOKEN` | [Discord Dev Portal](https://discord.com/developers/applications) > Bot > Reset Token | ✅ Yes |
| `CLIENT_ID` | Same page, "Application ID" under General Information | ✅ Yes |
| `OWNER_ID` | Discord > Right-click yourself > Copy User ID (Dev Mode ON) | ✅ Yes |
| `MONGODB_URI` | [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free) or `mongodb://localhost:27017/security-bot` | ✅ Yes |
| `LAVALINK_*` | Only if you want music. Download [Lavalink.jar](https://github.com/freyacodes/Lavalink/releases) and run `java -jar Lavalink.jar` | ❌ Optional |

**Everything else** — security limits, punishments, cooldowns, embed colors, etc. — works out of the box with sensible defaults. You can tweak them later with `/security` commands in Discord.

---

## ✨ Features

### 🔒 Anti-Nuke (Works Immediately)
- Anti Ban / Kick / Channel Delete-Create / Role Delete-Create
- Anti Webhook / Bot Add / Emoji changes / Prune
- Anti Everyone/Here spam / Message spam / Raid detection
- Auto-punishment: ban, kick, timeout, or strip roles
- Whitelist trusted users/roles with `/whitelist add`
- All actions logged to database + Discord channel

### 🔨 Moderation
- `/ban`, `/kick`, `/timeout`, `/purge`, `/slowmode`, `/lock`, `/warn`, `/warnings`

### 🛡️ Security Commands
- `/security setup` — one-click configure (picks log channel + punishment)
- `/security limits` — view/edit thresholds
- `/security toggle` — turn features on/off
- `/whitelist add/remove/list` — manage trusted users
- `/backup create/restore` — server snapshots
- `/logs view/stats` — security analytics

### 🎵 Music (Optional — needs Lavalink)
- `/play`, `/skip`, `/stop`, `/queue`, `/loop`, `/volume`, `/nowplaying`
- YouTube, Spotify, SoundCloud support
- Interactive playback buttons

---

## 📁 Project Structure

```
src/
├── commands/         # 23 slash commands
│   ├── moderation/   # ban, kick, timeout, purge, slowmode, lock, warn, warnings
│   ├── music/       # play, skip, stop, queue, loop, volume, nowplaying
│   ├── security/    # security, whitelist, backup, logs
│   └── utility/     # help, ping, stats, owner
├── events/          # 16 Discord event handlers
├── security/        # Core anti-nuke engine
├── music/           # Lavalink integration
├── models/          # MongoDB schemas
├── utils/           # Logger, embeds, cooldowns, permissions
└── config/          # Central config (reads .env automatically)
```

---

## 🚀 Deployment

### Local / VPS
```bash
npm install
npm run deploy
npm start
```

### With PM2 (keeps running)
```bash
npm install -g pm2
pm2 start src/index.js --name security-bot
pm2 save
pm2 startup
```

### Railway / Render
1. Connect your repo
2. Add environment variables from `.env`
3. Set start command: `npm start`
4. Deploy

---

## 🎵 Need Music? Setup Lavalink

```bash
# 1. Download
wget https://github.com/freyacodes/Lavalink/releases/download/3/Lavalink.jar

# 2. Run (needs Java 17+)
java -jar Lavalink.jar

# 3. Default config already matches .env.example:
#    host: localhost, port: 2333, password: youshallnotpass
```

Skip this if you don't need music — the bot runs fine without it.

---

## 📝 After Starting

Run these in your Discord server to finish setup:
```
/security setup log_channel:#logs punishment:ban
/whitelist add user:@YourTrustedAdmin
/backup create
```

---

## 📄 License

MIT — use it, modify it, sell it, whatever.
