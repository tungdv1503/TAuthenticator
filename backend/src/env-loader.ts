import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Loads environment variables from the nearest .env file (workspace root or CWD)
 * without overriding variables already set in the shell environment.
 */
export function loadDotEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../../../.env'),
  ];

  const seen = new Set<string>();
  for (const filePath of candidates) {
    if (seen.has(filePath)) continue;
    seen.add(filePath);

    if (existsSync(filePath) && typeof process.loadEnvFile === 'function') {
      try {
        process.loadEnvFile(filePath);
        return;
      } catch {
        // Ignore malformed optional .env and let explicit env vars take over
      }
    }
  }
}
