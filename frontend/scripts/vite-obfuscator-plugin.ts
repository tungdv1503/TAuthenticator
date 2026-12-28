import JavaScriptObfuscator from 'javascript-obfuscator';
import type { Plugin } from 'vite';

/**
 * Production-only Vite plugin that strongly obfuscates application JS chunks
 * while leaving third-party vendor bundles (React, icon runtime) fast and stable.
 */
export function createObfuscatorPlugin(): Plugin {
  return {
    name: 'tauthenticator-js-obfuscator',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      if (process.env.DISABLE_OBFUSCATION === 'true') {
        return;
      }

      for (const item of Object.values(bundle)) {
        if (item.type !== 'chunk' || !item.fileName.endsWith('.js')) {
          continue;
        }

        const moduleIds = Object.keys(item.modules);
        const containsAppSource = moduleIds.some(
          (id) => !id.includes('node_modules') && !id.startsWith('\0'),
        );

        if (!containsAppSource) {
          continue;
        }

        const obfuscated = JavaScriptObfuscator.obfuscate(item.code, {
          compact: true,
          controlFlowFlattening: true,
          controlFlowFlatteningThreshold: 0.45,
          deadCodeInjection: false,
          debugProtection: false,
          disableConsoleOutput: true,
          identifierNamesGenerator: 'hexadecimal',
          log: false,
          numbersToExpressions: true,
          renameGlobals: false,
          selfDefending: false,
          simplify: true,
          splitStrings: true,
          splitStringsChunkLength: 8,
          stringArray: true,
          stringArrayCallsTransform: true,
          stringArrayCallsTransformThreshold: 0.75,
          stringArrayEncoding: ['base64'],
          stringArrayIndexShift: true,
          stringArrayRotate: true,
          stringArrayShuffle: true,
          stringArrayWrappersCount: 2,
          stringArrayWrappersChainedCalls: true,
          stringArrayWrappersParametersMaxCount: 4,
          stringArrayWrappersType: 'function',
          stringArrayThreshold: 0.8,
          target: 'browser',
          transformObjectKeys: true,
          unicodeEscapeSequence: false,
        });

        item.code = obfuscated.getObfuscatedCode();
      }
    },
  };
}
