const fs = require('fs');
const path = require('path');

const commandsDir = path.join(__dirname, 'commands');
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

const names = {};
const dups = [];

for (const file of allFiles) {
  try {
    delete require.cache[require.resolve(file)];
    const cmd = require(file);
    if (!cmd.data || !cmd.data.name) continue;
    const n = cmd.data.name;
    const short = file.replace(commandsDir, '').replace(/\\/g, '/');
    if (names[n]) dups.push({name: n, first: names[n], second: short});
    else names[n] = short;
  } catch(e) {}
}

if (dups.length === 0) {
  console.log('');
  console.log('========================================');
  console.log('  ✅ NO DUPLICATES FOUND!');
  console.log('========================================');
  console.log('');
  console.log('All commands are unique.');
  console.log('');
  const sorted = Object.entries(names).sort();
  for (const [n, f] of sorted) {
    console.log('  /' + n + '  ->  ' + f);
  }
} else {
  console.log('');
  console.log('========================================');
  console.log('  ❌ DUPLICATE COMMANDS FOUND!');
  console.log('========================================');
  console.log('');
  for (const d of dups) {
    console.log('🔴 Command Name: "' + d.name + '"');
    console.log('   File 1: src/commands' + d.first);
    console.log('   File 2: src/commands' + d.second);
    console.log('');
  }
  console.log('🛠️  FIX: Delete ONE of the two files shown above.');
  console.log('   (Keep the new file, delete the old/backup one)');
  console.log('');
}
