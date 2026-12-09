import {
	definePluginApp,
	experimental_CollapsibleStackCard as StackCard,
	useBbNavigate,
	useComposer,
	useRealtime,
	useRpc,
	useSdk,
} from "@get-bb/plugin-sdk/app";
import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import type { rpcContract } from "./server.ts";

type Snapshot = z.output<typeof rpcContract.read.output>;

function ForemanCard({ threadId }: { threadId: string }) {
	const { call } = useRpc<typeof rpcContract>();
	const sdk = useSdk();
	const navigation = useBbNavigate();
	const [view, setView] = useState<Snapshot>(null);
	const [message, setMessage] = useState("");
	const refresh = useRef<() => void>(() => {});
	useRealtime("foreman-view-changed", (changedId) => {
		if (changedId === threadId) refresh.current();
	});
	useEffect(() => {
		let live = true;
		let pending = false;
		refresh.current = () => {
			if (!live || pending) return;
			pending = true;
			void call("read", { threadId }).then((view) => {
				if (live) setView(view);
			}).catch(() => {
				if (live) setView(null);
			}).finally(() => { pending = false; });
		};
		refresh.current();
		const interval = setInterval(() => refresh.current(), 15_000);
		return () => { live = false; clearInterval(interval); };
	}, [call, threadId]);
	if (!view) return null;
	async function inspect(id: string) {
		setMessage("");
		try {
			const children = await sdk.threads.list({ parentThreadId: threadId, threadIds: [id], limit: 1 });
			if (!children.some((child) => child.id === id)) return setMessage("This worker is no longer available.");
			navigation.toThread(id);
		} catch { setMessage("Could not verify the selected worker."); }
	}
	return (
		<StackCard label="Foreman" title={`Foreman · ${view.working} working · ${view.blocked} blocked`} icon="ListChecks" isActive={view.working > 0}>
			<ul style={{ margin: 0, paddingInlineStart: "1.25rem", overflowWrap: "anywhere" }}>
				{view.lines.map((line, i) => <li key={i}>{line}</li>)}
			</ul>
			{view.workers.map((worker) => (
				<button key={worker.id} type="button" onClick={() => void inspect(worker.id)} style={{ margin: "0.25rem", textDecoration: "underline" }}>
					Open {worker.label}
				</button>
			))}
			{message && <p role="status">{message}</p>}
		</StackCard>
	);
}

function Banner() {
	const { scope } = useComposer();
	return scope.kind === "thread" ? <ForemanCard key={scope.threadId} threadId={scope.threadId} /> : null;
}

export default definePluginApp((app) => {
	app.composer.customize({ id: "foreman", scopes: ["thread"], banners: [{ id: "status", chrome: "bare", component: Banner }] });
});
