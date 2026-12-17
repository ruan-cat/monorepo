# Windows PowerShell 5.1. No task execution, elevation, installation or remediation.
$ErrorActionPreference = 'Stop'
try {
    if (![Environment]::Is64BitProcess -or $env:SystemRoot -ne 'C:\Windows') { throw '需要 64 位 Windows PowerShell 和标准系统目录' }
    $libraryOnly = $true
    $modules = $env:PSModulePath
    try { . "$PSScriptRoot\Check.ps1" } finally { $env:PSModulePath = $modules }
    $task = Get-ScheduledTask -TaskPath '\' | Where-Object TaskName -eq 'Local-AliGuard-20261217'
    $config = if (Test-Path $state) { Get-ItemProperty $state }
    $rules = @()
    $conflicts = @()
    foreach ($name in $names) {
        if (Test-Path "$base\$name") {
            if ((Get-Item "$base\$name").GetValue('Debugger') -ceq $stub) { $rules += $name }
            else { $conflicts += $name }
        }
    }
    $services = @(foreach ($name in 'AlibabaProtect','AliPaladin') {
        $key = "HKLM:\SYSTEM\CurrentControlSet\Services\$name"
        if (Test-Path $key) {
            $values = Get-ItemProperty $key
            $path = Get-KnownTarget $name $values.ImagePath
            [ordered]@{ name=$name; knownPath=[bool]$path; pending=($values.DeleteFlag -eq 1) }
        }
    })
    $processes = @(Get-Process | Where-Object { ($_.ProcessName + '.exe') -in $names } | Select-Object -ExpandProperty ProcessName -Unique)
    $files = @('C:\Program Files (x86)\AlibabaProtect','C:\ProgramData\Alibaba\AlibabaProtectDT','C:\Windows\System32\drivers\AliPaladinEx64.sys' | Where-Object { Test-Path -LiteralPath $_ })
    $matchesTask = $false
    if ($task) {
        $info = $task | Get-ScheduledTaskInfo
        $body = Get-Content -LiteralPath "$PSScriptRoot\Check.ps1" -Raw
        $expected = '-NoProfile -NonInteractive -WindowStyle Hidden -Command "' + $body + '"'
        $matchesTask = $task.Description -eq 'AliGuard local v1 / 20261217' -and
            $task.Actions.Count -eq 1 -and $task.Actions.Execute -eq 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe' -and
            ($task.Actions.Arguments -replace '\r','') -ceq ($expected -replace '\r','') -and
            $task.Principal.UserId -in 'SYSTEM','S-1-5-18' -and $task.Triggers.Count -eq 3
    }
    $reason = if ($conflicts.Count -or (Test-Path $stub)) { 'CONFLICT' }
        elseif (!$task -and !$config -and !$rules.Count) { 'NOT_INSTALLED' }
        elseif (!$matchesTask -or $config.OwnerTag -ne 'AliGuard local v1 / 20261217' -or $config.Active -ne 1 -or $rules.Count -ne 3 -or $task.State -ne 'Ready') { 'REVIEW' }
        elseif ($info.LastTaskResult -ne 0 -or !$config.LastCheck -or ([datetime]($config.LastCheck.Split(' ')[0])) -lt (Get-Date).AddHours(-48)) { 'REVIEW' }
        else { 'READY' }
    $finding = if ($services.pending -contains $true) { 'PENDING_REBOOT' }
        elseif ($services.knownPath -contains $false) { 'UNKNOWN_PATH' }
        elseif ($services.Count) { 'SERVICE_FOUND' }
        elseif ($processes.Count -or $files.Count) { 'TRACES' }
        else { 'CLEAR' }
    [ordered]@{ protection=$reason; finding=$finding; taskMatches=$matchesTask; lastCheck=$config.LastCheck
        lastResult=$info.LastTaskResult; rules=$rules; conflicts=$conflicts; services=$services; processes=$processes; traces=$files
    } | ConvertTo-Json -Depth 4
} catch {
    @{protection='UNKNOWN';finding='UNKNOWN';error=$_.Exception.Message} | ConvertTo-Json
    exit 2
}
