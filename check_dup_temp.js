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
    const n = cmd.data.name; 
    const short = file.replace(commandsDir, '').replace(/\\/g, '/'); 
    if (names[n]) dups.push({name: n, first: names[n], second: short}); 
    else names[n] = short; 
  } catch(e) {} 
} 
if (dups.length === 0) { 
  console.log('✅ NO DUPLICATES FOUND! All commands are unique.\n'); 
  console.log('All Commands:'); 
  for (const [n, f] of Object.entries(names).sort()) console.log('  /' + n + ' - + f); 
} else { 
  console.log('❌❌❌ DUPLICATE COMMANDS FOUND ❌❌❌\n'); 
  for (const d of dups) { 
    console.log('🔴 Command: "' + d.name + '"'); 
    console.log('   File 1: ' + d.first); 
    console.log('   File 2: ' + d.second); 
    console.log(''); 
  } 
  console.log('🛠️  FIX: Delete ONE of the two files shown above.'); 
  console.log('   (Keep the newer one, delete the old/backup one)\n'); 
} 
fs.unlinkSync(__filename); 
