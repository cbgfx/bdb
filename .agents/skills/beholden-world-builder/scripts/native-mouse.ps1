# Posts Windows mouse messages to the windows of one Firefox process tree, so a test goes through Firefox's native widget code
# (contextmenu after the release, as a person's mouse gives) without moving the real cursor. Driven by firefox.mjs.
# Reads lines from stdin: <window title part>|<message>|<screen x>|<screen y>   message: move ldown lup rdown rup
param([int]$RootPid)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class BwbMouse{
 public delegate bool CB(IntPtr h,IntPtr l);
 [StructLayout(LayoutKind.Sequential)]public struct PT{public int x,y;}
 [DllImport("user32.dll")]static extern bool EnumWindows(CB c,IntPtr l);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]static extern bool ScreenToClient(IntPtr h,ref PT p);
 [DllImport("user32.dll")]static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
 [DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr v);
 [DllImport("user32.dll")]static extern short GetAsyncKeyState(int k);
 // Firefox adds the real mouse's buttons to every event, so a press waits until the person at the machine holds none
 public static void WaitFree(){int calm=0;for(int i=0;i<600&&calm<6;i++){calm=GetAsyncKeyState(1)<0||GetAsyncKeyState(2)<0||GetAsyncKeyState(4)<0?0:calm+1;System.Threading.Thread.Sleep(15);}}
 public static void Aware(){SetProcessDpiAwarenessContext((IntPtr)(-4));}
 public static IntPtr Find(HashSet<uint> pids,string title){IntPtr r=IntPtr.Zero;EnumWindows((h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(!pids.Contains(p)||!IsWindowVisible(h))return true;var s=new StringBuilder(300);GetWindowText(h,s,300);if(!s.ToString().StartsWith(title))return true;r=h;return false;},IntPtr.Zero);return r;}
 public static void Send(IntPtr h,uint m,int w,int x,int y){var p=new PT{x=x,y=y};ScreenToClient(h,ref p);PostMessage(h,m,(IntPtr)w,(IntPtr)((p.y<<16)|(p.x&0xffff)));}
}
'@
[BwbMouse]::Aware()
$all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId
$pids = New-Object 'System.Collections.Generic.HashSet[uint32]'; [void]$pids.Add([uint32]$RootPid)
do { $n = $pids.Count; foreach ($p in $all) { if ($pids.Contains([uint32]$p.ParentProcessId)) { [void]$pids.Add([uint32]$p.ProcessId) } } } while ($pids.Count -gt $n)
[Console]::Out.WriteLine('ready')
$held = 0
while ($null -ne ($line = [Console]::In.ReadLine())) {
 $a = $line.Split('|'); $h = [BwbMouse]::Find($pids, $a[0])
 if ($h -eq [IntPtr]::Zero) { [Console]::Out.WriteLine('nowindow'); continue }
 $x = [int]$a[2]; $y = [int]$a[3]
 if ($a[1] -like '*down') { [BwbMouse]::WaitFree() }
 switch ($a[1]) {
  'move'  { [BwbMouse]::Send($h, 0x200, $held, $x, $y) }
  'ldown' { $held = 1; [BwbMouse]::Send($h, 0x201, 1, $x, $y) }
  'lup'   { $held = 0; [BwbMouse]::Send($h, 0x202, 0, $x, $y) }
  'rdown' { $held = 2; [BwbMouse]::Send($h, 0x204, 2, $x, $y) }
  'rup'   { $held = 0; [BwbMouse]::Send($h, 0x205, 0, $x, $y) }
 }
 [Console]::Out.WriteLine('ok')
}
