import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";

function fixture(t: TestContext) {
	const root = mkdtempSync(join(tmpdir(), "foreman-setup-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const bin = join(root, "bin");
	const log = join(root, "calls");
	mkdirSync(bin);
	copyFileSync(new URL("../setup.sh", import.meta.url), join(root, "setup.sh"));
	writeFileSync(join(root, "doctor.sh"), '#!/bin/sh\nprintf "doctor %s\\n" "$*" >> "$CALLS"\n', { mode: 0o700 });
	for (const tool of ["gh", "git", "npx", "pi", "npm", "bb", "paseo"]) {
		writeFileSync(join(bin, tool), `#!/bin/sh
printf '%s %s\n' '${tool}' "$*" >> "$CALLS"
case '${tool}':"$1":"$2" in
bb:plugin:list) printf '%s\n' "$BB_PLUGINS" ;;
paseo:plugin:ls) printf '%s\n' "$PASEO_PLUGINS" ;;
esac
`, { mode: 0o700 });
	}
	return {
		root,
		run(args: string[], state: Record<string, string> = {}) {
			writeFileSync(log, "");
			const result = spawnSync("bash", [join(root, "setup.sh"), ...args], {
				encoding: "utf8",
				env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, CALLS: log, BB_PLUGINS: '{"plugins":[]}', PASEO_PLUGINS: "[]", ...state },
			});
			return { ...result, calls: readFileSync(log, "utf8").split("\n") };
		},
	};
}

test("setup installs only explicitly selected companion plugins and preserves --agents", (t) => {
	const { root, run } = fixture(t);
	const plain = run([]);
	assert.equal(plain.status, 0, plain.stderr);
	assert(plain.calls.every((call) => !/^(?:npm|bb|paseo) /.test(call)));

	const selected = run(["--agents", "pi,claude-code", "--plugins", "bb,paseo"]);
	assert.equal(selected.status, 0, selected.stderr);
	assert(selected.calls.includes("doctor pi,claude-code"));
	for (const host of ["bb", "paseo"]) {
		assert(selected.calls.some((call) => call.startsWith(`npm --prefix ${root}/plugins/${host} install `)));
	}
	assert(selected.calls.includes(`bb plugin install --yes path:${root}/plugins/bb`));
	assert(selected.calls.includes(`paseo plugin install ${root}/plugins/paseo`));

	const typo = run(["--plugins", "typo"]);
	assert.notEqual(typo.status, 0);
	assert.deepEqual(typo.calls, [""]);
});

test("setup reloads its local installs and refuses to replace a different source", (t) => {
	const { root, run } = fixture(t);
	const local = run(["--plugins", "bb,paseo"], {
		BB_PLUGINS: JSON.stringify({ plugins: [{ id: "foreman-status", rootDir: `${root}/plugins/bb`, enabled: true }] }),
		PASEO_PLUGINS: JSON.stringify([{ id: "foreman-status", path: `${root}/plugins/paseo`, enabled: true }]),
	});
	assert.equal(local.status, 0, local.stderr);
	assert(local.calls.includes("bb plugin reload foreman-status"));
	assert(local.calls.includes("paseo plugin reload foreman-status"));
	assert(local.calls.every((call) => !/^(?:bb|paseo) plugin install/.test(call)));

	const other = run(["--plugins", "paseo"], {
		PASEO_PLUGINS: JSON.stringify([{ id: "foreman-status", path: "/another/source", enabled: true }]),
	});
	assert.notEqual(other.status, 0);
	assert.match(other.stderr, /different source/);
	assert(other.calls.every((call) => !/^(?:npx|npm|pi) |^paseo plugin (?:install|reload)/.test(call)));
});
