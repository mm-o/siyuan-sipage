#!/usr/bin/env bash
# 本地发版：检查 → 打包产物 → 提交 → 推送。
# tag 与 Release（附 package.zip）由 CI 的 .github/workflows/release.yml 自动完成：
#   只要 package.json / plugin.json 的版本号变了并推到 main，就会自动打 tag 并发版。
# REF docs/RELEASE.md
set -euo pipefail
MSG="${1:-}"
VER=$(node -p "require('./package.json').version")
BRANCH=$(git rev-parse --abbrev-ref HEAD)
[ -z "$MSG" ] && MSG="v$VER"

if git rev-parse -q --verify "refs/tags/v$VER" >/dev/null; then
  echo "标签 v$VER 已存在：先 bump 版本号（pnpm release:patch）再发版" >&2
  exit 1
fi

# check 里含 build，会把 package.zip 按当前版本重打
pnpm check

git add -A
if git diff --cached --quiet; then
  echo "（无改动，沿用当前提交）"
else
  git commit -m "release: v$VER — $MSG"
fi
git push origin "$BRANCH"

echo
echo "已推送 v$VER。CI 会自动：打 tag → 发 Release（附 package.zip）→ 集市可见。"
echo "看进度：gh run watch   /   看结果：gh release list"
