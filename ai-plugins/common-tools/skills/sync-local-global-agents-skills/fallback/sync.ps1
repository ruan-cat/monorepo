#Requires -Version 5.1

<#
.SYNOPSIS
    本地全局 Agent Skills 同步器兜底脚本（Windows PowerShell）。
.DESCRIPTION
    将 ~/.agents/skills 作为目录级链接分发到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder 平台。
    此脚本在无法使用 Node/TypeScript 主脚本时作为兜底方案。
#>

param(
    [string]$Source = "$env:USERPROFILE\.agents\skills",
    [switch]$DryRun,
    [switch]$NoBackup,
    [switch]$Help,
    [switch]$SkipMemorixRefresh,
    [switch]$ForceMemorixRefresh
)

if ($Help) {
    Write-Host "Usage: sync.ps1 [options]`n`nOptions:`n  -Source <path>   Source skills directory (default: ~\.agents\skills)`n  -DryRun          Print the plan without modifying the filesystem`n  -NoBackup        Do not backup existing directories before replacing`n  -Help            Show this help message`n  -SkipMemorixRefresh  Deprecated compatibility option; no refresh is performed`n  -ForceMemorixRefresh Unsupported; use official Memorix setup/upgrade"
    exit 0
}

if ($ForceMemorixRefresh) {
    Write-Error "-ForceMemorixRefresh 已停用；请使用 Memorix 官方 setup/升级命令。"
    exit 1
}
if ($SkipMemorixRefresh) {
    Write-Warning "-SkipMemorixRefresh 已停用；同步器已不再刷新 Memorix skills。"
}

$platforms = @(
    @{ Name = "WorkBuddy"; Path = "$env:USERPROFILE\.workbuddy\skills" },
    @{ Name = "WorkBuddy 国际版"; Path = "$env:USERPROFILE\.workbuddy-ai\skills" },
    @{ Name = "QoderWork"; Path = "$env:USERPROFILE\.qoderworkcn\skills" },
    @{ Name = "Kimi Work"; Path = "$env:USERPROFILE\AppData\Roaming\kimi-desktop\daimon-share\daimon\skills" },
    @{ Name = "CodeBuddy"; Path = "$env:USERPROFILE\.codebuddy\skills" },
    @{ Name = "Qoder"; Path = "$env:USERPROFILE\.qoder\skills" }
)

if (-not (Test-Path -Path $Source -PathType Container)) {
    Write-Error "Source directory does not exist: $Source"
    exit 1
}

function New-DirectoryLink($target, $linkPath) {
    try {
        New-Item -ItemType SymbolicLink -Path $linkPath -Target $target -ErrorAction Stop | Out-Null
    }
    catch {
        New-Item -ItemType Junction -Path $linkPath -Target $target -ErrorAction Stop | Out-Null
    }
}

$exitCode = 0
foreach ($platform in $platforms) {
    $skillsDir = $platform.Path
    $result = [PSCustomObject]@{
        Platform = $platform.Name
        SkillsDir = $skillsDir
        Status = "skipped"
        PreviousType = $null
        BackupPath = $null
        Error = $null
    }

    try {
        $parent = Split-Path -Parent $skillsDir
        if (-not (Test-Path -Path $parent)) {
            if (-not $DryRun) {
                New-Item -ItemType Directory -Path $parent -Force -ErrorAction Stop | Out-Null
            }
        }

        $item = Get-Item -LiteralPath $skillsDir -Force -ErrorAction SilentlyContinue
        if ($null -eq $item) {
            if (-not $DryRun) {
                New-DirectoryLink $Source $skillsDir
            }
            $result.Status = "created"
        }
        elseif ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
            $currentTarget = $item.Target
            if ($currentTarget -eq $Source) {
                $result.Status = "skipped"
            }
            else {
                $result.PreviousType = "symlink"
                if (-not $DryRun) {
                    Remove-Item -LiteralPath $skillsDir -Force -ErrorAction Stop
                    New-DirectoryLink $Source $skillsDir
                }
                $result.Status = "replaced"
            }
        }
        elseif ($item.PSIsContainer) {
            $result.PreviousType = "directory"
            if (-not $DryRun) {
                if (-not $NoBackup) {
                    $backupPath = "$skillsDir.bak.$(Get-Date -Format yyyyMMddHHmmss)-$([System.Guid]::NewGuid())"
                    Move-Item -LiteralPath $skillsDir -Destination $backupPath -ErrorAction Stop
                    $result.BackupPath = $backupPath
                }
                else {
                    Remove-Item -LiteralPath $skillsDir -Recurse -Force -ErrorAction Stop
                }
                New-DirectoryLink $Source $skillsDir
            }
            $result.Status = "replaced"
        }
        else {
            # Regular file
            $result.PreviousType = "file"
            if (-not $DryRun) {
                Remove-Item -LiteralPath $skillsDir -Force -ErrorAction Stop
                New-DirectoryLink $Source $skillsDir
            }
            $result.Status = "replaced"
        }
    }
    catch {
        $exitCode = 1
        $result.Status = "error"
        $result.Error = $_.Exception.Message
    }

    $result | ConvertTo-Json -Compress
}
exit $exitCode
