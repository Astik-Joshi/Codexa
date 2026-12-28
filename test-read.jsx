// Read and display the workspace page content
const fs = require('fs');
const path = require('path');

const pagePath = path.join(process.cwd(), 'packages', 'frontend', 'src', 'app', 'workspaces', '[workspaceId]', 'page.tsx');
const content = fs.readFileSync(pagePath, 'utf8');

// Print lines around the main element and ShareDialog
const lines = content.split('\n');
console.log('=== Workspace Page Content (lines 48-128) ===\n');

for (let i = 47; i < Math.min(lines.length, 130); i++) {
  console.log((i + 1) + ': ' + lines[i]);
}