import fs from 'node:fs';
import path from 'node:path';

function hasEslintConfig(pkgDir) {
  const fullDir = path.join(process.cwd(), pkgDir);
  return (
    fs.existsSync(path.join(fullDir, 'eslint.config.mjs')) ||
    fs.existsSync(path.join(fullDir, 'eslint.config.js')) ||
    fs.existsSync(path.join(fullDir, 'eslint.config.cjs'))
  );
}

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
    const lintCmds = [...byPkg.entries()]
      .filter(([pkg]) => hasEslintConfig(pkg))
      .map(([pkg, files]) => `pnpm --dir ${pkg} exec eslint --fix ${files.join(' ')}`);
    return [...lintCmds, `pnpm exec prettier --write ${filenames.join(' ')}`];
  },

  // Format MarkDown, JSON, and CSS
  '**/*.(md|json|css|yaml|yml)': (filenames) => `pnpm exec prettier --write ${filenames.join(' ')}`,
};
