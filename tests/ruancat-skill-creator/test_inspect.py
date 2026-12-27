import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILLS = Path(__file__).resolve().parents[2] / "ai-plugins/common-tools/skills"
SCRIPT = SKILLS / "ruancat-skill-creator/scripts/inspect_skill.py"


class InspectSkillTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.skill = self.root / ".agents/skills/sample"
        self.skill.mkdir(parents=True)
        self.git("init", "-q")

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True)

    def inspect(self, *args, code=0):
        proc = subprocess.run(
            [sys.executable, "-X", "utf8", SCRIPT, self.skill, *args],
            capture_output=True, encoding="utf-8", check=False,
        )
        self.assertEqual(proc.returncode, code, proc.stdout + proc.stderr)
        return json.loads(proc.stdout)

    def test_local_skill_uses_own_repo_not_callers(self):
        self.assertTrue(self.inspect()["ambiguous"])
        for repo, prefix in (("gzpc-big-screen", "git@github.com:"), ("stars-list", "https://github.com/")):
            self.git("config", "remote.origin.url", f"{prefix}ruan-cat/{repo}.git")
            self.assertEqual(self.inspect()["repositoryCandidates"], [f"github.com/ruan-cat/{repo}"])
        self.git("config", "remote.upstream.url", "ssh://git@github.com/example/source.git")
        self.assertTrue(self.inspect()["ambiguous"])

    def test_unknown_source_never_echoed(self):
        self.git("config", "remote.origin.url", "https://example.invalid/private/hidden")
        result = self.inspect()
        self.assertTrue(result["ambiguous"])
        self.assertNotIn("hidden", str(result))
        self.assertFalse((self.skill / "evals").exists())

    def test_version_advisory_is_read_only_and_non_blocking(self):
        self.assertNotIn("versionAdvisory", self.inspect())
        baseline = self.root / "baseline.md"
        skill_file = self.skill / "SKILL.md"
        header = "---\r\nname: sample\r\ndescription: 示例\r\n"
        baseline.write_bytes((header + "---\r\n").encode("utf-8-sig"))
        cases = [
            ("", "缺少 metadata.version"),
            ("version: 2.3.4\nmetadata:\n  notes:\n    version: 2.3.4", "缺少 metadata.version"),
            ('metadata:\n  version: "1.0"', "建议使用三段数字字符串"),
            ("metadata:\n  version:", "建议使用三段数字字符串"),
            ('metadata: {version: "2.3.4"}', "无法确认 metadata.version"),
            ("source-version: &release 2.3.4\nmetadata:\n  version: *release", "无法确认 metadata.version"),
            ("metadata:\n  version: >-\n    2.3.4", "无法确认 metadata.version"),
            ("metadata:\n  version: 2.3.4\n  version: 3.4.5", "无法确认 metadata.version"),
            ('metadata: # 说明\n  version: "2.3.4" # 版本', None),
            ('"metadata":\n    \'version\': \'2.3.4\'', None),
            ("metadata:\n  dependencies: >-\n    reference\n  version: 2.3.4", None),
        ]
        for metadata, expected in cases:
            with self.subTest(metadata=metadata):
                fields = metadata.replace("\n", "\r\n") + "\r\n" if metadata else ""
                original = (header + fields + "---\r\nmetadata:\r\n  version: 9.9.9\r\n").encode("utf-8-sig")
                skill_file.write_bytes(original)
                report = self.inspect("--baseline", baseline)
                self.assertTrue(report["descriptionUnchanged"])
                if expected is None:
                    self.assertNotIn("versionAdvisory", report)
                else:
                    self.assertIn(expected, report["versionAdvisory"])
                self.assertEqual(skill_file.read_bytes(), original)

    def test_all_shipped_cases(self):
        dev = SKILLS.parents[1] / "dev-skills/skills"
        low = SKILLS.parents[1] / "low-frequency-skill/skills"
        required = {
            SKILLS: ("init-vscode", "git-commit", "git-worktree", "ruancat-skill-creator",
                     "install-skills", "use-pnpm", "init-prettier-git-hooks",
                     "pr-ruancat-repo", "init-ai-md", "sync-local-global-agents-skills",
                     "use-memorix", "do-long-task", "install-mcp", "add-favicon",
                     "use-other-model", "release-ai-plugins", "rebase2main",
                     "use-bilibili", "use-cloud-harness", "use-cloud-task",
                     "cleanup-agent-resources", "init-linux-cloud-agent-env",
                     "use-mermaid", "record-bug-fix-memory"),
            dev: ("use-agent-browser", "use-openspec", "nitro-api-development",
                  "init-release-base-relizy-and-bumpp", "init-shadcn-docs-nuxt",
                  "init-pure-admin-iconify", "use-vercel-deploy-in-monorepo"),
            low: ("get-git-branch", "init-tsconfig", "init-playwright",
                  "clone-ruancat-repo", "init-claude-code-statusline",
                  "factory-reset-vscode-fork-ide", "clean-vercel-deployment-storage",
                  "cleanup-alibaba-protect"),
        }
        expected = {root / name for root, names in required.items() for name in names}
        shipped = {p.parent for p in SKILLS.parents[1].glob("*/skills/*/evals") if p.is_dir()}
        self.assertSetEqual(shipped, expected)
        for skill in sorted(expected):
            with self.subTest(skill=skill.name):
                self.skill = skill
                report = self.inspect("--require-evals")
                self.assertGreaterEqual(report["evalCount"], 3)
                self.assertGreaterEqual(report["triggerCount"], 2)

    def test_legacy_questions_keep_order_and_existing_fields(self):
        baseline = self.root / "old.json"
        path = self.skill / "evals/evals.json"
        path.parent.mkdir()
        old = [dict(id=i, prompt=f"题目{i}", expected_output="证据", files=[], custom={"v": i}) for i in (1, 2)]
        baseline.write_text(json.dumps(dict(skill_name="sample", evals=old)), encoding="utf-8")
        enriched = [dict(case, name=f"case-{case['id']}", expectations=["可复验"]) for case in old]
        for items, code in ((enriched, 0), (enriched[::-1], 1), (enriched[:1], 1),
                            ([dict(enriched[0], custom={"v": True}), enriched[1]], 1)):
            path.write_text(json.dumps(dict(skill_name="sample", evals=items)), encoding="utf-8")
            report = self.inspect("--eval-baseline", baseline, code=code)
            self.assertEqual(report.get("originalCasesPreserved", False), code == 0)

    def test_description_change_requires_review(self):
        baseline = self.root / "before.md"
        source = self.skill / "SKILL.md"
        text = "---\nname: sample\ndescription: >-\n  分门别类\n  Split staged changes\n---\n"
        baseline.write_bytes(text.encode())
        source.write_text(text + "新正文\n", encoding="utf-8")
        self.assertTrue(self.inspect("--baseline", baseline)["descriptionUnchanged"])
        for phrase in ("分门别类", "Split staged changes"):
            source.write_text(text.replace(phrase, ""), encoding="utf-8")
            self.assertFalse(self.inspect("--baseline", baseline, code=1)["descriptionUnchanged"])
        self.assertIn("error", self.inspect("--baseline", source, code=1))

    def test_trigger_cases_need_distinct_positive_and_negative_queries(self):
        path = self.skill / "evals/evals.json"
        path.parent.mkdir()
        case = dict(id=1, name="example", prompt="检查", expected_output="报告", files=[], expectations=["只读"])
        path.write_text(json.dumps(dict(skill_name="sample", evals=[case])), encoding="utf-8")
        trigger = dict(id="a", query="请检查", should_trigger=True)
        for other in (dict(id="b", query="请检查", should_trigger=False),
                      dict(id="b", query="只读核对", should_trigger=True)):
            path.with_name("triggers.json").write_text(
                json.dumps(dict(skill_name="sample", cases=[trigger, other])), encoding="utf-8")
            self.assertIn("error", self.inspect("--require-evals", code=1))

    def test_invalid_cases(self):
        self.assertIn("error", self.inspect("--require-evals", code=1))
        path = self.skill / "evals/evals.json"
        path.parent.mkdir()
        case = dict(id=1, name="example", prompt="检查", expected_output="报告", files=[], expectations=["只读"])
        for items in ([case, case], [dict(case, files=["../outside.txt"])], [dict(case, files=["missing.json"])]):
            path.write_text(json.dumps(dict(skill_name="sample", evals=items)), encoding="utf-8")
            self.assertNotIn("evalCount", self.inspect())
            self.assertIn("error", self.inspect("--require-evals", code=1))


if __name__ == "__main__":
    unittest.main()
