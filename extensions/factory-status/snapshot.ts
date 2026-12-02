import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { type View, type Worker, widgetLines } from "./model.ts";

export const STATUS_PLUGIN = "foreman-status";
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
export type StatusTarget = { host: "bb" | "paseo"; id: string };
export type Snapshot = {
	updatedAt: number;
	lines: string[];
	workers: { id: string; label: string; issue: number }[];
	working: number;
	blocked: number;
};

export function statusTarget(env: NodeJS.ProcessEnv): StatusTarget | undefined {
	const id = env.BB_THREAD_ID || env.PASEO_AGENT_ID;
	if (id && idPattern.test(id)) return { id, host: env.BB_THREAD_ID ? "bb" : "paseo" };
}

export function makeSnapshot(view: View, host: Worker["host"], now = Date.now()): Snapshot {
	const workers = view.tasks.flatMap((t) => t.workers).concat(view.others).filter((w) => w.host === host && idPattern.test(w.id));
	return {
		updatedAt: now,
		// Diagnostics can contain host paths. Do not copy raw CLI errors into app surfaces.
		lines: widgetLines({ ...view, notes: view.notes.length ? ["Some status data is unavailable"] : [] }, undefined, now).map((l) => l.slice(0, 360)),
		workers: workers.slice(0, 32).map((w) => ({ id: w.id, label: `#${w.issue} ${w.role} · ${w.status}`, issue: w.issue })),
		working: workers.filter((w) => w.status === "working").length,
		blocked: workers.filter((w) => w.status === "blocked" || w.status === "error").length,
	};
}

const paseoDir = () => join(process.env.XDG_STATE_HOME || join(homedir(), ".local", "state"), "foreman", "status-v1");

export async function publishSnapshot(target: StatusTarget, snapshot: Snapshot | null, bb: (args: string[]) => Promise<string>) {
	if (target.host === "paseo") {
		const dir = paseoDir();
		const path = join(dir, `${target.id}.json`);
		if (!snapshot) { await rm(path, { force: true }); return; }
		await mkdir(dir, { recursive: true, mode: 0o700 });
		const staging = await mkdtemp(join(dir, ".snapshot-"));
		try {
			const temp = join(staging, "view.json");
			await writeFile(temp, JSON.stringify(snapshot), { mode: 0o600 });
			await rename(temp, path);
		} finally { await rm(staging, { recursive: true, force: true }); }
		return;
	}
	const staging = await mkdtemp(join(tmpdir(), "foreman-status-"));
	try {
		const path = join(staging, "view.json");
		await writeFile(path, JSON.stringify({ threadId: target.id, snapshot }), { mode: 0o600 });
		await bb(["plugin", "rpc", "call", STATUS_PLUGIN, "publish", "--input-file", path, "--json"]);
	} finally { await rm(staging, { recursive: true, force: true }); }
}
