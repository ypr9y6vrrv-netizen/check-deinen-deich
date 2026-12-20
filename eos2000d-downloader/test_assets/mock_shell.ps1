# Nachbau von Shell.Application für Tests unter Linux
function New-FI($name,$path,$isFolder,$children,$srcFile,$noExt){
  $o=[pscustomobject]@{Name=$name;Path=$path;IsFolder=$isFolder;IsFileSystem=$false;Size=0;ModifyDate=(Get-Date '2026-12-18T10:30:00');GetFolder=$null;Src=$srcFile}
  if($isFolder){ $o.GetFolder=([pscustomobject]@{kids=$children} | Add-Member -MemberType ScriptMethod -Name Items -Value {$this.kids} -PassThru) }
  else { $o.Size=(Get-Item $srcFile).Length }
  $o | Add-Member -MemberType ScriptMethod -Name ExtendedProperty -Value { param($k) if($this.NoExt){'.CR2'}else{$null} } -PassThru | Add-Member -NotePropertyName NoExt -NotePropertyValue $noExt -PassThru
}
$base='::{20D04FE0}\\?\usb#vid_04a9&pid_32c9#1234#{6ac27878}\SID-{10001,,1}'
$src=$env:MOCK_SRC
$f1=New-FI 'IMG_0001' "$base\DCIM\100CANON\IMG_0001.JPG" $false $null "$src/IMG_0001.JPG" $false
$f2=New-FI 'MVI_0002' "$base\DCIM\100CANON\MVI_0002.MOV" $false $null "$src/MVI_0002.MOV" $false
$f3=New-FI 'IMG_0003' "$base\DCIM\100CANON\IMG_0003" $false $null "$src/IMG_0003.CR2" $true   # Pfad ohne Endung -> ExtendedProperty
$d100=New-FI '100CANON' "$base\DCIM\100CANON" $true @($f1,$f2,$f3) $null $false
$dcim=New-FI 'DCIM' "$base\DCIM" $true @($d100) $null $false
$card=New-FI 'Card' $base $true @($dcim) $null $false
$camera=New-FI 'Canon EOS 2000D' '::{20D04FE0}\\?\usb#vid_04a9' $true @($card) $null $false
$disk=New-FI 'Lokaler Datenträger (C:)' 'C:\' $true @() $null $false; $disk.IsFileSystem=$true
$pcFolder=[pscustomobject]@{} | Add-Member -MemberType ScriptMethod -Name Items -Value {@($disk,$camera)} -PassThru
$global:MockShell=[pscustomobject]@{} |
  Add-Member -MemberType ScriptMethod -Name NameSpace -Value { param($x)
     if($x -eq 17){ return $pcFolder }
     $dest=$x; return ([pscustomobject]@{dest=$dest} | Add-Member -MemberType ScriptMethod -Name CopyHere -Value { param($item,$flags)
        # asynchron wie echte MTP-Kopie: Datei erscheint, wächst, wird fertig
        $leaf=[IO.Path]::GetFileName($item.Src) ; $t=Join-Path $this.dest $leaf
        Start-Job -ScriptBlock { param($s,$t) $b=[IO.File]::ReadAllBytes($s); $fs=[IO.File]::Open($t,'Create','Write','None'); $h=[int]($b.Length/3); $fs.Write($b,0,$h); $fs.Flush(); Start-Sleep -Milliseconds 700; $fs.Write($b,$h,$b.Length-$h); $fs.Close() } -ArgumentList $item.Src,$t | Out-Null
     } -PassThru) } -PassThru
function New-Object { param($TypeName,$ComObject) if($ComObject){ $global:MockShell } else { Microsoft.PowerShell.Utility\New-Object -TypeName $TypeName } }
