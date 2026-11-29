/** Tooling layer: installs Git hooks when this directory is a standalone checkout. */
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// The parent workspace may contain this application before Sites creates its repository.
if (existsSync('.git') && !process.env.CI) {
  execFileSync(process.execPath, ['node_modules/husky/bin.js'], {
    stdio: 'inherit',
    timeout: 10_000,
  });
}
