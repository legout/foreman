import assert from "node:assert/strict";
import { test } from "node:test";
import { isQuotaError, nextEntry } from "./model.ts";

test("usage-limit, quota and billing texts match; transient rate limits and unknown errors do not", () => {
	for (const t of [
		"Claude Code API error: Usage limit",
		"Claude Code billing: extra usage required",
		"insufficient_quota",
		"You exceeded your current quota exceeded",
		"Project is out of budget",
		"Monthly usage limit reached",
		"GoUsageLimitError",
		"subscription_sharing_usage_limit_exceeded",
		'{"error":{"code":1308,"message":"limit"}}',
		'{"error":{"code":"1308","message":"limit"}}',
	]) assert.equal(isQuotaError(t), true, t);
	for (const t of ["429 Too Many Requests", "Rate limit exceeded, retry in 2s", "overloaded_error", "ECONNRESET", undefined]) {
		assert.equal(isQuotaError(t), false, String(t));
	}
});

test("chain selection skips the current model and exhausted entries; none left is undefined", () => {
	const chain = [{ model: "a/1" }, { model: "b/2" }, { model: "c/3" }, { model: "d/4" }];
	assert.equal(nextEntry(chain, "a/1", new Set())?.model, "b/2");
	assert.equal(nextEntry(chain, "a/1", new Set(["b/2"]))?.model, "c/3");
	assert.equal(nextEntry(chain, "b/2", new Set(["a/1", "c/3"]))?.model, "d/4");
	assert.equal(nextEntry(chain, "d/4", new Set(["a/1", "b/2", "c/3"])), undefined);
});
