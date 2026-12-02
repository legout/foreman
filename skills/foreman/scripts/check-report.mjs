import { readFileSync } from "node:fs";

const [attempt, sha] = process.argv.slice(2);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const gitSha = /^[0-9a-f]{40}$/;
if (!uuid.test(attempt ?? "") || !gitSha.test(sha ?? "")) {
	console.error("Usage: node check-report.mjs <expected-attempt-uuid> <expected-full-git-sha> < comment.md");
	process.exit(2);
}
const headers = readFileSync(0, "utf8").split(/\r?\n/);
for (const [field, expected] of [["Foreman-Attempt", attempt], ["Foreman-SHA", sha]]) {
	const values = headers.filter((line) => line.startsWith(`${field}:`));
	if (values.length !== 1 || values[0] !== `${field}: ${expected}`) {
		console.error(`Report has missing, ambiguous or mismatched ${field}; do not accept it.`);
		process.exit(1);
	}
}
