"""离线执行站点工作流的提取逻辑，用 Bash 函数代替 gh，禁止访问真实仓库。"""
import json
import os
from pathlib import Path
import subprocess
import textwrap
import unittest
from unittest.mock import patch


SKILL = Path(__file__).resolve().parents[2] / "ai-plugins/dev-skills/skills/init-release-base-relizy-and-bumpp"
YAML = (SKILL / "templates/site/site-release.yml").read_text(encoding="utf-8")
EXTRACT = textwrap.dedent(YAML.split("<<'PY'\n", 1)[1].split("\n          PY", 1)[0])
PUBLISH = textwrap.dedent(YAML.rsplit("run: |\n", 1)[1])
TAG = "site-v1.2.3"
HEADING = "## " + TAG


class SiteWorkflow(unittest.TestCase):
    def test_tag_only(self):
        trigger = YAML.split("on:\n", 1)[1].split("\n\n", 1)[0]
        self.assertEqual(trigger.strip(), 'push:\n    tags:\n      - "site-v[0-9]+.[0-9]+.[0-9]+"')
        self.assertIn("github.event.created && !github.event.deleted && !github.event.forced", YAML)
        self.assertIn("permissions:\n  contents: write", YAML)
        self.assertIn("ref: ${{ github.sha }}", YAML)
        self.assertIn("persist-credentials: false", YAML)
        self.assertEqual(YAML.count("__APP_DIR__"), 1)

    def extract(self, changelog, app="web", tag=TAG, version="1.2.3", private=True):
        files = {
            f"HEAD:{app}/package.json": json.dumps({"version": version, "private": private}),
            f"HEAD:{app}/CHANGELOG.md": changelog,
        }

        def show(args, encoding):
            self.assertEqual(args[:2], ["git", "show"])
            return files[args[2]]

        env = {"GITHUB_REF_NAME": tag, "RUNNER_TEMP": "temp", "APP_DIR": app}
        with patch.dict(os.environ, env), patch("subprocess.check_output", show), patch.object(
            Path, "write_text", autospec=True
        ) as write:
            exec(EXTRACT, {})
            write.assert_called_once()
            self.assertEqual(write.call_args.args[0], Path("temp/site-notes.md"))
            return write.call_args.args[1]

    def test_notes(self):
        body = "### 🐞 问题修复\n\n- 修复预览"
        for app in ("site", "web", "apps/docs"):
            with self.subTest(app=app):
                text = f"## site-v1.2.30\nother\n{HEADING}\n\n{body}\n\n## site-v1.0.0\nold"
                self.assertEqual(self.extract(text, app=app), body + "\n")

    def test_rejected(self):
        for text, kwargs in [
            ("## site-v1.2.30\nnew", {}),
            (HEADING + "\n\n## site-v0.1.0\nold", {}),
            (HEADING + "\na\n" + HEADING + "\nb", {}),
            (HEADING + "\na", {"version": "1.2.4"}),
            (HEADING + "\na", {"private": False}),
            ("## site-v01.2.3\na", {"tag": "site-v01.2.3", "version": "01.2.3"}),
        ]:
            with self.subTest(text=text, kwargs=kwargs), self.assertRaises(SystemExit):
                self.extract(text, **kwargs)

    def test_create_once(self):
        stub = """
            PATH=''
            GITHUB_REF_NAME=site-v1.2.3
            GITHUB_REPOSITORY=owner/repo
            RUNNER_TEMP='test dir'
            exec 3>&1
            gh() {
              printf '%s\\n' "$@" >&3
              if [[ $2 == view ]]; then return "$exists"; fi
            }
        """
        for exists in (True, False):
            commands = f"exists={int(not exists)}\n" + textwrap.dedent(stub) + PUBLISH
            result = subprocess.run(["bash", "--noprofile", "--norc", "-c", commands],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, int(exists), result.stderr)
            expected = ["release", "view", TAG, "--repo", "owner/repo"]
            if not exists:
                expected += ["release", "create", TAG, "--repo", "owner/repo", "--verify-tag",
                             "--title", TAG, "--notes-file", "test dir/site-notes.md"]
            self.assertEqual(result.stdout.splitlines(), expected)
