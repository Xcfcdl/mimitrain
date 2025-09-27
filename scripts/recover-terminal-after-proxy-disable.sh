#!/usr/bin/env bash
set -euo pipefail

echo "=== 回滚修复：恢复 ~/.ssh/config 到禁用代理前的状态 ==="

SSH_CONF="$HOME/.ssh/config"
BACKUP_PATTERN="$HOME/.ssh/config.bak.*"

# 1) 查找最近的备份文件
latest_backup="$(ls -t $BACKUP_PATTERN 2>/dev/null | head -n1 || true)"

if [ -z "${latest_backup}" ]; then
  echo "未找到 ~/.ssh/config 的备份文件（$BACKUP_PATTERN）。"
  echo "如果你的 IDE 依赖 SSH 代理，请手动在 ~/.ssh/config 中还原 ProxyCommand/ProxyJump 配置。"
  echo "示例（请根据你的环境替换为真实值）："
  echo "  Host your-remote-host"
  echo "    ProxyJump jump-host"
  echo "或："
  echo "    ProxyCommand nc -x 127.0.0.1:7890 %h %p"
  exit 1
fi

echo "发现备份文件：$latest_backup"
echo "将恢复到：$SSH_CONF"

# 2) 创建当前文件的安全备份（以防需要再次回滚）
if [ -f "$SSH_CONF" ]; then
  ts="$(date +%Y%m%d%H%M%S)"
  cp "$SSH_CONF" "$SSH_CONF.recovery.$ts"
  echo "已备份当前 ~/.ssh/config 到：$SSH_CONF.recovery.$ts"
fi

# 3) 执行恢复
cp "$latest_backup" "$SSH_CONF"
chmod 600 "$SSH_CONF"
echo "恢复完成并设置权限为 600。"

# 4) 快速验证（不连接真实主机，仅输出配置含代理字段的行）
echo "=== 验证 ~/.ssh/config 中的代理相关项（如有） ==="
grep -nE '^\s*(ProxyCommand|ProxyJump)\b' "$SSH_CONF" || echo "未检测到 ProxyCommand/ProxyJump 行（如你的 IDE依赖它们，需确认主机段配置）"

# 5) 提示用户（IDE/终端）操作
cat <<'EOF'
=== 下一步建议 ===
- 请重启 IDE 或其内置终端面板，再尝试连接。
- 如果仍有问题，请检查 ~/.ssh/config 中对应 Host 段是否包含正确的 ProxyJump/ProxyCommand。
- 如果你使用的是远程开发（SSH 到服务器），确保该 Host 别名一致（例如：Host my-server）且 IDE 使用同名主机。
- 本次修复仅恢复 SSH 配置。Git 的 http/https 代理已取消，不影响正常拉取（除非你确实需要 HTTP 代理访问 Git）。

=== 额外排查（可选） ===
# 查看当前 shell 是否能正常运行（输出 ok 即正常）
zsh -lc 'echo ok' || bash -lc 'echo ok'

# 如果 IDE 终端仍因环境变量导致异常（通常不太可能是 unset 引起）：
# 请检查启动脚本中是否存在代理配置导致冲突，并按需注释：
# zsh: ~/.zshrc, ~/.zprofile, ~/.zshenv
# bash: ~/.bashrc, ~/.bash_profile, ~/.profile
EOF

echo "修复流程结束。"
