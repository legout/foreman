import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { roleState, workerRole } from "../foreman-role/index.ts";
import { isQuotaError, nextEntry, type ChainEntry } from "./model.ts";

const PROFILES = fileURLToPath(new URL("../../skills/foreman/profiles/", import.meta.url));

/** Role of a Foreman session (worker, or the active Foreman), plus its chain; undefined outside Foreman sessions. */
function chainFor(ctx: ExtensionContext): ChainEntry[] | undefined {
	const role = workerRole(ctx) ?? (roleState(ctx) ? "foreman" : undefined);
	const marker = join(ctx.cwd, ".foreman", "profile");
	if (!role || !existsSync(marker)) return;
	try {
		const name = readFileSync(marker, "utf8").trim() || "mixed";
		const local = join(ctx.cwd, ".foreman", `${name}.json`);
		const profile = JSON.parse(readFileSync(existsSync(local) ? local : join(PROFILES, `${name}.json`), "utf8"));
		return profile.roles?.[role];
	} catch {
		return;
	}
}

export default function quotaFallback(pi: ExtensionAPI) {
	const exhausted = new Set<string>();

	pi.on("agent_before_settle", async (event, ctx) => {
		if (event.outcome !== "error") return;
		const failed = ctx.sessionManager.getBranch().findLast((e) => e.type === "message");
		if (failed?.type !== "message" || failed.message.role !== "assistant" || failed.message.stopReason !== "error") return;
		if (!isQuotaError(failed.message.errorMessage)) return;
		const chain = chainFor(ctx);
		if (!chain) return;

		const from = `${failed.message.provider}/${failed.message.model}`;
		exhausted.add(from);
		// Entries without a registry model or auth are skipped for this attempt only.
		const tried = new Set(exhausted);
		let to: ChainEntry | undefined;
		for (let e = nextEntry(chain, from, tried); e && !to; e = nextEntry(chain, from, tried)) {
			tried.add(e.model);
			const [provider, ...id] = e.model.split("/");
			const model = ctx.modelRegistry.find(provider, id.join("/"));
			if (model && (await pi.setModel(model).catch(() => false))) to = e;
		}
		if (!to) {
			ctx.ui.notify(`Foreman: ${from} hit its usage limit and no profile fallback is left.`, "error");
			return;
		}
		if (to.thinking) pi.setThinkingLevel(to.thinking as Parameters<typeof pi.setThinkingLevel>[0]);
		return {
			entries: [
				...event.entries,
				{ type: "context_edit", targetId: failed.id, replacement: null },
				{
					type: "custom_message",
					customType: "foreman-quota-fallback",
					content: `Model ${from} hit its usage limit. Continue the task on ${to.model}; name this fallback in your report.`,
					display: true,
				},
			],
			continue: true,
		};
	});
}
