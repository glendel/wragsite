const args = process.argv.slice(2);

if (args.length === 0 || (args.length === 1 && args[0] === '--help')) {
  console.log(`Wragsite Builder Foundation

Usage: npm run help

This foundation defines the framework and website ownership boundaries.
The website validation and publishing commands are not implemented yet.

Start with AGENTS.md, docs/architecture.md, and docs/roadmap.md.`);
} else {
  console.error(`Unsupported arguments: ${args.join(' ')}. Use --help.`);
  process.exitCode = 1;
}
