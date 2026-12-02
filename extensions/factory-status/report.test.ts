import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const checker = fileURLToPath(new URL("../../skills/foreman/scripts/check-report.mjs", import.meta.url));
const attempt = "123e4567-e89b-42d3-a456-426614174000";
const sha = "a".repeat(40);
const report = `Foreman-Attempt: ${attempt}\nForeman-SHA: ${sha}\n\npass\n`;
const check = (input: string) => spawnSync(process.execPath, [checker, attempt, sha], { input, encoding: "utf8" }).status;

test("a review from the wrong worker attempt or commit cannot pass the current gate", () => {
	assert.equal(check(report), 0);
	assert.notEqual(check(report.replace(attempt, "123e4567-e89b-42d3-a456-426614174001")), 0);
	assert.notEqual(check(report.replace(sha, "b".repeat(40))), 0);
	assert.notEqual(check(`${report}Foreman-SHA: ${sha}\n`), 0);
});
