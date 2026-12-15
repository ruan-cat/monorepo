import assert from "node:assert/strict";
import test from "node:test";
import { checkVersion, prependNotes, renderNotes } from "./site-release.mjs";

const hash = "abcdef1".padEnd(40, "0");
const record = (subject, body = "") => [hash, subject, body, ""].join("\0");
const render = (...records) => renderNotes(records.join(""), "example/docs");

test("首版没有基线，后续版本须有可达且最新的站点标签", () => {
	const tags = ["site-v0.1.0"];
	assert.equal(checkVersion("0.0.0", "0.1.0", [], []), undefined);
	assert.equal(checkVersion("0.1.0", "0.2.0", tags, tags), tags[0]);
	assert.throws(() => checkVersion("0.0.0", "0.1.1", tags, []), /首版/);
	assert.throws(() => checkVersion("0.1.0", "0.2.0", tags, []), /不可达/);
	assert.throws(() => checkVersion("0.1.0", "0.3.0", tags, [...tags, "site-v0.2.0"]), /落后/);
});

test("拒绝非稳定版、重复标签、同版本和降级", () => {
	const tags = ["site-v0.9.0"];
	assert.equal(checkVersion("0.9.0", "0.10.0", tags, tags), tags[0]);
	for (const next of ["minor", "0.10", "0.10.0-beta.1", "0.09.1", "0.9.0", "0.8.9"]) {
		assert.throws(() => checkVersion("0.9.0", next, tags, tags));
	}
	assert.throws(() => checkVersion("0.9.0", "1.0.0", [...tags, "site-v1.0.0"], tags), /已.*存在/);
});

test("解析 Emoji、无作用域、跨作用域、性能和本地化，保留提交链接", () => {
	const notes = render(
		record("✨ feat: 全屏表格"),
		record("fix(docs): 恢复滚动"),
		record("🎈 perf(site): 缓存"),
		record("🌐 i18n(web): 中文化"),
	);
	assert.match(notes, /^### ✨ 新增功能\n\n- 全屏表格/m);
	assert.match(notes, /^### 🐞 问题修复\n\n- 恢复滚动/m);
	assert.match(notes, /^### 🎈 性能优化\n\n- 缓存/m);
	assert.match(notes, /^### 🌐 本地化\n\n- 中文化/m);
	assert.ok(notes.includes("https://github.com/example/docs/commit/" + hash));
});

test("破坏性变更只展示一次，保留迁移说明，跳过正文与署名", () => {
	const notes = render(
		record("✨ feat(site)!: 新首页", "正文\n\nBREAKING CHANGE: 旧链接改用 /plan。\n\nAssisted-by: Agent"),
		record("refactor: 调整路径", "BREAKING-CHANGE: 请更新收藏。"),
		record("fix!: 改动接口"),
	);
	assert.match(notes, /^### 💥 破坏性变更/);
	assert.match(notes, /旧链接改用 \/plan。/);
	assert.match(notes, /请更新收藏。/);
	assert.match(notes, /改动接口/);
	assert.doesNotMatch(notes, /新增功能|问题修复|正文|Assisted-by/);
});

test("忽略明确的无破坏性声明，保留标题的感叹号与实际迁移说明", () => {
	const notes = render(
		record("delete(web): 旧测试目录", "BREAKING CHANGE: 无，未使用。"),
		record("fix: 修正链接", "BREAKING CHANGE: none"),
	);
	assert.doesNotMatch(notes, /破坏性变更|旧测试目录|none/);
	assert.match(render(record("feat!: 更改地址", "BREAKING CHANGE: 无")), /破坏性变更/);
	assert.match(render(record("fix: 登录", "BREAKING CHANGE: 无法使用旧凭据。")), /无法使用旧凭据/);
});

test("不输出内容、测试、CI 和非规范提交，空区间阻断", () => {
	assert.throws(
		() =>
			render(
				...["docs: 正文", "test: 测试", "fix(test): 用例", "ci: 流水线", "非规范 fix: 无关"].map((s) => record(s)),
			),
		/没有可发布/,
	);
});

test("精确匹配版本标题，保留旧日志及前言", () => {
	const entry = "## site-v0.2.0\n\n新内容\n";
	const old = "# 更新日志\n\n前言\n\n## site-v0.2.00\n\n旧内容\n";
	const next = prependNotes(old, "site-v0.2.0", entry);
	assert.equal(next, old.replace("## site-v0.2.00", entry + "\n## site-v0.2.00"));
	assert.throws(() => prependNotes(next, "site-v0.2.0", entry), /已包含/);
});
