import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { loadDotEnv } from './env-loader.js';

async function main() {
  loadDotEnv();
  const config = loadConfig();
  const app = await buildApp({ config });

  try {
    const address = await app.listen({
      port: config.port,
      host: config.host,
    });
    const authStatus =
      config.apiTokens.length > 0
        ? `token auth enabled (${config.apiTokens.length} active token${config.apiTokens.length > 1 ? 's' : ''})`
        : config.allowUnauthenticated
          ? 'unauthenticated mode (ALLOW_UNAUTHENTICATED=true)'
          : 'BLOCKED — set API_TOKEN in .env to enable API calls';

    console.log(
      `TAuthenticator API listening at ${address} (external: ${authStatus}; web cooldown: ${config.webCooldownSeconds}s)`,
    );
  } catch (error) {
    console.error('Failed to start TAuthenticator server:', error);
    process.exit(1);
  }
}

void main();
