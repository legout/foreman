import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import type { z } from "zod";
import { snapshot, snapshots } from "./shared/status.js";

export default function plugin(server: PluginServerContext) {
	server.handle(snapshots, async () => {
		const dir = join(process.env.XDG_STATE_HOME || join(homedir(), ".local", "state"), "foreman", "status-v1");
		const result: Record<string, z.output<typeof snapshot>> = {};
		const entries = await readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
			if (error.code === "ENOENT") return [];
			throw error;
		});
		const now = Date.now();
		for (const entry of entries) {
			if (!entry.isFile() || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}\.json$/.test(entry.name)) continue;
			const path = join(dir, entry.name);
			try {
				const file = await stat(path);
				if (file.size > 64_000 || now - file.mtimeMs > 60_000) continue;
				const data = snapshot.safeParse(JSON.parse(await readFile(path, "utf8")));
				if (data.success) Object.defineProperty(result, entry.name.slice(0, -5), { value: data.data, enumerable: true });
				if (Object.keys(result).length >= 128) break;
			} catch { /* An atomic publisher can remove a snapshot while it is listed. */ }
		}
		return result;
	});
	return () => {};
}
