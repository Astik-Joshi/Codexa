// This file analyzes JSX structure - read-only analysis, should work
const fs = require('fs');
const path = require('path');

// Read the workspace page
const pagePath = path.join(process.cwd(), 'packages', 'frontend', 'src', 'app', 'workspaces', '[workspaceId]', 'page.tsx');
const content = fs.readFileSync(pagePath, 'utf8');

// Analyze the JSX
console.log('=== JSX Structure Analysis ===\n');

// Check main element
const mainMatch = content.match(/<main[^>]*>[\s\S]*?<\/main>/);
console.log('1. Main element:', mainMatch ? 'FOUND' : 'NOT FOUND');
if (mainMatch) {
  console.log('   Content length:', mainMatch[0].length);
  console.log('   Starts with <main:', mainMatch[0].startsWith('<main'));
  console.log('   Ends with </main>:', mainMatch[0].endsWith('</main>'));
}

// Check for template literals in JSX
const templateLiterals = content.match(/`/g);
console.log('\n2. Backtick count:', templateLiterals ? templateLiterals.length : 0);

// Check conditional rendering
console.log('\n3. Has conditional rendering (&&):', content.includes('&&'));

// Check .map() usage
console.log('4. Has .map() in JSX:', content.includes('.map('));

// Check form elements
console.log('5. Has <form> elements:', (content.match(/<form/gi) || []).length);

// Check ShareDialog import
const importMatch = content.match(/import[\s\S]*?ShareDialog[\s\S]*?from[\s\S]*?['"]([^'"]+)['"]/);
console.log('\n6. ShareDialog import path:', importMatch ? importMatch[1] : 'NOT FOUND');

// Check ShareDialog usage
const shareDialogMatch = content.match(/<ShareDialog[^>]*>/);
console.log('7. ShareDialog usage:', shareDialogMatch ? 'FOUND' : 'NOT FOUND');

// Check for unmatched braces/parens that could confuse JSX
const openParens = (content.match(/\(/g) || []).length;
const closeParens = (content.match(/\)/g) || []).length;
console.log('\n8. Paren balance:', openParens, 'open vs', closeParens, 'close');

// Check the JSX closing structure
const hasExplicitClose = content.includes('</main>');
console.log('\n9. Has explicit </main> close tag:', hasExplicitClose);

console.log('\n=== End of Analysis ===');