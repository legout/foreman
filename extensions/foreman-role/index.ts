import { readFileSync } from "node:fs";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { workerName } from "../factory-status/model.ts";

const KEY = "foreman-role";
const SKILLS = ["foreman", "agent-guardrails"];
const OFF = "Foreman role is off. Do not act on prior factory runs or worker notifications without a new owner instruction. Explicit factory commands still work.";

export function roleState(ctx: ExtensionContext): boolean | undefined {
	const id = ctx.sessionManager.getSessionId();
	for (const entry of ctx.sessionManager.getBranch().slice().reverse()) {
		if (entry.type !== "custom" || entry.customType !== KEY) continue;
		const data = entry.data;
		if (data && typeof data === "object" && "sessionId" in data && data.sessionId === id && "active" in data) {
			return data.active === true;
		}
	}
}

export function workerRole(ctx: ExtensionContext): string | undefined {
	const named = workerName(ctx.sessionManager.getSessionName());
	if (named) return named.role;
	// Host titles don't always reach Pi; the kickoff brief does.
	const kickoff = ctx.sessionManager.getEntries().find((e) => e.type === "message" && e.message.role === "user");
	if (kickoff?.type !== "message" || kickoff.message.role !== "user") return;
	const content = kickoff.message.content;
	const text = typeof content === "string" ? content : content.flatMap((c) => c.type === "text" ? [c.text] : []).join("\n");
	const inline = /^ROLE: ([\w-]+)\s+ISSUE: #(\d+) [^\n]+ LANE: /m.exec(text);
	const path = /^Read and execute [^\n]*\/factory\/[^/\n]+\/(\d+)-([a-z]+(?:-[a-z]+)*)(?:-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})?\.md\s*$/m.exec(text);
	return (inline && workerName(`${inline[1]}-${inline[2]}`)?.role) || (path && workerName(`${path[2]}-${path[1]}`)?.role) || undefined;
}

export const isWorker = (ctx: ExtensionContext): boolean => workerRole(ctx) !== undefined;

export default function foremanRole(pi: ExtensionAPI) {
	function instructions(ctx: ExtensionContext): string {
		if (isWorker(ctx)) throw new Error("factory workers cannot activate the Foreman role.");
		const catalog = pi.getCommands();
		const skills = SKILLS.map((name) => {
			const skill = catalog.find((c) => c.source === "skill" && c.name === `skill:${name}`);
			if (!skill) throw new Error(`missing skill ${name}; install or enable it, then reload Pi.`);
			const path = skill.sourceInfo.path;
			try {
				return `Skill ${name} (${path}):\n${readFileSync(path, "utf8")}`;
			} catch {
				throw new Error(`cannot read skill ${name} at ${path}.`);
			}
		});
		return [
			"You are the Foreman for this session, not a writing worker. Follow the skills below and the project's AGENTS.md.",
			"Role activation alone does not start or resume factory work, change the scope, or grant permission. Wait for an explicit owner request such as /factory-run before acting on a backlog or worker reports.",
			...skills,
		].join("\n\n");
	}

	function load(ctx: ExtensionContext): string | undefined {
		try {
			return instructions(ctx);
		} catch (error) {
			ctx.ui.notify(`Foreman: ${(error as Error).message}`, "error");
		}
	}

	function status(ctx: ExtensionContext, active: boolean) {
		ctx.ui.setStatus(KEY, active ? "Foreman: active" : undefined);
	}

	function restore(ctx: ExtensionContext) {
		status(ctx, roleState(ctx) === true && !!load(ctx));
	}

	pi.on("session_start", (_event, ctx) => restore(ctx));
	pi.on("session_tree", (_event, ctx) => restore(ctx));

	pi.registerCommand("foreman", {
		description: "Activate the Foreman role for this session; use /foreman off to deactivate",
		handler: async (args, ctx) => {
			const option = args.trim();
			if (option !== "" && option !== "off") return ctx.ui.notify("Usage: /foreman [off]", "warning");
			if (!ctx.isIdle()) return ctx.ui.notify("Wait for the current turn to finish before changing the Foreman role.", "warning");
			const active = option !== "off";
			if (active && !load(ctx)) return;
			if (active !== (roleState(ctx) ?? false)) {
				pi.appendEntry(KEY, { sessionId: ctx.sessionManager.getSessionId(), active });
			}
			status(ctx, active);
			ctx.ui.notify(active ? "Foreman: active. Use /factory-run to start work." : "Foreman: off. Workers were not stopped.", "info");
		},
	});

	pi.on("before_agent_start", (event, ctx) => {
		const active = roleState(ctx);
		if (active === undefined) return;
		const section = active ? load(ctx) : undefined;
		if (active) status(ctx, !!section);
		event.systemPromptOptions.sections.foreman_role = section ?? OFF;
	});
}
