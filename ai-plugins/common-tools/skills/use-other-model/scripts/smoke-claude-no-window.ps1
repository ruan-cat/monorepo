$ErrorActionPreference = "Stop"

$template = Join-Path (Split-Path $PSScriptRoot -Parent) "references\claude-code-launch-templates.md"
if (-not (Test-Path -LiteralPath $template)) {
  throw "missing template: $template"
}

$text = Get-Content -Raw -LiteralPath $template
$starts = [regex]::Matches($text, 'Start-Process -FilePath "claude"')
if ($starts.Count -ne 2) {
  throw "expected exactly 2 Start-Process claude, got $($starts.Count)"
}
foreach ($m in $starts) {
  $len = [Math]::Min(350, $text.Length - $m.Index)
  $slice = $text.Substring($m.Index, $len)
  if ($slice -notmatch '-WindowStyle Hidden') {
    throw "Start-Process claude missing -WindowStyle Hidden near index $($m.Index)"
  }
}
Write-Output "STATIC_OK starts=2"

if ($env:OS -ne "Windows_NT") {
  Write-Output "LIVE_SKIP non-windows"
  exit 0
}

$claudeCmd = Get-Command claude -ErrorAction SilentlyContinue
if (-not $claudeCmd) {
  Write-Output "LIVE_SKIP claude-not-on-path"
  exit 0
}

Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public class UomSmokeConsole {
  public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int nMaxCount);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr hWnd, StringBuilder text, int nMaxCount);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  public static List<string> Snapshot() {
    var list = new List<string>();
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      var clsB = new StringBuilder(256);
      GetClassName(h, clsB, 256);
      var cls = clsB.ToString();
      if (cls != "ConsoleWindowClass" && cls != "CASCADIA_HOSTING_WINDOW_CLASS") return true;
      var title = new StringBuilder(512);
      GetWindowText(h, title, 512);
      uint pid;
      GetWindowThreadProcessId(h, out pid);
      list.Add(h.ToInt64() + "\t" + pid + "\t" + cls + "\t" + title);
      return true;
    }, IntPtr.Zero);
    return list;
  }
}
"@

function Get-SmokeWinSet {
  $set = @{}
  foreach ($line in [UomSmokeConsole]::Snapshot()) { $set[$line] = $true }
  return $set
}

$stdoutPath = Join-Path $env:TEMP "uom-smoke-claude-no-window.out"
$stderrPath = Join-Path $env:TEMP "uom-smoke-claude-no-window.err"
Remove-Item -LiteralPath $stdoutPath, $stderrPath -ErrorAction SilentlyContinue

$before = Get-SmokeWinSet
$proc = Start-Process -FilePath "claude" -ArgumentList @("--version") -PassThru -WindowStyle Hidden `
  -WorkingDirectory $env:TEMP -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
# Touch Handle before the process can exit, or PS 5.1 leaves ExitCode null.
$null = $proc.Handle
$peak = 0
$sw = [Diagnostics.Stopwatch]::StartNew()
while ($sw.ElapsedMilliseconds -lt 800) {
  $now = Get-SmokeWinSet
  $count = 0
  foreach ($key in $now.Keys) {
    if (-not $before.ContainsKey($key)) { $count++ }
  }
  if ($count -gt $peak) { $peak = $count }
  if ($proc.HasExited) { break }
  Start-Sleep -Milliseconds 20
}
if (-not $proc.HasExited) {
  & taskkill.exe /PID $proc.Id /T /F | Out-Null
}
[void]$proc.WaitForExit()
$stdout = ""
if (Test-Path -LiteralPath $stdoutPath) {
  $stdout = (Get-Content -Raw -LiteralPath $stdoutPath)
}
if ($peak -ne 0) {
  throw "visible console windows=$peak"
}
if ($proc.ExitCode -ne 0) {
  throw "claude --version exit=$($proc.ExitCode)"
}
if ($stdout -notmatch "Claude Code") {
  throw "stdout missing Claude Code: $stdout"
}
Write-Output ("LIVE_OK newWindows=0 exit=0 stdout=" + (($stdout -replace '\s+', ' ').Trim()))
exit 0
