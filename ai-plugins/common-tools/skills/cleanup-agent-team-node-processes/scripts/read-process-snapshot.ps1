# 把当前 Windows 进程快照写到调用方指定的临时 JSON。
# 监听查询失败时 observation=unknown，调用方不得把它当成没有占用。
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

function Write-Snapshot {
  param($Payload)
  $json = ConvertTo-Json -InputObject $Payload -Depth 5 -Compress
  $utf8 = New-Object System.Text.UTF8Encoding $false
  [System.IO.File]::WriteAllText($OutputPath, $json, $utf8)
}

function New-UnknownSnapshot {
  param([string]$Reason)
  return [pscustomobject]@{
    observation   = "unknown"
    error         = $Reason
    processes     = @()
    listeningPids = @()
  }
}

try {
  Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class WorktreeCleanupProcessCwd {
  const uint PROCESS_QUERY_INFORMATION = 0x0400;
  const uint PROCESS_VM_READ = 0x0010;
  [StructLayout(LayoutKind.Sequential)]
  struct PROCESS_BASIC_INFORMATION {
    public IntPtr Reserved1;
    public IntPtr PebBaseAddress;
    public IntPtr Reserved2_0;
    public IntPtr Reserved2_1;
    public IntPtr UniqueProcessId;
    public IntPtr InheritedFromUniqueProcessId;
  }
  [DllImport("ntdll.dll")]
  static extern int NtQueryInformationProcess(IntPtr handle, int klass, ref PROCESS_BASIC_INFORMATION info, int length, out int returned);
  [DllImport("kernel32.dll", SetLastError = true)]
  static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
  [DllImport("kernel32.dll", SetLastError = true)]
  static extern bool CloseHandle(IntPtr handle);
  [DllImport("kernel32.dll", SetLastError = true)]
  static extern bool ReadProcessMemory(IntPtr handle, IntPtr address, byte[] buffer, int size, out IntPtr read);
  static IntPtr ReadPointer(IntPtr handle, IntPtr address) {
    byte[] buffer = new byte[IntPtr.Size];
    IntPtr read;
    if (!ReadProcessMemory(handle, address, buffer, buffer.Length, out read) || read.ToInt64() != buffer.Length) return IntPtr.Zero;
    return IntPtr.Size == 8 ? (IntPtr)BitConverter.ToInt64(buffer, 0) : (IntPtr)BitConverter.ToInt32(buffer, 0);
  }
  public static string Cwd(int pid) {
    IntPtr handle = OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, false, pid);
    if (handle == IntPtr.Zero) return null;
    try {
      PROCESS_BASIC_INFORMATION info = new PROCESS_BASIC_INFORMATION();
      int returned;
      int status = NtQueryInformationProcess(handle, 0, ref info, Marshal.SizeOf(typeof(PROCESS_BASIC_INFORMATION)), out returned);
      if (status != 0 || info.PebBaseAddress == IntPtr.Zero) return null;
      int paramsOffset = IntPtr.Size == 8 ? 0x20 : 0x10;
      int directoryOffset = IntPtr.Size == 8 ? 0x38 : 0x24;
      IntPtr parameters = ReadPointer(handle, info.PebBaseAddress + paramsOffset);
      if (parameters == IntPtr.Zero) return null;
      int stringSize = IntPtr.Size == 8 ? 16 : 8;
      byte[] text = new byte[stringSize];
      IntPtr read;
      if (!ReadProcessMemory(handle, parameters + directoryOffset, text, text.Length, out read)) return null;
      ushort length = BitConverter.ToUInt16(text, 0);
      IntPtr buffer = IntPtr.Size == 8 ? (IntPtr)BitConverter.ToInt64(text, 8) : (IntPtr)BitConverter.ToInt32(text, 4);
      if (length == 0 || buffer == IntPtr.Zero) return null;
      byte[] chars = new byte[length];
      if (!ReadProcessMemory(handle, buffer, chars, chars.Length, out read)) return null;
      return Encoding.Unicode.GetString(chars);
    } catch {
      return null;
    } finally {
      CloseHandle(handle);
    }
  }
}
"@
}
catch {
  Write-Snapshot (New-UnknownSnapshot "无法读取进程工作目录: $($_.Exception.Message)")
  exit 0
}

try {
  $cim = @(Get-CimInstance -ClassName Win32_Process)
}
catch {
  Write-Snapshot (New-UnknownSnapshot "无法枚举 Win32_Process: $($_.Exception.Message)")
  exit 0
}

$processes = foreach ($proc in $cim) {
  $cwd = $null
  try { $cwd = [WorktreeCleanupProcessCwd]::Cwd([int]$proc.ProcessId) } catch { $cwd = $null }
  [pscustomobject]@{
    pid         = [int]$proc.ProcessId
    ppid        = [int]$proc.ParentProcessId
    name        = [string]$proc.Name
    commandLine = [string]$proc.CommandLine
    cwd         = [string]$cwd
  }
}

$listening = @()
$listenError = $null
try {
  $listening = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique)
}
catch {
  $listenError = $_.Exception.Message
}

if ($listenError) {
  Write-Snapshot (New-UnknownSnapshot "无法查询监听端口: $listenError")
  exit 0
}

Write-Snapshot ([pscustomobject]@{
  observation   = "known"
  error         = $null
  processes     = @($processes)
  listeningPids = @($listening)
})
exit 0
