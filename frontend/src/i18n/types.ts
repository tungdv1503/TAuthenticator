export type Locale = 'en' | 'vi';

export interface TranslationDictionary {
  meta: {
    pageTitle: string;
  };
  header: {
    statelessBadge: string;
    tabs: {
      generator: string;
      saved: string;
      verify: string;
      api: string;
    };
    tokenStatus: {
      active: string;
      invalid: string;
      set: string;
      tooltip: string;
    };
    languageLabel: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    descriptionBeforeCode: string;
    descriptionMiddle: string;
    descriptionAfterCode: string;
  };
  footer: {
    left: string;
    right: string;
  };
  tokenBar: {
    title: string;
    descriptionBeforeCode: string;
    descriptionMiddle: string;
    descriptionAfterCode: string;
    removeToken: string;
    hideToken: string;
    showToken: string;
    checking: string;
    verifyAndConnect: string;
    verifiedSuccess: string;
    invalidDefault: string;
    savedRejected: string;
  };
  generator: {
    inputTitle: string;
    inputHintBefore: string;
    inputHintOr: string;
    revealSecrets: string;
    maskSecrets: string;
    loadDemo: string;
    options: string;
    clear: string;
    digits: string;
    digitsOption: (n: number) => string;
    period: string;
    periodOption: (sec: number) => string;
    hash: string;
    privacyNoteBefore: string;
    privacyNoteAfter: string;
    outputTitle: string;
    sync: string;
    syncTooltip: string;
    copyAll: string;
    copiedAll: string;
    emptyTitle: string;
    emptyDescriptionBefore: string;
    emptyDescriptionAfter: string;
    trySample: string;
    fallbackSecret: (index: number) => string;
    fallbackAccount: (index: number) => string;
    fallbackLine: (index: number) => string;
  };
  otpCard: {
    clickToCopy: string;
    copy: string;
    copied: string;
    savedTooltip: string;
    saveTooltip: string;
    deleteTooltip: string;
    removeItemTooltip: string;
    countdownTooltip: (remaining: number, period: number) => string;
  };
  savedVault: {
    bannerBefore: string;
    bannerAfter: string;
    importJson: string;
    exportJson: string;
    importInvalidFormat: string;
    importSuccess: (count: number) => string;
    importParseError: string;
    labelField: string;
    labelPlaceholder: string;
    secretField: string;
    saveButton: string;
    searchPlaceholder: string;
    clearAll: string;
    emptyTitle: string;
    emptySubtitle: string;
    defaultAccountName: string;
    importedAccountName: string;
    fallbackSaved: (index: number) => string;
  };
  verifier: {
    title: string;
    descriptionBefore: string;
    secretField: string;
    codeField: string;
    driftField: string;
    driftExact: string;
    driftRecommended: string;
    driftSteps: (n: number) => string;
    digits: string;
    period: string;
    hash: string;
    verifyButton: string;
    verifying: string;
    validTitle: string;
    invalidTitle: string;
    deltaCurrent: string;
    deltaAdjacent: (delta: string) => string;
    invalidDetail: string;
    requestFailed: string;
  };
  apiDocs: {
    sectionTitle: string;
    sectionSubtitle: string;
    runRequest: string;
    running: string;
    testSecret: string;
    authHeaderStyle: string;
    candidateToken: string;
    curlCommand: string;
    copy: string;
    copied: string;
    jsonPayload: string;
    liveResponse: string;
    responsePlaceholder: string;
    endpoints: {
      tok: string;
      'totp-get': string;
      generate: string;
      batch: string;
      verify: string;
      parse: string;
    };
  };
  errors: Record<string, string>;
}
