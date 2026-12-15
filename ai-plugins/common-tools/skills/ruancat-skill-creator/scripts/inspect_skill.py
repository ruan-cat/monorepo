"""只读检查源码候选、技能版本和内置评测格式。Python 3.10+，不访问网络。"""
import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path


def candidates(root):
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith("GIT_")}
    result = subprocess.run(
        ["git", "--no-optional-locks", "config", "--local", "--get-regexp", r"^remote\..*\.url$"],
        cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        encoding="utf-8", errors="replace", timeout=10,
    )
    # 原始 URL 可能含认证信息。仅允许明确的 GitHub 路径进入结果。
    pattern = re.compile(
        r"(?:https://github\.com/|ssh://git@github\.com/|git@github\.com:)"
        r"([a-z0-9-]+)/([a-z0-9_-][a-z0-9_.-]*)/?", re.I,
    )
    owners = set()
    unresolved = result.returncode != 0
    for line in result.stdout.splitlines():
        match = pattern.fullmatch(line.partition(" ")[2])
        if not match:
            unresolved = True
            continue
        org, repo = match.groups()
        owners.add(f"github.com/{org}/{repo.removesuffix('.git')}")
    return sorted(owners), unresolved or len(owners) != 1


def frontmatter(path):
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    if not lines or lines[0] != "---" or "---" not in lines[1:]:
        raise ValueError("缺少完整的 YAML 头部")
    return lines[1:lines.index("---", 1)]


def description(path):
    """只对照仓库惯用的顶层 description 原文，不重新序列化 YAML。"""
    header = frontmatter(path)
    starts = [i for i, line in enumerate(header) if line.startswith("description:")]
    if len(starts) != 1:
        raise ValueError("需要唯一顶层 description，其他 YAML 写法请人工核对")
    start = starts[0]
    stop = start + 1
    while stop < len(header) and (not header[stop] or header[stop][0].isspace()):
        stop += 1
    return header[start:stop]


def version_advisory(path):
    """检查常见的 YAML 块映射，复杂结构留给目标项目的解析器。"""
    review = "无法确认 metadata.version，请用目标项目的 YAML 解析器复核。"
    missing = "缺少 metadata.version，自有技能建议声明版本。"
    try:
        if not path.is_file():
            return None
        lines = [line for line in frontmatter(path) if line.strip() and not line.lstrip().startswith("#")]
    except (OSError, ValueError):
        return review
    if not lines:
        return missing

    key = re.compile(r"(?P<quote>['\"]?)(?P<name>[\w.-]+)(?P=quote) *:(?= |$) *(?P<value>.*)")
    starts = [i for i, line in enumerate(lines) if not line[0].isspace()]
    top = [key.fullmatch(lines[i]) for i in starts]
    if not starts or starts[0] != 0 or any(field is None for field in top):
        return review
    metadata = [i for i, field in enumerate(top) if field["name"] == "metadata"]
    if not metadata:
        return missing
    if len(metadata) != 1:
        return review
    i = metadata[0]
    value = top[i]["value"].strip()
    if value and not value.startswith("#"):
        return review
    starts.append(len(lines))
    children = lines[starts[i] + 1:starts[i + 1]]
    if not children:
        return missing
    indent = min(len(line) - len(line.lstrip(" ")) for line in children)
    direct = [(i, key.fullmatch(line[indent:])) for i, line in enumerate(children) if line[indent:indent + 1] != " "]
    if any(field is None for _, field in direct):
        return review
    versions = [(i, field["value"].strip()) for i, field in direct if field["name"] == "version"]
    if not versions:
        return missing
    if len(versions) != 1:
        return review
    i, value = versions[0]
    if i + 1 < len(children) and children[i + 1][indent:indent + 1] == " ":
        return review
    if re.fullmatch(r"(['\"]?)[0-9]+(?:\.[0-9]+){2}\1(?:[ \t]+#.*)?", value):
        return None
    if value.startswith(("&", "*", "!", "|", ">", "[", "{")) or "\\" in value:
        return review
    return 'metadata.version 建议使用三段数字字符串，例如 "1.0.0"。'


def check_triggers(root):
    path = root / "evals" / "triggers.json"
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(data, dict) or data.get("skill_name") != root.name or not isinstance(data.get("cases"), list):
        raise ValueError("触发集的 skill_name 或 cases 无效")
    ids, queries, labels = set(), set(), set()
    for item in data["cases"]:
        if not isinstance(item, dict) or type(item.get("should_trigger")) is not bool:
            raise ValueError("每个触发样例需要布尔 should_trigger")
        for field, seen in (("id", ids), ("query", queries)):
            value = item.get(field)
            if not isinstance(value, str) or not value.strip() or value.strip() in seen:
                raise ValueError(f"触发样例 {field} 为空或重复")
            seen.add(value.strip())
        labels.add(item["should_trigger"])
    if len(labels) != 2:
        raise ValueError("触发集需要同时包含正例与反例")
    return len(ids)


