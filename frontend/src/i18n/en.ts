import type { TranslationDictionary } from "./types";

export const en: TranslationDictionary = {
  meta: {
    pageTitle: "TAuthenticator — Stateless 2FA TOTP & REST API",
  },
  header: {
    statelessBadge: "Stateless · No DB",
    tabs: {
      generator: "Generator",
      saved: "Saved Local",
      verify: "Verify",
      api: "REST API",
    },
    cooldownBadge: (seconds) => `Wait ${seconds}s`,
    cooldownTooltip: (seconds) =>
      `Anti-spam limit: next Web UI request available in ${seconds}s`,
    languageLabel: "Switch language",
  },
  hero: {
    eyebrow: "RFC 6238 TOTP · Zero Database · 15s Web Cooldown",
    title: "Generate 2FA authentication codes over Web UI & REST API.",
    descriptionBeforeCode:
      "Use the Web UI directly without a token, or integrate external systems via",
    descriptionMiddle: "with your",
    descriptionAfterCode: "(no 15s web cooldown).",
  },
  footer: {
    left: "TAuthenticator — Stateless TOTP engine powered by Node.js crypto.",
    right: "SHA-1 · SHA-256 · SHA-512",
  },
  generator: {
    inputTitle: "2FA Secret Keys",
    inputHintBefore: "One per line: Base32 key,",
    inputHintOr: "or",
    revealSecrets: "Reveal secrets",
    maskSecrets: "Mask secrets on screen",
    generateButton: "Generate Codes",
    generating: "Generating...",
    waitCooldown: (sec) => `Wait ${sec}s`,
    loadDemo: "Load Demo",
    options: "Options",
    clear: "Clear",
    digits: "Digits",
    digitsOption: (n) => `${n} digits`,
    period: "Period",
    periodOption: (sec) => `${sec} sec`,
    hash: "Hash",
    privacyNoteBefore: "No API token required on the Web UI. Protected by",
    privacyNoteAfter: (sec) =>
      `and a ${sec}-second cooldown between web requests to prevent spam.`,
    outputTitle: "Live Authentication Codes",
    sync: "Sync",
    syncTooltip: "Refresh codes from server",
    copyAll: "Copy All",
    copiedAll: "Copied All",
    emptyTitle: "Paste a 2FA secret to begin",
    emptyDescriptionBefore:
      "Supports standard Base32 keys, bulk multi-line lists, and full",
    emptyDescriptionAfter:
      'URIs. Click "Generate Codes" (or Ctrl+Enter) to fetch live codes.',
    pendingChangesHint:
      'Press "Generate Codes" to compute OTPs for your current input.',
    trySample: "Try with sample secrets",
    fallbackSecret: (i) => `Secret #${i}`,
    fallbackAccount: (i) => `Account #${i}`,
    fallbackLine: (i) => `Line ${i}`,
  },
  otpCard: {
    clickToCopy: "Click to copy OTP code",
    copy: "Copy",
    copied: "Copied",
    savedTooltip: "Saved in browser storage",
    saveTooltip: "Save to browser localStorage",
    deleteTooltip: "Remove from local browser storage",
    removeItemTooltip: "Remove item",
    countdownTooltip: (remaining, period) =>
      `${remaining}s remaining in ${period}s window`,
  },
  savedVault: {
    bannerBefore: "Browser-only storage (",
    bannerAfter:
      "). Data stays on this device and is never written to any server database.",
    importJson: "Import JSON",
    exportJson: "Export JSON",
    importInvalidFormat:
      "Invalid JSON format: expected an array of { label, input }.",
    importSuccess: (count) =>
      `Imported ${count} account(s) into browser storage.`,
    importParseError: "Failed to parse JSON backup file.",
    labelField: "Account Label",
    labelPlaceholder: "e.g. GitHub Work",
    secretField: "Base32 Secret or otpauth:// URI",
    saveButton: "Save",
    searchPlaceholder: "Filter saved accounts...",
    refreshCodes: "Refresh Codes",
    waitCooldown: (sec) => `Wait ${sec}s`,
    clearAll: "Clear All Local",
    emptyTitle: "No saved browser entries",
    emptySubtitle:
      "Add a 2FA secret above or bookmark any generated card from the Generator tab.",
    notLoadedYet:
      'Click "Refresh Codes" once the cooldown finishes to load your saved codes.',
    defaultAccountName: "Untitled Account",
    importedAccountName: "Imported",
    fallbackSaved: (i) => `Saved #${i}`,
  },
  verifier: {
    title: "Verify TOTP Code",
    descriptionBefore:
      "Checks a user-supplied code against a Base32 secret using timing-safe comparison (no token required on Web UI, 15s anti-spam cooldown applies).",
    secretField: "Secret Key or otpauth:// URI",
    codeField: "OTP Code to Check",
    driftField: "Clock Drift Window",
    driftExact: "Exact step only (±0)",
    driftRecommended: "±1 step (recommended)",
    driftSteps: (n) => `±${n} steps`,
    digits: "Digits",
    period: "Period",
    hash: "Hash",
    verifyButton: "Verify Code",
    verifying: "Verifying...",
    waitCooldown: (sec) => `Wait ${sec}s`,
    validTitle: "Valid authentication code",
    invalidTitle: "Invalid authentication code",
    deltaCurrent: "Matched current time window (delta 0).",
    deltaAdjacent: (delta) => `Matched adjacent time window (delta ${delta}).`,
    invalidDetail:
      "Code does not match any step within the selected drift window.",
    requestFailed: "Verification request failed.",
  },
  apiDocs: {
    sectionTitle: "External Integration API",
    sectionSubtitle:
      "These endpoints are for external systems and strictly require your API_TOKEN (no 15s web cooldown).",
    externalOnlyNotice:
      "API Token is only required for direct API integration (/api/totp/* and /tok/*), not for the Web UI.",
    runRequest: "Run Request",
    running: "Running...",
    apiTokenLabel: "API Token (for playground testing)",
    apiTokenPlaceholder: "Paste API_TOKEN from .env (leave empty to test 401)",
    testSecret: "Test Secret",
    authHeaderStyle: "Auth Header Style",
    candidateToken: "Candidate Token",
    curlCommand: "cURL Command",
    copy: "Copy",
    copied: "Copied",
    jsonPayload: "JSON Payload",
    liveResponse: "Live Response",
    responsePlaceholder:
      '// Click "Run Request" to execute against the external API',
    endpoints: {
      tok: "Quick GET endpoint returning the current OTP token and remaining seconds.",
      "totp-get":
        "RESTful GET endpoint with optional ?digits, ?period, and ?algorithm query params.",
      generate:
        "Generate OTP from a secret or otpauth:// URI in JSON body (keeps secret out of URL).",
      batch:
        "Generate up to 100 OTP codes in one call with per-item error isolation.",
      verify:
        "Timing-safe verification of a candidate token with configurable drift window.",
      parse:
        "Validate and inspect an otpauth:// URI or labeled secret without returning raw secret.",
    },
  },
  errors: {
    UNAUTHORIZED:
      "Unauthorized (401). External API endpoints require a valid API_TOKEN.",
    AUTH_NOT_CONFIGURED:
      "API token is not configured on the server. Set API_TOKEN in .env.",
    WEB_COOLDOWN:
      "Please wait 15 seconds between Web UI requests to prevent spam.",
    WEB_ORIGIN_ONLY:
      "This endpoint is reserved for the Web UI. Use /api/totp/* with API_TOKEN.",
    INVALID_SECRET: "Invalid Base32 secret key or malformed otpauth:// URI.",
    INVALID_OPTION:
      "Invalid TOTP parameter (digits, period, algorithm, or window).",
    MISSING_TOKEN: "Please enter an OTP code to verify.",
    RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  },
};
