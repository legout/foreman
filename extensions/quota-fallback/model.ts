export type ChainEntry = { model: string; thinking?: string };

const QUOTA = [
	/usage[ _]?limit/i, // Claude Code API error: Usage limit; GoUsageLimitError; subscription_sharing_usage_limit_exceeded
	/claude code billing/i,
	/insufficient_quota/i,
	/quota (exceeded|exhausted)/i,
	/out of budget/i,
	/"code"\s*:\s*1308\b/, // Z.ai
];

/** Plain 429 / rate-limit texts are retried by Pi and must not match. */
export const isQuotaError = (message: unknown): boolean => typeof message === "string" && QUOTA.some((re) => re.test(message));

/** First chain entry that is neither the current model nor already exhausted, skipping those `usable` rejects. */
export function nextEntry(chain: ChainEntry[], current: string | undefined, exhausted: Set<string>, usable: (e: ChainEntry) => boolean = () => true): ChainEntry | undefined {
	return chain.find((e) => e.model !== current && !exhausted.has(e.model) && usable(e));
}
