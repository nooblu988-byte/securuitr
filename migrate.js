/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ DATABASE MIGRATION SCRIPT v2.0                                 ║
 * ║ Run this to update existing guild settings with new fields    ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

require('dotenv').config();
const mongoose = require('mongoose');
const GuildSettings = require('./src/models/GuildSettings');

async function migrate() {
  console.log('🚀 Starting database migration...');

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all existing settings
    const allSettings = await GuildSettings.find({});
    console.log(`📊 Found ${allSettings.length} guild settings to update`);

    let updated = 0;
    let skipped = 0;

    for (const settings of allSettings) {
      let needsUpdate = false;
      const updates = {};

      // Add new fields if they don't exist
      if (settings.strictMode === undefined) {
        updates.strictMode = true;
        needsUpdate = true;
      }
      if (settings.nicknameProtection === undefined) {
        updates.nicknameProtection = true;
        needsUpdate = true;
      }
      if (settings.autoRestore === undefined) {
        updates.autoRestore = true;
        needsUpdate = true;
      }

      // Add new limit fields
      if (!settings.limits) {
        settings.limits = {};
      }

      const newLimits = {
        categoryCreate: 1,
        categoryCreateTime: 3000,
        categoryDelete: 2,
        categoryDeleteTime: 3000,
        nicknameChange: 2,
        nicknameChangeTime: 60000,
      };

      for (const [key, value] of Object.entries(newLimits)) {
        if (settings.limits[key] === undefined) {
          updates[`limits.${key}`] = value;
          needsUpdate = true;
        }
      }

      // Update stricter defaults for existing limits
      const stricterDefaults = {
        'limits.channelCreate': 1,
        'limits.channelCreateTime': 3000,
        'limits.roleCreate': 1,
        'limits.roleCreateTime': 3000,
        'limits.webhook': 1,
        'limits.webhookTime': 3000,
        'limits.botAdd': 1,
        'limits.botAddTime': 5000,
      };

      for (const [key, value] of Object.entries(stricterDefaults)) {
        // Only update if current value is less strict (higher number)
        const currentValue = key.includes('Time') 
          ? (settings.limits[key.split('.')[1]] || 99999)
          : (settings.limits[key.split('.')[1]] || 999);

        if (currentValue > value) {
          updates[key] = value;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await GuildSettings.updateOne(
          { _id: settings._id },
          { $set: updates }
        );
        updated++;
        console.log(`✅ Updated guild: ${settings.guildId}`);
      } else {
        skipped++;
      }
    }

    console.log(`\n📊 Migration Complete!`);
    console.log(`   Updated: ${updated} guilds`);
    console.log(`   Skipped: ${skipped} guilds (already up to date)`);
    console.log(`   Total: ${allSettings.length} guilds`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

migrate();
