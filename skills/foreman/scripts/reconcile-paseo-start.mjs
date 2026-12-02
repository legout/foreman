import { readFileSync } from "node:fs";

const [factory, issue, role, attempt, cwd] = process.argv.slice(2);
const { agents } = JSON.parse(readFileSync(0, "utf8"));
if (!factory || !/^\d+$/.test(issue ?? "") || !role || !attempt || !cwd || !Array.isArray(agents)) {
	console.error("Usage: node reconcile-paseo-start.mjs <owner/repo> <issue> <role> <attempt> <workspace-cwd> < list-agents.json");
	process.exit(2);
}
const matches = agents.filter((a) => a?.cwd === cwd && !a.archivedAt && a.labels?.factory === factory &&
	a.labels.issue === issue && a.labels.role === role && a.labels.attempt === attempt);
if (matches.length !== 1 || typeof matches[0].id !== "string" || !matches[0].id) {
	console.error("Start unresolved: could not prove exactly one matching agent. Do not retry from this result.");
	process.exit(1);
}
console.log(matches[0].id);
