$ErrorActionPreference='Stop'
$LibraryOnly=$true
$code=Get-Content "$PSScriptRoot\Check.ps1" -Raw
$code=$code.Replace("'C:\Windows\System32\sc.exe'","'Invoke-FakeService'")
if($code -match 'sc\.exe'){throw 'Live command forbidden'}
. ([scriptblock]::Create($code))
$script:calls=@()
function Invoke-FakeService { $script:calls+=($args -join ' ');$script:LASTEXITCODE=0 }
function Get-ItemProperty { [pscustomobject]@{Active=1;ImagePath=$script:image;Start=2} }
function Get-Item {
 $obj=New-Object PSObject
 $obj|Add-Member ScriptMethod GetValue {if($args[0] -eq 'Debugger'){return $stub};$script:saved}
 $obj|Add-Member ScriptMethod GetValueNames {return @()}
 $obj
}
function New-ItemProperty {param($Name,$Value);$script:saved=$Value}
function Remove-ItemProperty {throw 'unexpected removal'}
function Test-Path {param($Path,$LiteralPath);return ($Path -like '*Image File Execution Options*' -or $Path -like '*\Services\AlibabaProtect')}
function Test-Identity {param($name,$path);return ($path -and $script:trusted)}
function Get-Process {}
$script:image='C:\Program Files (x86)\AlibabaProtect\1.0.70.3194\AlibabaProtect.exe'
$script:trusted=$false
Invoke-Guard
if($script:calls.Count){throw 'Untrusted service touched'}
$script:trusted=$true
Invoke-Guard
if(($script:calls -join ',') -ne 'config AlibabaProtect start= disabled,delete AlibabaProtect' -or !$script:saved){throw 'Unexpected actions'}
'PASS simulated service, snapshot, disable, delete and unknown identity'
