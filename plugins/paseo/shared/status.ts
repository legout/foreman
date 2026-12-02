import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const snapshot = z.object({
	updatedAt: z.number(),
	lines: z.array(z.string().max(360)).max(8),
	workers: z.array(z.object({ id: z.string(), label: z.string().max(120), issue: z.number().int().positive() })).max(32),
	working: z.number().int().nonnegative(),
	blocked: z.number().int().nonnegative(),
});
export const snapshots = defineRpc({
	name: "foreman.snapshots",
	input: z.object({}).strict(),
	output: z.record(z.string(), snapshot),
});
