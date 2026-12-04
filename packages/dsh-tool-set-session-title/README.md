# @ruan-cat/dsh-tool-set-session-title

给 deepseek-harness 的当前会话钉标题。装进 web profile 之后，模型工具名是 `set_session_title`。

官方基座没有这个工具。这个包只注册工具，标题仍由正在运行的 `SessionTitleService.rename()` 钉住。`defineTool` 从这次进程旁边的 `@deepseek-ai/dsh-tools` 读取，不在 profile 里再装一套宿主包。

## 安装

在 `dshsvc` 的 web profile 里，家目录必须是 `/home/dshsvc`：

```bash
sudo -u dshsvc bash -c 'cd /home/dshsvc/.dsh/profiles/web && HOME=/home/dshsvc dsh plugin --profile web add @ruan-cat/dsh-tool-set-session-title@0.1.0'
```

然后重启 `deepseek-harness`。包发布在 npm 的 `beta` 标签上，版本写死，避免装到别的标签。

宿主范围是 `dsh` `>=0.2.2-rc.5 <0.3.0`。
