// Analyze the workspace page JSX for parsing issues
const fs = require('fs');
const content = fs.readFileSync('packages/frontend/src/app/workspaces/%5BworkspaceId%5D/page.tsx', 'utf8');

// Replace [workspaceId] with placeholder for analysis
const workable = content.replace(/%5BworkspaceId%5D/g, 'workspaceId');

// Check for specific patterns that could cause JSX parsing issues
const analysis = {
  hasUnmatchedMain: false,
  hasTemplateLiterals: (workable.match(/`/g) || []).length,
  hasConditionalRendering: workable.includes('&& <') || workable.includes('&&'),
  hasMapInJSX: workable.includes('.map('),
  hasFormElements: (workable.match(/<form/gi) || []).length,
  hasUppercaseComponents: (workable.match(/<[A-Z]/g) || []).length,
  mainElement: workable.match(/<main[^>]*>[\s\S]*?<\/main>/),
};

console.log('JSX Analysis:');
console.log('=============');
console.log('Template literal count (backticks):', analysis.hasTemplateLiterals);
console.log('Has conditional rendering (&&):', analysis.hasConditionalRendering);
console.log('Has .map() in JSX:', analysis.hasMapInJSX);
console.log('Has <form> elements:', analysis.hasFormElements);
console.log('Has uppercase components (self-closing):', analysis.hasUppercaseComponents);
console.log('Main element found:', !!analysis.mainElement);

if (analysis.mainElement) {
  console.log('\nMain element content (first 600 chars):');
  console.log(analysis.mainElement[0].substring(0, 600));
}

// Check for common JSX anti-patterns
const issues = [];

// Check for unclosed strings in JSX attributes
const attrMatches = workable.match(/className=[\"'][^\"']*$/m);
if (attrMatches) issues.push('Potentially unclosed className attribute');

if (issues.length > 0) {
  console.log('\nPotential issues:');
  issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));
} else {
  console.log('\nNo obvious JSX attribute issues found.');
}

// Check the ShareDialog import path
const shareDialogMatch = workable.match(/import[\s\S]*?from[\s\S]*?share-dialog/);
if (shareDialogMatch) {
  console.log('\nShareDialog import found, checking path...');
  const pathMatch = shareDialogMatch[0].match(/from[\s"']([^"']+)["']/);
  if (pathMatch) {
    console.log('ShareDialog path:', pathMatch[1]);
  }
}