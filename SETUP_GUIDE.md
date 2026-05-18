# 🚀 Complete Setup Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Bot Setup](#bot-setup)
3. [Database Setup](#database-setup)
4. [Lavalink Setup](#lavalink-setup)
5. [Environment Configuration](#environment-configuration)
6. [Running the Bot](#running-the-bot)
7. [Post-Setup Configuration](#post-setup-configuration)
8. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software
- **Node.js** v18.0.0 or higher
- **MongoDB** (local or Atlas cloud)
- **Java** 17 or higher (for Lavalink)
- **Git**

### Check Versions
```bash
node --version    # Should be v18+
npm --version     # Should be 8+
java -version     # Should be 17+
git --version
```

## Bot Setup

### Step 1: Create Discord Application
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Go to "Bot" section in the left sidebar
4. Click "Add Bot"
5. Under "Privileged Gateway Intents", enable ALL:
   - Presence Intent
   - Server Members Intent
   - Message Content Intent
6. Click "Reset Token" and copy your bot token
7. Under "OAuth2" > "URL Generator":
   - Select scopes: `bot`, `applications.commands`
   - Select permissions: `Administrator` (recommended for security bot)
   - Copy the generated URL and invite the bot to your server

### Step 2: Get Required IDs
1. Enable Developer Mode in Discord:
   - User Settings > Advanced > Developer Mode (ON)
2. Right-click your server name → "Copy Server ID" (this is your GUILD_ID for testing)
3. Right-click your username → "Copy User ID" (this is your OWNER_ID)

## Database Setup

### Option A: MongoDB Atlas (Cloud - Recommended)
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Click "Database" > "Connect" > "Connect your application"
4. Copy the connection string
5. Replace `<password>` with your database user password
6. Example: `mongodb+srv://user:password@cluster.mongodb.net/security-bot?retryWrites=true&w=majority`

### Option B: Local MongoDB
```bash
# Ubuntu/Debian
sudo apt install mongodb
sudo systemctl start mongodb
sudo systemctl enable mongodb

# Connection string for local
mongodb://localhost:27017/security-bot
```

## Lavalink Setup

### Step 1: Download Lavalink
```bash
# Create a directory for Lavalink
mkdir ~/lavalink
cd ~/lavalink

# Download the latest stable release
wget https://github.com/freyacodes/Lavalink/releases/download/3.1.0/Lavalink.jar

# Verify download
ls -la Lavalink.jar
```

### Step 2: Create Configuration
Create a file named `application.yml`:

```yaml
server:
  port: 2333
  address: 0.0.0.0

spring:
  main:
    banner-mode: log

lavalink:
  server:
    password: "youshallnotpass"
    sources:
      youtube: true
      bandcamp: true
      soundcloud: true
      twitch: true
      vimeo: true
      http: true
      local: false
    bufferDurationMs: 400
    frameBufferDurationMs: 5000
    youtubePlaylistLoadLimit: 6
    playerUpdateInterval: 5
    youtubeSearchEnabled: true
    soundcloudSearchEnabled: true
    gc-warnings: true

metrics:
  prometheus:
    enabled: false
    endpoint: /metrics

sentry:
  dsn: ""
  environment: ""

logging:
  file:
    path: ./logs/
  level:
    root: INFO
    lavalink: INFO
  request:
    enabled: true
    includeClientInfo: true
    includeHeaders: false
    includeQueryString: true
    includePayload: true
    maxPayloadLength: 10000
  logback:
    rollingpolicy:
      max-file-size: 1GB
      max-history: 30
```

### Step 3: Run Lavalink
```bash
# Run directly
java -jar Lavalink.jar

# Or with more memory
java -Xmx2G -jar Lavalink.jar

# Run in background (Linux)
nohup java -jar Lavalink.jar > lavalink.log 2>&1 &
```

You should see: `Lavalink is ready to accept connections.`

### Step 4: Verify Lavalink
```bash
# Test connection
curl -H "Authorization: youshallnotpass" http://localhost:2333/loadtracks?identifier=ytsearch:test
```

## Environment Configuration

### Step 1: Copy Example
```bash
cp .env.example .env
```

### Step 2: Edit .env
```env
# ==========================================
# DISCORD BOT CONFIGURATION
# ==========================================
DISCORD_TOKEN=YOUR_BOT_TOKEN_HERE
CLIENT_ID=YOUR_CLIENT_ID_HERE
OWNER_ID=YOUR_DISCORD_USER_ID

# ==========================================
# DATABASE CONFIGURATION
# ==========================================
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/security-bot?retryWrites=true&w=majority

# ==========================================
# LAVALINK CONFIGURATION
# ==========================================
LAVALINK_HOST=localhost
LAVALINK_PORT=2333
LAVALINK_PASSWORD=youshallnotpass
LAVALINK_SECURE=false
LAVALINK_NAME=PrimaryNode

# ==========================================
# EXPRESS SERVER
# ==========================================
PORT=3000

# ==========================================
# SECURITY SETTINGS
# ==========================================
DEFAULT_PUNISHMENT=ban
DEFAULT_BAN_LIMIT=3
DEFAULT_KICK_LIMIT=3
DEFAULT_CHANNEL_DELETE_LIMIT=3
DEFAULT_CHANNEL_CREATE_LIMIT=3
DEFAULT_ROLE_DELETE_LIMIT=3
DEFAULT_ROLE_CREATE_LIMIT=3
DEFAULT_WEBHOOK_LIMIT=2
DEFAULT_BOT_ADD_LIMIT=1
DEFAULT_EMOJI_LIMIT=3
DEFAULT_PRUNE_LIMIT=1
DEFAULT_SPAM_LIMIT=5
DEFAULT_SPAM_TIME=5000
DEFAULT_EVERYONE_LIMIT=2

# ==========================================
# MUSIC SETTINGS
# ==========================================
DEFAULT_VOLUME=80
ENABLE_24_7=false
```

## Running the Bot

### Development Mode
```bash
# Install dependencies
npm install

# Deploy slash commands (first time only, or when adding new commands)
npm run deploy

# Start with auto-reload
npm run dev
```

### Production Mode
```bash
# Deploy commands
npm run deploy

# Start
npm start
```

### Using PM2 (Production Recommended)
```bash
# Install PM2 globally
sudo npm install -g pm2

# Start bot
pm2 start src/index.js --name "security-bot"

# Save PM2 config
pm2 save

# Setup auto-start on boot
pm2 startup

# Useful commands
pm2 logs security-bot      # View logs
pm2 monit                # Monitor
pm2 restart security-bot # Restart
pm2 stop security-bot    # Stop
```

## Post-Setup Configuration

### 1. Configure Security Settings
In your Discord server, run:
```
/security setup log_channel:#logs punishment:ban
```

### 2. Add Trusted Users to Whitelist
```
/whitelist add user:@TrustedAdmin reason:Server admin
```

### 3. Create Initial Backup
```
/backup create name:Initial Backup
```

### 4. Set Log Channels
```
/logs set security:#security-logs moderation:#mod-logs
```

### 5. Test Security System
Have a non-whitelisted user try:
- Creating multiple channels rapidly
- Deleting channels
- The bot should auto-punish according to your settings

## Troubleshooting

### Bot Won't Start
```bash
# Check Node version
node --version  # Must be 18+

# Check if .env exists
ls -la .env

# Verify token is correct
cat .env | grep DISCORD_TOKEN
```

### Commands Not Appearing
```bash
# Re-deploy commands
npm run deploy

# Check if CLIENT_ID is correct
# Verify bot has APPLICATION.COMMANDS scope in server
```

### Lavalink Connection Failed
```bash
# Check if Lavalink is running
curl http://localhost:2333

# Check logs
tail -f ~/lavalink/logs/spring.log

# Verify password matches in .env and application.yml
```

### MongoDB Connection Failed
```bash
# Test connection
mongosh "YOUR_MONGODB_URI"

# Check IP whitelist in Atlas
# Ensure password is URL-encoded if contains special chars
```

### Permission Errors
- Ensure bot role is at the TOP of the role list (or above roles it needs to manage)
- Bot needs Administrator permission for full security features
- For music, bot needs Connect and Speak in voice channels

### Music Not Playing
1. Check Lavalink is running: `curl http://localhost:2333`
2. Verify bot is in voice channel
3. Check bot has Connect + Speak permissions
4. Try `/volume 80` to ensure not muted

## Advanced Configuration

### Custom Security Limits
Edit limits per guild:
```
/security limits action:ban limit:5
/security limits action:channelDelete limit:2
```

### Multiple Lavalink Nodes
Add to `.env`:
```env
LAVALINK_HOST_2=backup.example.com
LAVALINK_PORT_2=443
LAVALINK_PASSWORD_2=backup-pass
LAVALINK_SECURE_2=true
LAVALINK_NAME_2=BackupNode
```

### Spotify Support
```env
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
```

## Need Help?

- Check the logs: `pm2 logs` or `npm start` output
- Verify all services are running: Bot, Lavalink, MongoDB
- Ensure all environment variables are set correctly
- Join our support server for assistance
