"""只读提示 Creator 复核时机，供本仓 Agent 和 GitHub Actions 使用。"""
import argparse
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CREATOR = "ruancat-skill-creator"
SKILL = re.compile(r"ai-plugins/[^/]+/skills/([a-z0-9-]+)/(.+)")
VERSION = re.compile(rb'(?m)^  version: ["\']?\d+\.\d+\.\d+["\']?[ \t]*$')


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def changes(base):
    revision = git("rev-parse", "--verify", "--end-of-options", base + "^{commit}").decode().strip()
    names = git("diff", "--name-only", "--no-renames", "-z", revision, "--", "ai-plugins")
    names += git("ls-files", "--others", "--exclude-standard", "-z", "--", "ai-plugins")
    for name in sorted(set(os.fsdecode(names).split("\0"))):
        match = SKILL.fullmatch(name)
        if not match:
            continue
        if match[2] == "SKILL.md":
            # 只忽略头部版本行，保留正文中的版本示例。
            path = ROOT / name
            if path.is_file() and not path.is_symlink() and git("ls-tree", revision, "--", name):
                yield match[1], match[2], git("show", revision + ":" + name), path.read_bytes()
                continue
        yield match[1], match[2], None, None


def normalized(data):
    header, sep, body = data.replace(b"\r\n", b"\n").partition(b"\n---\n")
    return VERSION.sub(b"  version:", header) + sep + body


def review(items):
    changed, cases, tools = set(), set(), set()
    for skill, file, before, after in items:
        if before is not None and normalized(before) == normalized(after):
            continue
        changed.add(skill)
        if file.startswith("evals/"):
            cases.add(skill)
        if file.startswith(("scripts/", "src/", "templates/")):
            tools.add(skill)
    others = changed - {CREATOR}
    signals = []
    if CREATOR in changed:
        signals.append("已触及 Creator，请核对原失败样本、应放行的对照及旧题保留。")
    if len(others) >= 2:
        signals.append("多款技能同批变化，请判断是否有共同根因，若无则保留局部修复。")
    if cases:
        signals.append("题集变化，请独立核对预期和反例，区分主入口与必需协作。")
    if tools:
        signals.append("脚本或模板有变化，请核对真实消费工具、交接结果和边界输入。")
    if not signals:
        return ""
    return "".join(signals) + "回执简述证据、归因、处置和未验项。提示本身不代表行为通过。"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="HEAD")
    args = parser.parse_args()
    if not args.base.strip("0"):
        message = "缺少历史基线，请按 Creator 自身维护规则复核。"
    else:
        message = review(changes(args.base))
    if message:
        message += "见 ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md 的「何时维护 Creator 自身」。"
    print(("::notice title=Creator review::" if message and os.getenv("GITHUB_ACTIONS") else "")
          + (message or "未发现批量或题集复核信号。"))
    if message and os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print("### Creator 维护复核\n\n" + message, file=summary)
