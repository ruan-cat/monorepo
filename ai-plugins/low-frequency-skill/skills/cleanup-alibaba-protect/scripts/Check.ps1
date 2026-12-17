$ErrorActionPreference='Stop'
$env:PSModulePath=$PSHOME+'\Modules'
$state='HKLM:\SOFTWARE\AliGuardLocal'
$base='HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Image File Execution Options'
$names='AlibabaProtect.exe','AlibabaProtectCon.exe','AliProtectUpdate.exe'
$stub='C:\Windows\System32\BLOCKED-By-Admin-No-Exec.exe'
function Get-KnownTarget($name,$raw){
 if($name -eq 'AlibabaProtect' -and $raw -match '^(\x22?)(C:\\Program Files \(x86\)\\AlibabaProtect\\\d+\.\d+\.\d+\.\d+\\AlibabaProtect\.exe)\1$'){return $Matches[2]}
 if($name -eq 'AliPaladin' -and $raw -match '^(?:\\\?\?\\)?C:\\Windows\\System32\\drivers\\AliPaladinEx64\.sys$'){return 'C:\Windows\System32\drivers\AliPaladinEx64.sys'}
}
function Test-Identity($name,$path){
 if(!$path -or !(Test-Path -LiteralPath $path -PathType Leaf)){return $false}
 $i=Get-Item -LiteralPath $path
 while($i){if($i.Attributes -band 1024){return $false};if($i -is [IO.FileInfo]){$i=$i.Directory}else{$i=$i.Parent}}
 if($name -eq 'AliPaladin'){return (Get-FileHash -LiteralPath $path).Hash -eq '59328B23A80134615D4830FEB02DEA3DB3EBE36F03C63565A518EDC672DBC253'}
 $s=Get-AuthenticodeSignature -LiteralPath $path
 return ($s.Status -eq 'Valid' -and $s.SignerCertificate.Subject.StartsWith('CN='+[char]34+'ALIBABA (CHINA) NETWORK TECHNOLOGY CO.,LTD.'+[char]34))
}
function Invoke-Guard {
 $log=@()
 if((Get-ItemProperty $state).Active -ne 1){return}
 if(Test-Path -LiteralPath $stub){throw 'Unexpected IFEO target file'}
 foreach($n in $names){
  if(!(Test-Path ($base+'\'+$n)) -or (Get-Item ($base+'\'+$n)).GetValue('Debugger') -ne $stub){$log+=('规则缺失 '+$n)}
 }
 foreach($n in 'AlibabaProtect','AliPaladin'){
  $k='HKLM:\SYSTEM\CurrentControlSet\Services\'+$n
  if(!(Test-Path $k)){continue}
  $v=Get-ItemProperty $k
  if($v.DeleteFlag -eq 1){$log+=('等待重启 '+$n);continue}
  $path=Get-KnownTarget $n $v.ImagePath
  if(!(Test-Identity $n $path) -or $v.ImagePath -cne (Get-ItemProperty $k).ImagePath){$log+=('身份未确认，保留 '+$n);continue}
  if((Get-ItemProperty $state).Active -ne 1){return}
  $before=$v | Select-Object ImagePath,DisplayName,Type,Start,ErrorControl,ObjectName,Group,DependOnService,Description,FailureActions | ConvertTo-Json -Compress
  $old=@((Get-Item $state).GetValueNames() | Where-Object {$_ -match '^Backup_(AliPaladin|AlibabaProtect)_\d{17}$'} | Sort-Object)
  if($old.Count -ge 30){Remove-ItemProperty $state -Name $old[0]}
  $snap='Backup_'+$n+'_'+(Get-Date -Format yyyyMMddHHmmssfff)
  New-ItemProperty $state -Name $snap -Value $before | Out-Null
  if((Get-Item $state).GetValue($snap) -cne $before){throw 'Service snapshot failed'}
  if((Get-ItemProperty $state).Active -ne 1 -or $v.ImagePath -cne (Get-ItemProperty $k).ImagePath){throw 'Configuration changed'}
  $sc='C:\Windows\System32\sc.exe'
  & $sc config $n start= disabled | Out-Null
  if($LASTEXITCODE){$log+=('禁用失败 '+$n+' '+$LASTEXITCODE);continue}
  if((Get-ItemProperty $state).Active -ne 1 -or $v.ImagePath -cne (Get-ItemProperty $k).ImagePath -or !(Test-Identity $n $path)){throw 'Target changed before delete'}
  & $sc delete $n | Out-Null
  $log+=('已禁用，删除请求 '+$n+' 返回 '+$LASTEXITCODE+'，请复查重启状态')
 }
 if(Get-Process -Name AlibabaProtect,AliProtectUpdate,AlibabaProtectCon -ErrorAction SilentlyContinue){$log+='检测到相关进程，请复核'}
 foreach($p in 'C:\Program Files (x86)\AlibabaProtect','C:\ProgramData\Alibaba\AlibabaProtectDT','C:\Windows\System32\drivers\AliPaladinEx64.sys'){
  if(Test-Path -LiteralPath $p){$log+=('残留待复核 '+$p)}
 }
 $log
}
if($LibraryOnly){return}
$failed=$false
try{$notes=@(Invoke-Guard)}catch{$failed=$true;$notes=@('检查出错 '+$_.Exception.Message)}
if((Get-ItemProperty $state).Active -ne 1){exit 2}
$stamp=Get-Date -Format s
$msg='正常，未发现服务、进程或指定残留'
if($notes.Count){$msg=$notes -join ' / '}
Set-ItemProperty $state LastCheck ($stamp+' '+$msg)
if($notes.Count){
 $history=@((Get-ItemProperty $state).History)+@(($stamp+' '+$msg))
 Set-ItemProperty $state History -Value ([string[]]($history | Select-Object -Last 30))
 if($failed){exit 3}
 exit 1
}
exit 0
