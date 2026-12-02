import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const command = fileURLToPath(new URL("../../skills/foreman/scripts/reconcile-paseo-start.mjs", import.meta.url));
test("recovery correlates a timed-out Paseo start after restart; absent and ambiguous remain unresolved", () => {
	const labels = { factory: "example/project", issue: "42", role: "builder", attempt: "123e4567-e89b-42d3-a456-426614174000" };
	const worker = { id: "agent-011", cwd: "/tmp/42-fix", labels };
	const other = { ...worker, id: "agent-009", labels: { ...labels, attempt: "123e4567-e89b-42d3-a456-426614174001" } };
	const resolve = (agents: unknown[]) => spawnSync(process.execPath, [command, labels.factory, labels.issue, labels.role, labels.attempt, worker.cwd], {
		input: JSON.stringify({ agents }), encoding: "utf8",
	});
	const recovered = resolve([other, worker]);
	assert.equal(recovered.status, 0, recovered.stderr);
	assert.equal(recovered.stdout.trim(), "agent-011");
	assert.notEqual(resolve([other]).status, 0);
	assert.notEqual(resolve([worker, { ...worker, id: "agent-012" }]).status, 0);
});
