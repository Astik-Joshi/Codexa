// Debug JSX parsing issue - check the exact structure
const fs = require('fs');
const path = require('path');

const pagePath = path.join(process.cwd(), 'packages', 'frontend', 'src', 'app', 'workspaces', '[workspaceId]', 'page.tsx');
const content = fs.readFileSync(pagePath, 'utf8');

// Print the entire return statement area
const returnStart = content.indexOf('return (');
const returnEnd = content.lastIndexOf(')');
if (returnStart !== -1 && returnEnd !== -1) {
  const returnBody = content.substring(returnStart, returnEnd + 1);
  console.log('=== Full return statement ===');
  console.log(returnBody);
  console.log('=== End return statement ===\n');
}

// Specifically check the ShareDialog line
const shareDialogLineMatch = content.match(/^\s*\{\s*openShare\s*&&\s*<ShareDialog/m);
console.log('ShareDialog conditional render match:', shareDialogLineMatch ? 'FOUND' : 'NOT FOUND');

// Check main element closing
const mainCloseMatch = content.match(/<\/main>\s*\)/);
console.log('Main closing + return close match:', mainCloseMatch ? 'FOUND' : 'NOT FOUND');

// Check for any unclosed brackets/parens in the JSX section
const jsxSection = content.substring(returnStart, returnEnd + 1);
const openBrackets = (jsxSection.match(/\[/g) || []).length;
const closeBrackets = (jsxSection.match(/\]/g) || []).length;
console.log('\nBracket balance in JSX section:');
console.log('  Open [ :', openBrackets);
console.log('  Close ] :', closeBrackets);
console.log('  Difference:', openBrackets - closeBrackets);

// Check arrow functions in JSX props
const arrowFuncs = jsxSection.match(/\(\s*=>\s*\)/g);
console.log('\nArrow functions in JSX:');
if (arrowFuncs) {
  arrowFuncs.forEach((af, i) => console.log(`  ${i + 1}. ${af}`));
} else {
  console.log('  None found');
}