def check_evals(root, baseline=None):
    path = root / "evals" / "evals.json"
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(data, dict) or data.get("skill_name") != root.name:
        raise ValueError("skill_name 应与目标技能目录名一致")
    items = data.get("evals")
    if not isinstance(items, list) or not items:
        raise ValueError("evals 应为非空数组")
    if baseline is not None:
        if baseline.resolve() == path.resolve():
            raise ValueError("题集基线必须是独立的原版文件")
        previous = json.loads(baseline.read_text(encoding="utf-8-sig"))
        if not isinstance(previous, dict) or previous.get("skill_name") != root.name:
            raise ValueError("题集基线不属于该技能")
        original = previous.get("evals")
        if not isinstance(original, list) or not original or len(items) < len(original):
            raise ValueError("基线无效或原题缺失")
        for index, old in enumerate(original):
            new = items[index]
            if not isinstance(old, dict) or not isinstance(new, dict):
                raise ValueError("题目必须为对象")
            for key, value in old.items():
                if key not in new or json.dumps(new[key], sort_keys=True) != json.dumps(value, sort_keys=True):
                    raise ValueError(f"原题顺序或字段发生变化：第 {index + 1} 题 {key}")
    seen = set()
    names = set()
    for i, item in enumerate(items, 1):
        if not isinstance(item, dict) or type(item.get("id")) is not int or item["id"] in seen:
            raise ValueError(f"第 {i} 题 id 无效或重复")
        seen.add(item["id"])
        for key in ("name", "prompt", "expected_output"):
            if not isinstance(item.get(key), str) or not item[key].strip():
                raise ValueError(f"第 {i} 题缺少有效的 {key}")
        if not re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", item["name"]) or item["name"] in names:
            raise ValueError(f"第 {i} 题 name 须为唯一 kebab-case")
        names.add(item["name"])
        for key in ("files", "expectations"):
            values = item.get(key)
            if not isinstance(values, list) or not all(isinstance(v, str) and v.strip() for v in values):
                raise ValueError(f"第 {i} 题 {key} 应为字符串数组")
        if not item["expectations"]:
            raise ValueError(f"第 {i} 题缺少可核验要求")
        for value in item["files"]:
            if Path(value).anchor or "\\" in value or ":" in value or ".." in Path(value).parts:
                raise ValueError(f"第 {i} 题附件应为目录内的相对路径")
            file = (path.parent / value).resolve()
            if not file.is_relative_to(path.parent.resolve()) or not file.is_file():
                raise ValueError(f"第 {i} 题附件缺失或越界")
    return len(items)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("skill", type=Path)
    parser.add_argument("--require-evals", action="store_true")
    parser.add_argument("--baseline", type=Path, help="改造前的 SKILL.md 原件")
    parser.add_argument("--eval-baseline", type=Path, help="检查原题顺序与已有字段，只允许补字段或末尾追加")
    args = parser.parse_args()
    root = args.skill.resolve()
    if not root.is_dir():
        parser.error("目标目录不存在")
    try:
        owners, ambiguous = candidates(root)
    except (OSError, subprocess.SubprocessError):
        owners, ambiguous = [], True
    report = {"repositoryCandidates": owners, "ambiguous": ambiguous}
    skill_file = root / "SKILL.md"
    advisory = version_advisory(skill_file)
    if advisory:
        report["versionAdvisory"] = advisory
    try:
        if args.baseline:
            if args.baseline.resolve() == skill_file.resolve():
                raise ValueError("基线必须是独立的改造前原件")
            report["descriptionUnchanged"] = description(args.baseline) == description(skill_file)
            if not report["descriptionUnchanged"]:
                raise ValueError("description 原文变化，请核对触发范围")
        if args.require_evals or args.eval_baseline:
            report["evalCount"] = check_evals(root, args.eval_baseline)
            if args.eval_baseline:
                report["originalCasesPreserved"] = True
            if (root / "evals/triggers.json").exists():
                report["triggerCount"] = check_triggers(root)
    except (ValueError, OSError) as error:
        report["error"] = str(error)
    print(json.dumps(report, ensure_ascii=False))
    sys.exit(int("error" in report))
