#!/bin/zsh
set -eu
cd "$(dirname "$0")"
umask 077
mkdir -p .private
printf '从制作服务控制台复制北京地域的业务空间 ID（ws- 开头）。直接回车可取消。\n'
IFS= read -r workspace
[[ -n "$workspace" ]] || exit 0
if ! [[ "$workspace" =~ '^ws-[a-z0-9-]{1,60}$' ]]; then
  printf '请填写北京地域业务空间 ID。原设置未改变。\n'
  exit 1
fi
printf '粘贴仅授权立体信物制作的北京地域 API Key 并回车。输入时不显示，直接回车可取消。\n'
IFS= read -rs secret
printf '\n'
[[ -n "$secret" ]] || exit 0
if ! [[ "$secret" =~ '^sk-[A-Za-z0-9_.-]{16,240}$' ]]; then
  printf '格式不符，原设置未改变。\n'
  exit 1
fi
temp=$(mktemp -d .private/bailian.XXXXXXXX)
trap 'unlink "$temp/key" 2>/dev/null || true; unlink "$temp/workspace" 2>/dev/null || true; rmdir "$temp"' EXIT
printf '%s\n' "$workspace" > "$temp/workspace"
printf '%s\n' "$secret" > "$temp/key"
unset secret
mv -f "$temp/workspace" .private/bailian.workspace
mv -f "$temp/key" .private/bailian.key
printf '设置已保存在本机。请在小屋重新打开「找回记忆里的它」。\n'
