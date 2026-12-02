import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";

const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/);
const snapshot = z.object({
	updatedAt: z.number(),
	lines: z.array(z.string().max(360)).max(8),
	workers: z.array(z.object({ id, label: z.string().max(120), issue: z.number().int().positive() })).max(32),
	working: z.number().int().nonnegative(),
	blocked: z.number().int().nonnegative(),
}).nullable();
const thread = z.object({ threadId: id }).strict();
export const rpcContract = defineRpcContract({
	read: { input: thread, output: snapshot },
	publish: { input: thread.extend({ snapshot }), output: z.null() },
});

export default function plugin(bb: BbPluginApi) {
	const entries = new Map<string, { snapshot: NonNullable<z.infer<typeof snapshot>>; expires: number }>();
	bb.rpc.register(rpcContract, {
		read({ threadId }) {
			const entry = entries.get(threadId);
			return entry && entry.expires > Date.now() ? entry.snapshot : null;
		},
		publish({ threadId, snapshot }) {
			const now = Date.now();
			for (const [id, entry] of entries) if (entry.expires <= now) entries.delete(id);
			if (snapshot === null) entries.delete(threadId);
			else if (entries.has(threadId) || entries.size < 128) entries.set(threadId, { snapshot, expires: now + 60_000 });
			bb.realtime.publish("foreman-view-changed", threadId);
			return null;
		},
	});
}
