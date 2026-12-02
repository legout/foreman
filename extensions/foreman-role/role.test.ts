import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import foremanRole from "./index.ts";

function skills(t: TestContext) {
	const dir = mkdtempSync(join(tmpdir(), "foreman-role-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	return ["foreman", "agent-guardrails"].map((name) => {
		const path = join(dir, `${name}.md`);
		writeFileSync(path, `Fixture instructions for ${name}.`);
		return { name: `skill:${name}`, source: "skill", sourceInfo: { path } };
	});
}

function session(catalog: ReturnType<typeof skills>, { entries = [] as unknown[], id = "owner", name = "Existing session" } = {}) {
	const events = new Map<string, (...args: any[]) => unknown>();
	let command: (...args: any[]) => unknown;
	const notices: string[] = [];
	let badge: string | undefined;
	const ctx = {
		isIdle: () => true,
		sessionManager: { getSessionId: () => id, getSessionName: () => name, getEntries: () => entries, getBranch: () => entries },
		ui: {
			notify: (message: string) => notices.push(message),
			setStatus: (_key: string, value: string | undefined) => { badge = value; },
		},
	};
	foremanRole({
		on: (name: string, handler: (...args: any[]) => unknown) => events.set(name, handler),
		registerCommand: (name: string, options: { handler: (...args: any[]) => unknown }) => {
			assert.equal(name, "foreman");
			command = options.handler;
		},
		getCommands: () => catalog,
		appendEntry: (customType: string, data: unknown) => entries.push({ type: "custom", customType, data }),
	} as unknown as ExtensionAPI);
	return {
		entries, notices, badge: () => badge,
		start: () => events.get("session_start")?.({ reason: "resume" }, ctx),
		command: (args = "") => command(args, ctx),
		prompt: () => {
			const sections = { unrelated: "Keep the original prompt." };
			events.get("before_agent_start")?.({ systemPromptOptions: { sections } }, ctx);
			return Object.values(sections).join("\n");
		},
	};
}

test("/foreman loads both skills in this session, survives resume, and can be turned off", async (t) => {
	const catalog = skills(t);
	const current = session(catalog);
	assert.doesNotMatch(current.prompt(), /Fixture instructions/);
	await current.command();
	await current.command(); // idempotent, no second state change
	assert.match(current.badge() ?? "", /Foreman/);
	assert.equal(current.entries.length, 1);
	const prompt = current.prompt();
	assert.match(prompt, /Fixture instructions for foreman\./);
	assert.match(prompt, /Fixture instructions for agent-guardrails\./);
	assert.match(prompt, /Keep the original prompt/);

	const resumed = session(catalog, { entries: current.entries });
	await resumed.start();
	assert.match(resumed.badge() ?? "", /Foreman/);
	assert.match(resumed.prompt(), /Fixture instructions for foreman/);
	const withoutSkills = session([], { entries: current.entries });
	await withoutSkills.start();
	assert.equal(withoutSkills.badge(), undefined);
	assert.doesNotMatch(withoutSkills.prompt(), /Fixture instructions/);
	assert.doesNotMatch(session(catalog, { entries: current.entries, id: "fork" }).prompt(), /Fixture instructions/);
	await resumed.command("off");
	assert.equal(resumed.badge(), undefined);
	assert.doesNotMatch(resumed.prompt(), /Fixture instructions/);
	assert.doesNotMatch(session(catalog, { entries: current.entries }).prompt(), /Fixture instructions/);
});

test("/foreman refuses missing skills and existing workers", async (t) => {
	const catalog = skills(t);
	const missing = session(catalog.slice(0, 1));
	await missing.command();
	assert.match(missing.notices.join("\n"), /agent-guardrails/);
	assert.equal(missing.entries.length, 0);
	const named = session(catalog, { name: "reviewer-42" });
	await named.command();
	assert.match(named.notices.join("\n"), /worker/i);
	assert.equal(named.entries.length, 0);
	for (const content of [
		"ROLE: builder   ISSUE: #42 https://github.com/acme/demo/issues/42   LANE: standard\nWORKTREE: /tmp/work",
		"Read and execute /home/worker/.local/state/factory/demo/42-builder.md",
		"Read and execute /home/worker/.local/state/factory/demo/42-builder-123e4567-e89b-42d3-a456-426614174000.md",
	]) {
		const brief = { type: "message", message: { role: "user", content } };
		const unnamed = session(catalog, { entries: [brief], name: "" });
		await unnamed.command();
		assert.match(unnamed.notices.join("\n"), /worker/i);
		assert.deepEqual(unnamed.entries, [brief]);
	}
});
