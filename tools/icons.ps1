# Generates every web and Android icon / splash from resources/*.png (Windows built-in imaging, no packages)
# Usage: npm run icons
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$res = "$root\android\app\src\main\res"
# Draws the centred part of $src (share = 1 is the full short side) into a $w x $h png
function Save-Image($src, $dst, [int]$w, [int]$h, [double]$share = 1, [bool]$round = $false) {
  $img = [System.Drawing.Image]::FromFile($src)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'; $g.SmoothingMode = 'AntiAlias'
  if ($round) { $p = New-Object System.Drawing.Drawing2D.GraphicsPath; $p.AddEllipse(0, 0, $w, $h); $g.SetClip($p) }
  $k = [Math]::Min($img.Width / $w, $img.Height / $h) * $share
  $cw = $w * $k; $ch = $h * $k
  $from = New-Object System.Drawing.RectangleF ([single](($img.Width - $cw) / 2)), ([single](($img.Height - $ch) / 2)), ([single]$cw), ([single]$ch)
  $to = New-Object System.Drawing.RectangleF 0, 0, $w, $h
  $g.DrawImage($img, $to, $from, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose(); $img.Dispose()
  $bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}
$icon = "$root\resources\icon-only.png"; $front = "$root\resources\icon-foreground.png"; $splash = "$root\resources\splash.png"
foreach ($s in 192, 512) { Save-Image $icon "$root\public\icon-$s.png" $s $s .88 }
if (Test-Path $res) {
  $dens = @{ mdpi = 48; hdpi = 72; xhdpi = 96; xxhdpi = 144; xxxhdpi = 192 }
  foreach ($d in $dens.Keys) {
    $s = $dens[$d]; $f = [int]($s * 2.25)
    Save-Image $icon "$res\mipmap-$d\ic_launcher.png" $s $s .88
    Save-Image $icon "$res\mipmap-$d\ic_launcher_round.png" $s $s .88 $true
    Save-Image $front "$res\mipmap-$d\ic_launcher_foreground.png" $f $f
  }
  Get-ChildItem $res -Recurse -Filter splash.png | ForEach-Object {
    $o = [System.Drawing.Image]::FromFile($_.FullName); $w = $o.Width; $h = $o.Height; $o.Dispose()
    Save-Image $splash $_.FullName $w $h
  }
}
Write-Output 'icons ready'
