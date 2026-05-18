# Contributing to Discord Security Bot

## Development Setup

```bash
# Fork and clone
git clone https://github.com/yourusername/discord-security-bot.git
cd discord-security-bot

# Install dependencies
npm install

# Create .env from example
cp .env.example .env
# Edit .env with test credentials

# Start in dev mode
npm run dev
```

## Code Style
- Use ESLint configuration
- Follow existing code patterns
- Add comments for complex logic
- Use async/await over callbacks

## Testing
- Test commands in a test server
- Verify security features with test accounts
- Check music functionality with Lavalink running

## Pull Request Process
1. Update documentation
2. Add tests if applicable
3. Update CHANGELOG.md
4. Request review from maintainers
