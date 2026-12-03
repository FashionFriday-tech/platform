import path from 'node:path';

export default {
  // Type check TypeScript files
  '**/*.(ts|tsx)': () => 'pnpm turbo run typecheck',

  // Lint and format TypeScript and JavaScript files
  '**/*.(ts|tsx|js|jsx|mjs)': (filenames) => {
    const byPkg = new Map();
    for (const file of filenames) {
      const rel = path.relative(process.cwd(), file).replace(/\\/g, '/');
      const match = rel.match(/^((?:apps|packages)\/[^/]+)\//);
      if (match) {
        const pkg = match[1];
        if (!byPkg.has(pkg)) byPkg.set(pkg, []);
        byPkg.get(pkg).push(file);
      }
    }
    const lintCmds = [...byPkg.entries()].map(
      ([pkg, files]) => `pnpm --dir ${pkg} exec eslint --fix ${files.join(' ')}`,
    );
    return [...lintCmds, `pnpm exec prettier --write ${filenames.join(' ')}`];
  },

  // Format MarkDown, JSON, and CSS
  '**/*.(md|json|css|yaml|yml)': (filenames) => `pnpm exec prettier --write ${filenames.join(' ')}`,
};
