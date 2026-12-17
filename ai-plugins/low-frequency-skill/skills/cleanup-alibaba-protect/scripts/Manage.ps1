param([ValidateSet('Install','Restore','Check','Status','Test')]$Mode='Status', [string]$DataDirectory)
$ErrorActionPreference='Stop'
$LibraryOnly=$true
$savePath=$env:PSModulePath; . "$PSScriptRoot\Check.ps1"; $env:PSModulePath=$savePath
$id='Local-AliGuard-20261217'
$tag='AliGuard local v1 / 20261217'

$exe='C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
$body=Get-Content "$PSScriptRoot\Check.ps1" -Raw
$arg='-NoProfile -NonInteractive -WindowStyle Hidden -Command "'+$body+'"'
function Get-Task {Get-ScheduledTask -TaskPath '\' | Where-Object TaskName -eq $id}
function Show-Guard {
 $t=Get-Task
 if($t){$i=$t|Get-ScheduledTaskInfo;"自动检查 $($t.State)   上次执行 $($i.LastRunTime)   结果 $($i.LastTaskResult)";if($t.Actions.Arguments.Replace(([char]13).ToString(),'') -ne $arg.Replace(([char]13).ToString(),'')){'注意：任务与本地源码不同'}}elseif(Test-Path $state){'任务不可见或缺失，请查看最近检查时间'}else{'自动检查未安装'}
 foreach($n in $names){$on=(Test-Path "$base\$n") -and (Get-Item "$base\$n").GetValue('Debugger') -eq $stub;"$n 拦截配置 $on"}
 if(Test-Path $stub){'警告：拦截目标意外存在，请立即还原'}
 foreach($n in 'AlibabaProtect','AliPaladin'){"$n 已注册 $(Test-Path ('HKLM:\SYSTEM\CurrentControlSet\Services\'+$n))"}
 if(Test-Path $state){$v=Get-ItemProperty $state;"最近检查 $($v.LastCheck)";if($v.History){'最近异常';$v.History | Select-Object -Last 5}}
}
if($Mode -eq 'Test'){
 $ok='C:\Program Files (x86)\AlibabaProtect\1.0.70.3194\AlibabaProtect.exe'
 if((Get-KnownTarget AlibabaProtect ('"'+$ok+'"')) -ne $ok -or (Get-KnownTarget AlibabaProtect ($ok+' /other')) -or (Get-KnownTarget AlibabaProtect 'D:\Other\AlibabaProtect.exe') -or !(Get-KnownTarget AliPaladin '\??\C:\Windows\system32\drivers\AliPaladinEx64.sys') -or (Get-KnownTarget AliPaladin 'C:\Windows\System32\drivers\Other.sys') -or (Test-Identity AlibabaProtect $exe) -or (Test-Identity AliPaladin $exe)){throw 'identity tests failed'}
 if($body.Contains('"') -or $arg.Length -gt 30000){throw 'action quoting'}
 [void][scriptblock]::Create($body)
 '路径、签名、哈希拒绝、任务语法检查通过';return
}
if($Mode -eq 'Status'){Show-Guard;return}
if(!([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw '需要管理员权限'}
if($Mode -in 'Install','Restore'){
 if(!$DataDirectory -or $DataDirectory -notmatch '^[a-zA-Z]:[\\/]' -or !(Test-Path -LiteralPath $DataDirectory -PathType Container)){throw '需要已存在的本机独立备份目录'}
 $dir=Get-Item -LiteralPath $DataDirectory
 if(!$dir.Parent -or $dir.FullName.StartsWith((Split-Path $PSScriptRoot),[StringComparison]::OrdinalIgnoreCase)){throw '备份必须位于技能包外的专用目录'}
 $DataDirectory=$dir.FullName
 while($dir){if($dir.Attributes -band 1024){throw '备份路径不能使用链接'};$dir=$dir.Parent}
 $backup=Join-Path $DataDirectory 'Backup.json'
}
function Undo-Guard {
 $t=Get-Task
 if($t -and $t.Description -ne $tag){throw '任务来源冲突'}
 if(!(Test-Path $state) -or (Get-ItemProperty $state).OwnerTag -ne $tag){throw '缺少安装标识，停止操作'}
 Set-ItemProperty $state Active 0
 if($t){
  $t|Disable-ScheduledTask|Out-Null
  $com=New-Object -ComObject Schedule.Service
  $com.Connect()
  $job=$com.GetFolder('\').GetTask($id)
  for($j=0;$j -lt 40 -and $job.GetInstances(0).Count -gt 0;$j++){Start-Sleep -Milliseconds 250}
  if($job.GetInstances(0).Count -gt 0){throw '任务仍在退出，请稍后再次还原'}
  $t|Unregister-ScheduledTask -Confirm:$false
 }
 foreach($n in $names){
  $key="$base\$n"
  if(Test-Path $key){
   $item=Get-Item $key
   if($item.GetValue('Debugger') -eq $stub){Remove-ItemProperty -LiteralPath $key -Name Debugger}
   $item=Get-Item $key
   if(!$item.ValueCount -and !$item.SubKeyCount){Remove-Item -LiteralPath $key}
  }
 }
 if(Get-Task){throw '撤销任务失败'}
 foreach($n in $names){if((Test-Path "$base\$n") -and (Get-Item "$base\$n").GetValue('Debugger') -eq $stub){throw '仍有规则'}}
 $data=Get-ItemProperty $state
 if($data.History -or ($data.PSObject.Properties.Name -like 'Backup_*')){
  $data | Select-Object LastCheck,History,Backup_* | ConvertTo-Json -Depth 5 | Out-File -Encoding UTF8 -NoClobber -LiteralPath "$DataDirectory\Archive-$(Get-Date -Format yyyyMMddHHmmssfff).json"
 }
 [Microsoft.Win32.Registry]::LocalMachine.DeleteSubKey('SOFTWARE\AliGuardLocal')
 '已撤销本工具的任务和拦截。没有重新安装旧服务。'
}
if($Mode -eq 'Restore'){Undo-Guard;return}
if($Mode -eq 'Check'){
 $t=Get-Task
 if(!$t -or $t.Description -ne $tag){throw '未安装本工具的检查任务'}
 if($t.Actions.Count -ne 1 -or $t.Actions.Execute -ne $exe -or $t.Actions.Arguments.Replace(([char]13).ToString(),'') -cne $arg.Replace(([char]13).ToString(),'')){throw '任务内容不匹配，请先核对版本'}
 $last=(Get-ItemProperty $state).LastCheck
 $t|Start-ScheduledTask
 Start-Sleep 1
 for($j=0;$j -lt 15 -and (Get-Task).State -eq 'Running';$j++){Start-Sleep 1}
 Show-Guard
 if((Get-ItemProperty $state).LastCheck -eq $last){throw '未确认新的检查记录'}
 exit ($t|Get-ScheduledTaskInfo).LastTaskResult
}
if((Get-Task) -or (Test-Path $state) -or (Test-Path $stub)){throw '已安装或存在同名对象，停止'}
foreach($n in $names){if(Test-Path "$base\$n"){throw "已有配置，拒绝覆盖 $n"}}
if($body.Contains('"') -or $arg.Length -gt 30000){throw 'action quoting'}
[void][scriptblock]::Create($body)
$record=[ordered]@{Created=(Get-Date -Format s);Task=$id;TaskExisted=$false;StateExisted=$false;AbsentIFEO=$names;CheckSHA256=(Get-FileHash "$PSScriptRoot\Check.ps1").Hash}
if(Test-Path -LiteralPath $backup){$backup="$DataDirectory\Backup-$(Get-Date -Format yyyyMMdd-HHmmssfff).json"}
$record|ConvertTo-Json|Out-File -LiteralPath $backup -Encoding UTF8 -NoClobber
if((Get-Content -LiteralPath $backup -Raw|ConvertFrom-Json).AbsentIFEO.Count -ne 3){throw '备份不完整'}
$svc=New-Object -ComObject Schedule.Service
$svc.Connect()
$folder=$svc.GetFolder('\')
$def=$svc.NewTask(0)
$def.RegistrationInfo.Description=$tag
$def.Principal.UserId='SYSTEM'
$def.Principal.LogonType=5
$def.Settings.MultipleInstances=2
$def.Settings.ExecutionTimeLimit='PT2M'
$def.Settings.DisallowStartIfOnBatteries=$false
$def.Settings.StopIfGoingOnBatteries=$false
$def.Settings.StartWhenAvailable=$true
$def.Settings.Priority=7
$tr=$def.Triggers.Create(0)
$tr.Subscription='<QueryList><Query Id="0" Path="System"><Select Path="System">*[System[Provider[@Name="Service Control Manager"] and EventID=7045] and EventData[(Data="Alibaba PC Safe Service" or Data="AlibabaProtect" or Data="AliPaladin")]]</Select></Query></QueryList>'
$tr.Delay='PT15S'
$tr=$def.Triggers.Create(9)
$tr.Delay='PT2M'
$tr=$def.Triggers.Create(2)
$tr.StartBoundary=(Get-Date).Date.AddHours(13).AddMinutes(25).ToString('s')
$tr.DaysInterval=1
$act=$def.Actions.Create(0)
$act.Path=$exe
$act.Arguments=$arg
$act.WorkingDirectory='C:\Windows\System32'
[Microsoft.Win32.Registry]::LocalMachine.CreateSubKey('SOFTWARE\AliGuardLocal').Close()
New-ItemProperty $state OwnerTag -Value $tag | Out-Null
try{
 New-ItemProperty $state Active -PropertyType DWord -Value 1 | Out-Null
 New-ItemProperty $state History -PropertyType MultiString -Value ([string[]]@())|Out-Null
 foreach($n in $names){
  New-Item "$base\$n"|Out-Null
  New-ItemProperty "$base\$n" Debugger -Value $stub|Out-Null
  if((Get-Item "$base\$n").GetValue('Debugger') -ne $stub){throw "写入未生效 $n"}
 }
 $registered=$folder.RegisterTaskDefinition($id,$def,2,'SYSTEM',$null,5)
 if($registered.Definition.Actions.Item(1).Arguments.Replace($([char]13).ToString(),'') -ne $arg.Replace($([char]13).ToString(),'')){throw '任务回读不一致'}
 $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
 $acl=$registered.GetSecurityDescriptor(4)
 if($acl -notmatch '^D:'){throw '任务权限格式异常'}
 $registered.SetSecurityDescriptor(($acl+'(A;;GR;;;'+$sid+')'),0)
 [void]$registered.Run($null)
 for($j=0;$j -lt 60;$j++){
  Start-Sleep -Milliseconds 250
  if((Get-ItemProperty $state).LastCheck -and $registered.GetInstances(0).Count -eq 0){break}
 }
 if(!(Get-ItemProperty $state).LastCheck -or $registered.LastTaskResult -notin 0,1 -or $registered.GetInstances(0).Count -gt 0){throw "检查未回写 $($registered.LastTaskResult)"}
 '安装与首次执行已完成'
}catch{$why=$_;Undo-Guard;throw $why}
