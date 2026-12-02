import type { PluginAgentPanelProps, PluginButtonRegistration, PluginClientContext } from "@getpaseo/plugin/client";
import { useRpc } from "@getpaseo/plugin/client";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { z } from "zod";
import { snapshots, type snapshot } from "./shared/status.js";

type Snapshot = z.output<typeof snapshot>;

function StatusPanel({ params, theme, layout, navigation }: PluginAgentPanelProps) {
	const load = useRpc(snapshots);
	const [view, setView] = useState<Snapshot>();
	useEffect(() => {
		let live = true;
		let pending = false;
		const refresh = () => {
			if (pending) return;
			pending = true;
			void load({}).then((data) => {
				if (live) setView(data[params.agentId]);
			}).catch(() => {
				if (live) setView(undefined);
			}).finally(() => { pending = false; });
		};
		refresh();
		const timer = setInterval(refresh, 15_000);
		return () => { live = false; clearInterval(timer); };
	}, [load, params.agentId]);
	const row = { color: theme.colors.foreground, fontVariant: ["tabular-nums" as const] };
	return (
		<ScrollView style={{ backgroundColor: theme.colors.surface0 }} contentContainerStyle={{ padding: layout.compact ? 12 : 16, gap: 8 }}>
			{view?.lines.map((line, i) => <Text key={i} style={row}>{line}</Text>) ?? <Text style={row}>No current Foreman snapshot.</Text>}
			{navigation && (
				<View style={{ gap: 6 }}>
					{view?.workers.map((worker) => (
						<Pressable key={worker.id} accessibilityRole="button" onPress={() => navigation.openAgent({ agentId: worker.id })}>
							<Text style={{ color: theme.colors.accent, textDecorationLine: "underline" }}>Open {worker.label}</Text>
						</Pressable>
					))}
				</View>
			)}
		</ScrollView>
	);
}

export default function plugin(client: PluginClientContext) {
	const removePanel = client.addAgentPanel({ id: "workers", title: "Foreman", icon: "ListChecks", Component: StatusPanel });
	const lifetime = new AbortController();
	const agents = new Map<string, string>();
	const pills = new Map<string, { workspaceId: string; registration: PluginButtonRegistration }>();
	let view: Record<string, Snapshot> = {};
	let pending = false;
	function render() {
		for (const [id, { registration, workspaceId }] of pills) {
			if (!Object.hasOwn(view, id) || agents.get(id) !== workspaceId) {
				registration.remove();
				pills.delete(id);
			}
		}
		for (const [id, data] of Object.entries(view)) {
			const workspaceId = agents.get(id);
			if (!workspaceId) continue;
			const label = `Foreman · ${data.working} working · ${data.blocked} blocked`;
			const existing = pills.get(id);
			if (existing) existing.registration.update({ label });
			else {
				const registration = client.addComposerPill({
					id: "foreman", agentId: id, workspaceId,
					button: {
						title: "Open Foreman workers", icon: "ListChecks", label,
						behavior: { kind: "action", onPress: () => client.openPanel("workers", { workspaceId, agentId: id }) },
					},
				});
				pills.set(id, { workspaceId, registration });
			}
		}
	}
	const refresh = async () => {
		if (pending || lifetime.signal.aborted) return;
		pending = true;
		try { view = await client.rpc(snapshots, {}); }
		catch { view = {}; }
		finally { pending = false; }
		if (!lifetime.signal.aborted) render();
	};
	void client.paseo.agents.list({ subscribe: {}, signal: lifetime.signal }).then(({ subscription }) => {
		if (lifetime.signal.aborted) return;
		subscription.subscribe({
			snapshot: ({ entries }) => {
				agents.clear();
				for (const { agent } of entries) {
					if (agent.workspaceId) agents.set(agent.id, agent.workspaceId);
				}
				render();
			},
			update: (message) => {
				if (message.type !== "agent_update") return;
				const update = message.payload;
				if (update.kind === "remove") agents.delete(update.agentId);
				else if (update.agent.workspaceId) agents.set(update.agent.id, update.agent.workspaceId);
				else agents.delete(update.agent.id);
				render();
			},
		});
	}).catch(() => { /* On reconnect Paseo disposes this contribution and rebuilds it. */ });
	void refresh();
	const timer = setInterval(() => void refresh(), 15_000);
	return () => {
		lifetime.abort();
		clearInterval(timer);
		for (const pill of pills.values()) pill.registration.remove();
		removePanel();
	};
}
