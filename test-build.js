// Simple test to verify JSX structure
const fs = require('fs');
const content = fs.readFileSync('packages/frontend/src/app/workspaces/[workspaceId]/page.tsx', 'utf8');

// Check for common JSX issues
const checks = [
  { name: 'Closing main tag', pattern: /<main[^>]*>[\s\S]*?<\/main>/ },
  { name: 'Unclosed tags', pattern: /<main[^>]*>(?!<\/main>)/ },
  { name: 'Template literals in JSX', pattern: /`[\s\S]*?`/ },
  { name: 'Form inside main', pattern: /<form[\s\S]*?<\/form>/ },
  { name: 'Link components', pattern: /<Link[\s\S]*?<\/Link>/g },
  { name: 'Map in JSX', pattern: /\.\.map\(/ },
];

checks.forEach(check => {
  const found = check.pattern.test(content);
  console.log(`${check.name}: ${found ? 'FOUND' : 'NOT FOUND'}`);
});

// Print main element area
const mainMatch = content.match(/<main[^>]*>[\s\S]*?<\/main>/);
if (mainMatch) {
  console.log('\nMain element content:');
  console.log(mainMatch[0].substring(0, 500));
}