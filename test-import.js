// Analyze import paths for JSX parsing issues
const fs = require('fs');
const content = fs.readFileSync('packages/frontend/src/app/workspaces/%5BworkspaceId%5D/page.tsx', 'utf8');
const workable = content.replace(/%5BworkspaceId%5D/g, 'workspaceId');

// Find the ShareDialog import
const importMatch = workable.match(/import[\s\S]*?ShareDialog[\s\S]*?from[\s\S]*?"/);
if (importMatch) {
  console.log('ShareDialog import line:');
  console.log(importMatch[0]);
  const fromMatch = importMatch[0].match(/from[\s"']([^"']+)["']/);
  if (fromMatch) {
    console.log('\nImport path:', fromMatch[1]);
    console.log('Path contains brackets:', fromMatch[1].includes('['));
  }
}

// Also check all import paths
const allImports = workable.match(/from["'][^"']+["']/g);
console.log('\nAll import paths:');
if (allImports) {
  allImports.forEach((imp, i) => {
    console.log(`${i + 1}. ${imp}`);
  });
}

// Check for the ShareDialog usage
const shareDialogUsage = workable.match(/<ShareDialog[^>]*>/);
if (shareDialogUsage) {
  console.log('\nShareDialog usage:');
  console.log(shareDialogUsage[0]);
}