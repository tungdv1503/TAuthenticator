import { useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeSlash, LockSimple, Play } from '@phosphor-icons/react';
import { useI18n } from '../i18n/i18n-context';

type EndpointId = 'tok' | 'totp-get' | 'generate' | 'batch' | 'verify' | 'parse';

interface EndpointSpec {
  id: EndpointId;
  method: 'GET' | 'POST';
  path: string;
}

const ENDPOINTS: EndpointSpec[] = [
  { id: 'tok', method: 'GET', path: '/tok/:secret' },
  { id: 'totp-get', method: 'GET', path: '/api/totp/:secret' },
  { id: 'generate', method: 'POST', path: '/api/totp/generate' },
  { id: 'batch', method: 'POST', path: '/api/totp/batch' },
  { id: 'verify', method: 'POST', path: '/api/totp/verify' },
  { id: 'parse', method: 'POST', path: '/api/totp/parse' },
];

export function ApiDocsPanel() {
  const { t } = useI18n();
  const [selected, setSelected] = useState<EndpointId>('generate');
  const [authHeaderMode, setAuthHeaderMode] = useState<'bearer' | 'x-api-key'>('bearer');
  const [testToken, setTestToken] = useState('');
  const [revealToken, setRevealToken] = useState(false);
  const [secret, setSecret] = useState('JBSWY3DPEHPK3PXP');
  const [verifyCode, setVerifyCode] = useState('123456');
  const [responseMeta, setResponseMeta] = useState<{
    status: number;
    cacheControl: string | null;
    body: string;
    durationMs: number;
  } | null>(null);
  const [running, setRunning] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3001';
  const cleanSecret = secret.trim() || 'JBSWY3DPEHPK3PXP';

  const requestConfig = useMemo(() => {
    switch (selected) {
      case 'tok':
        return {
          method: 'GET' as const,
          urlPath: `/tok/${encodeURIComponent(cleanSecret)}`,
          body: undefined,
        };
      case 'totp-get':
        return {
          method: 'GET' as const,
          urlPath: `/api/totp/${encodeURIComponent(cleanSecret)}?digits=6&period=30&algorithm=SHA1`,
          body: undefined,
        };
      case 'generate':
        return {
          method: 'POST' as const,
          urlPath: '/api/totp/generate',
          body: { secret: cleanSecret, digits: 6, period: 30, algorithm: 'SHA1' },
        };
      case 'batch':
        return {
          method: 'POST' as const,
          urlPath: '/api/totp/batch',
          body: {
            items: [
              `GitHub | ${cleanSecret}`,
              { label: 'Cloudflare', secret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', digits: 6 },
            ],
          },
        };
      case 'verify':
        return {
          method: 'POST' as const,
          urlPath: '/api/totp/verify',
          body: { secret: cleanSecret, token: verifyCode.trim(), window: 1 },
        };
      case 'parse':
        return {
          method: 'POST' as const,
          urlPath: '/api/totp/parse',
          body: {
            input: `otpauth://totp/GitHub:dev@northwind.dev?secret=${cleanSecret}&issuer=GitHub`,
          },
        };
    }
  }, [selected, cleanSecret, verifyCode]);

  const curlSnippet = useMemo(() => {
    const fullUrl = `${origin}${requestConfig.urlPath}`;
    const tokenDisplay = testToken.trim() || '<YOUR_API_TOKEN>';
    const authFlag =
      authHeaderMode === 'bearer'
        ? `-H "Authorization: Bearer ${tokenDisplay}"`
        : `-H "X-API-Key: ${tokenDisplay}"`;

    if (requestConfig.method === 'GET') {
      return `curl -s "${fullUrl}" \\\n  ${authFlag}`;
    }
    const bodyJson = JSON.stringify(requestConfig.body);
    return `curl -s -X POST "${fullUrl}" \\\n  ${authFlag} \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyJson}'`;
  }, [origin, requestConfig, testToken, authHeaderMode]);

  const handleRun = async () => {
    setRunning(true);
    const start = performance.now();
    try {
      const headers: Record<string, string> = {};
      const cleanedToken = testToken.trim();
      if (cleanedToken) {
        if (authHeaderMode === 'x-api-key') {
          headers['X-API-Key'] = cleanedToken;
        } else {
          headers.Authorization = `Bearer ${cleanedToken}`;
        }
      }
      if (requestConfig.body) {
        headers['Content-Type'] = 'application/json';
      }

      const res = await fetch(requestConfig.urlPath, {
        method: requestConfig.method,
        headers,
        body: requestConfig.body ? JSON.stringify(requestConfig.body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      const durationMs = Math.round(performance.now() - start);
      setResponseMeta({
        status: res.status,
        cacheControl: res.headers.get('cache-control'),
        body: JSON.stringify(json, null, 2),
        durationMs,
      });
    } catch (err) {
      setResponseMeta({
        status: 0,
        cacheControl: null,
        body: JSON.stringify(
          { error: err instanceof Error ? err.message : 'Network error' },
          null,
          2,
        ),
        durationMs: Math.round(performance.now() - start),
      });
    } finally {
      setRunning(false);
    }
  };

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setCopiedCurl(true);
      window.setTimeout(() => setCopiedCurl(false), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-2.5 rounded-[10px] border border-[#EAEAEA] bg-[#E1F3FE]/55 px-4 py-3 text-xs text-[#1F6C9F]">
        <LockSimple weight="bold" className="h-4 w-4 shrink-0" />
        <span>{t.apiDocs.externalOnlyNotice}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Endpoint selector */}
        <div className="space-y-2 lg:col-span-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-[#111111]">{t.apiDocs.sectionTitle}</h2>
            <p className="mt-0.5 text-xs text-[#787774]">{t.apiDocs.sectionSubtitle}</p>
          </div>

          {ENDPOINTS.map((ep) => {
            const isActive = selected === ep.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => {
                  setSelected(ep.id);
                  setResponseMeta(null);
                }}
                className={`block w-full rounded-[10px] border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-[#111111] bg-white'
                    : 'border-[#EAEAEA] bg-white/70 hover:border-[#DCDCDC] hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] ${
                      ep.method === 'GET'
                        ? 'bg-[#E1F3FE] text-[#1F6C9F]'
                        : 'bg-[#EDF3EC] text-[#346538]'
                    }`}
                  >
                    {ep.method}
                  </span>
                  <code className="font-mono text-xs font-medium text-[#111111]">{ep.path}</code>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#787774]">
                  {t.apiDocs.endpoints[ep.id]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Interactive Playground in minimalist Faux-OS Window Chrome */}
        <div className="min-w-0 lg:col-span-7">
          <div className="overflow-hidden rounded-[10px] border border-[#EAEAEA] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#FBFBFA] px-3.5 py-3 sm:px-4">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E0DFDC]" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E0DFDC]" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E0DFDC]" />
                <span className="ml-1.5 truncate font-mono text-[11px] text-[#787774]">
                  {requestConfig.method} {requestConfig.urlPath}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRun}
                disabled={running}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition-transform hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50"
              >
                <Play weight="fill" className="h-3 w-3" />
                {running ? t.apiDocs.running : t.apiDocs.runRequest}
              </button>
            </div>

            <div className="space-y-5 p-4 sm:p-6">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                  {t.apiDocs.apiTokenLabel}
                </span>
                <div className="relative mt-1">
                  <input
                    type={revealToken ? 'text' : 'password'}
                    value={testToken}
                    onChange={(e) => setTestToken(e.target.value)}
                    placeholder={t.apiDocs.apiTokenPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] py-2.5 pr-9 pl-3 font-mono text-[15px] text-[#111111] placeholder:text-[#A8A6A1] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setRevealToken((v) => !v)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#787774] hover:text-[#111111]"
                  >
                    {revealToken ? (
                      <EyeSlash weight="bold" className="h-3.5 w-3.5" />
                    ) : (
                      <Eye weight="bold" className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                    {t.apiDocs.testSecret}
                  </span>
                  <input
                    type="text"
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                    {t.apiDocs.authHeaderStyle}
                  </span>
                  <select
                    value={authHeaderMode}
                    onChange={(e) =>
                      setAuthHeaderMode(e.target.value as 'bearer' | 'x-api-key')
                    }
                    className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
                  >
                    <option value="bearer">Authorization: Bearer</option>
                    <option value="x-api-key">X-API-Key</option>
                  </select>
                </label>

                {selected === 'verify' && (
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                      {t.apiDocs.candidateToken}
                    </span>
                    <input
                      type="text"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      className="mt-1 w-full rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2.5 font-mono text-[15px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:py-2 sm:text-xs"
                    />
                  </label>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                    {t.apiDocs.curlCommand}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[11px] font-medium text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]"
                  >
                    {copiedCurl ? (
                      <>
                        <Check weight="bold" className="h-3 w-3 text-[#346538]" />
                        {t.apiDocs.copied}
                      </>
                    ) : (
                      <>
                        <Copy weight="bold" className="h-3 w-3" />
                        {t.apiDocs.copy}
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-w-full overflow-x-auto rounded-[8px] border border-[#EAEAEA] bg-[#F7F6F3] p-3 font-mono text-[11px] leading-relaxed text-[#111111] sm:p-3.5 sm:text-xs">
                  <code>{curlSnippet}</code>
                </pre>
              </div>

              {requestConfig.body && (
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                    {t.apiDocs.jsonPayload}
                  </span>
                  <pre className="mt-1.5 max-w-full overflow-x-auto rounded-[8px] border border-[#EAEAEA] bg-[#FBFBFA] p-3 font-mono text-[11px] leading-relaxed text-[#111111] sm:p-3.5 sm:text-xs">
                    <code>{JSON.stringify(requestConfig.body, null, 2)}</code>
                  </pre>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#787774]">
                    {t.apiDocs.liveResponse}
                  </span>
                  {responseMeta && (
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                          responseMeta.status >= 200 && responseMeta.status < 300
                            ? 'bg-[#EDF3EC] text-[#346538]'
                            : 'bg-[#FDEBEC] text-[#9F2F2D]'
                        }`}
                      >
                        HTTP {responseMeta.status}
                      </span>
                      <span className="font-mono text-[11px] text-[#787774]">
                        {responseMeta.durationMs}ms
                      </span>
                    </div>
                  )}
                </div>
                <pre className="min-h-[130px] max-w-full overflow-x-auto rounded-[8px] border border-[#EAEAEA] bg-[#FBFBFA] p-3 font-mono text-[11px] leading-relaxed text-[#111111] sm:p-3.5 sm:text-xs">
                  <code>
                    {responseMeta ? responseMeta.body : t.apiDocs.responsePlaceholder}
                  </code>
                </pre>
                {responseMeta?.cacheControl && (
                  <p className="mt-2 font-mono text-[11px] text-[#787774]">
                    Cache-Control: {responseMeta.cacheControl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
