#!/usr/bin/env bash

# 本地全局 Agent Skills 同步器兜底脚本（Bash）。
# 将 ~/.agents/skills 作为目录级软链接分发到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder 平台。
# 在无法使用 Node/TypeScript 主脚本时作为兜底方案。

set -euo pipefail

SOURCE="${HOME}/.agents/skills"
DRY_RUN=0
NO_BACKUP=0

usage() {
  cat <<EOF
Usage: sync.sh [options]

Options:
  -s, --source <path>   Source skills directory (default: ~/.agents/skills)
  -d, --dry-run         Print the plan without modifying the filesystem
  -n, --no-backup       Do not backup existing directories before replacing
  -h, --help            Show this help message
  --skip-memorix-refresh    Deprecated compatibility option; no refresh is performed
  --force-memorix-refresh   Unsupported; use official Memorix setup/upgrade
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -s|--source)
      if [[ -z "${2:-}" || "$2" == -* ]]; then
        echo "$1 requires a value" >&2
        exit 1
      fi
      SOURCE="$2"
      shift 2
      ;;
    -d|--dry-run)
      DRY_RUN=1
      shift
      ;;
    -n|--no-backup)
      NO_BACKUP=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    --skip-memorix-refresh)
      echo "WARN: --skip-memorix-refresh 已停用；同步器已不再刷新 Memorix skills。" >&2
      shift
      ;;
    --force-memorix-refresh)
      echo "ERROR: --force-memorix-refresh 已停用；请使用 Memorix 官方 setup/升级命令。" >&2
      exit 1
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ ! -d "$SOURCE" ]]; then
  echo "Source directory does not exist: $SOURCE" >&2
  exit 1
fi

HOME_WIN="${USERPROFILE:-$HOME}"

platforms=(
  "WorkBuddy:${HOME_WIN}/.workbuddy/skills"
  "WorkBuddy 国际版:${HOME_WIN}/.workbuddy-ai/skills"
  "QoderWork:${HOME_WIN}/.qoderworkcn/skills"
  "Kimi Work:${HOME_WIN}/AppData/Roaming/kimi-desktop/daimon-share/daimon/skills"
  "CodeBuddy:${HOME_WIN}/.codebuddy/skills"
  "Qoder:${HOME_WIN}/.qoder/skills"
)

backup_dir() {
  local src="$1"
  local suffix
  suffix="$(date +%Y%m%d%H%M%S)-$(uuidgen 2>/dev/null || echo $$)"
  local dest="${src}.bak.${suffix}"
  mv "$src" "$dest"
  echo "$dest"
}

for entry in "${platforms[@]}"; do
  name="${entry%%:*}"
  skills_dir="${entry#*:}"
  status="skipped"
  previous_type=""
  backup_path=""
  error=""

  parent="$(dirname "$skills_dir")"
  if [[ ! -d "$parent" ]]; then
    if [[ "$DRY_RUN" -eq 0 ]]; then
      mkdir -p "$parent"
    fi
  fi

  if [[ ! -e "$skills_dir" && ! -L "$skills_dir" ]]; then
    if [[ "$DRY_RUN" -eq 0 ]]; then
      ln -s "$SOURCE" "$skills_dir"
    fi
    status="created"
  elif [[ -L "$skills_dir" ]]; then
    current_target="$(readlink "$skills_dir")"
    if [[ "$current_target" == "$SOURCE" ]]; then
      status="skipped"
    else
      previous_type="symlink"
      if [[ "$DRY_RUN" -eq 0 ]]; then
        rm "$skills_dir"
        ln -s "$SOURCE" "$skills_dir"
      fi
      status="replaced"
    fi
  elif [[ -d "$skills_dir" ]]; then
    previous_type="directory"
    if [[ "$DRY_RUN" -eq 0 ]]; then
      if [[ "$NO_BACKUP" -eq 0 ]]; then
        backup_path="$(backup_dir "$skills_dir")"
      else
        rm -rf "$skills_dir"
      fi
      ln -s "$SOURCE" "$skills_dir"
    fi
    status="replaced"
  else
    previous_type="file"
    if [[ "$DRY_RUN" -eq 0 ]]; then
      rm "$skills_dir"
      ln -s "$SOURCE" "$skills_dir"
    fi
    status="replaced"
  fi

  printf '{"platform":"%s","skillsDir":"%s","status":"%s","previousType":"%s","backupPath":"%s","error":"%s"}\n' \
    "$name" "$skills_dir" "$status" "$previous_type" "$backup_path" "$error"
done
