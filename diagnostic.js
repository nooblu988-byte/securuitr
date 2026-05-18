/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ COMPREHENSIVE COMMAND DIAGNOSTIC                            ║
 * ║ Shows exactly which commands load, which fail, and why       ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const fs = require('fs');
const path = require('path');

const commandsDir = path.join(__dirname, 'src', 'commands');
const allFiles = [];

function findJs(dir) {
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) findJs(full);
    else if (item.name.endsWith('.js')) allFiles.push(full);
  }
}

findJs(commandsDir);

console.log('');
console.log('========================================');
console.log('  COMMAND DIAGNOSTIC REPORT');
console.log('========================================');
console.log('');
console.log('Total .js files found: ' + allFiles.length);
console.log('');

const loaded = [];
const failed = [];
const names = new Map();

for (const file of allFiles) {
  const shortPath = file.replace(__dirname, '.').replace(/\\/g, '/');
  try {
    delete require.cache[require.resolve(file)];
    const cmd = require(file);

    if (!cmd.data) {
      failed.push({ file: shortPath, reason: 'Missing "data" property' });
      continue;
    }
    if (!cmd.data.name) {
      failed.push({ file: shortPath, reason: 'Missing "data.name" property' });
      continue;
    }
    if (!cmd.execute) {
      failed.push({ file: shortPath, reason: 'Missing "execute" function' });
      continue;
    }

    const name = cmd.data.name;

    if (names.has(name)) {
      failed.push({ 
        file: shortPath, 
        reason: 'DUPLICATE NAME with ' + names.get(name) 
      });
      continue;
    }

    names.set(name, shortPath);
    loaded.push({ name, file: shortPath });

  } catch (e) {
    failed.push({ file: shortPath, reason: e.message });
  }
}

console.log('✅ SUCCESSFULLY LOADED (' + loaded.length + '):');
console.log('');
for (const cmd of loaded.sort((a,b) => a.name.localeCompare(b.name))) {
  console.log('  /' + cmd.name);
  console.log('     → ' + cmd.file);
}

if (failed.length > 0) {
  console.log('');
  console.log('❌ FAILED TO LOAD (' + failed.length + '):');
  console.log('');
  for (const f of failed) {
    console.log('  FILE: ' + f.file);
    console.log('  REASON: ' + f.reason);
    console.log('');
  }
}

console.log('========================================');
console.log('');

// Also check if lockrole specifically exists
const lockroleFile = path.join(commandsDir, 'security', 'lockrole.js');
if (fs.existsSync(lockroleFile)) {
  console.log('lockrole.js EXISTS at:');
  console.log('  ' + lockroleFile.replace(__dirname, '.').replace(/\\/g, '/'));
  try {
    delete require.cache[require.resolve(lockroleFile)];
    const lr = require(lockroleFile);
    console.log('  data.name: ' + (lr.data ? lr.data.name : 'MISSING'));
    console.log('  execute: ' + (typeof lr.execute === 'function' ? 'OK' : 'MISSING'));
  } catch(e) {
    console.log('  ERROR loading: ' + e.message);
  }
} else {
  console.log('lockrole.js NOT FOUND at expected location!');
}

console.log('');
