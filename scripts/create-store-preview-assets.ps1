Add-Type -AssemblyName System.Drawing

$repo = Split-Path -Parent $PSScriptRoot
$output = Join-Path $repo 'docs/release/store-assets/draft'
New-Item -ItemType Directory -Path $output -Force | Out-Null

$screenshots = @(
  @{ Source = 'Screenshot 2026-12-18 172041.png'; Target = '01-adventure-gameplay.png' },
  @{ Source = 'partita_link.png'; Target = '02-link-flow.png' },
  @{ Source = 'partita_azioni.png'; Target = '03-game-actions.png' },
  @{ Source = 'partita_effetti.png'; Target = '04-gem-effects.png' }
)
foreach ($item in $screenshots) {
  $source = [System.Drawing.Image]::FromFile((Join-Path $repo "docs/screenshot/$($item.Source)"))
  $rgb = [System.Drawing.Bitmap]::new($source.Width, $source.Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  try {
    $graphics = [System.Drawing.Graphics]::FromImage($rgb)
    try { $graphics.DrawImage($source, 0, 0, $source.Width, $source.Height) } finally { $graphics.Dispose() }
    $rgb.Save((Join-Path $output $item.Target), [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $rgb.Dispose()
    $source.Dispose()
  }
}

$iconSource = Join-Path $repo 'src/assets/ui/fantasy_bg/gearithm-icon-g-main.png'
$iconImage = [System.Drawing.Image]::FromFile($iconSource)
$iconBitmap = [System.Drawing.Bitmap]::new(512, 512)
try {
  $graphics = [System.Drawing.Graphics]::FromImage($iconBitmap)
  try {
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($iconImage, [System.Drawing.Rectangle]::new(0, 0, 512, 512))
  } finally { $graphics.Dispose() }
  $iconBitmap.Save((Join-Path $output 'store-icon-512.png'), [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $iconBitmap.Dispose()
  $iconImage.Dispose()
}

$screenPath = Join-Path $repo 'docs/screenshot/Screenshot 2026-12-18 172041.png'
$logoPath = Join-Path $repo 'src/assets/ui/fantasy_bg/Gearithm_title.png'
$screenImage = [System.Drawing.Image]::FromFile($screenPath)
$logoImage = [System.Drawing.Image]::FromFile($logoPath)
$feature = [System.Drawing.Bitmap]::new(1024, 500, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
try {
  $graphics = [System.Drawing.Graphics]::FromImage($feature)
  try {
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.Clear([System.Drawing.Color]::FromArgb(14, 23, 31))
    $screenSource = [System.Drawing.Rectangle]::new(12, 340, 645, 650)
    $screenTarget = [System.Drawing.Rectangle]::new(525, 0, 499, 500)
    $graphics.DrawImage($screenImage, $screenTarget, $screenSource, [System.Drawing.GraphicsUnit]::Pixel)

    $shadeRect = [System.Drawing.Rectangle]::new(0, 0, 790, 500)
    $shade = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
      $shadeRect,
      [System.Drawing.Color]::FromArgb(255, 13, 19, 28),
      [System.Drawing.Color]::FromArgb(0, 13, 19, 28),
      [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
    )
    try { $graphics.FillRectangle($shade, $shadeRect) } finally { $shade.Dispose() }

    $seamRect = [System.Drawing.Rectangle]::new(500, 0, 170, 500)
    $seam = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
      $seamRect,
      [System.Drawing.Color]::FromArgb(220, 13, 19, 28),
      [System.Drawing.Color]::FromArgb(0, 13, 19, 28),
      [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
    )
    try { $graphics.FillRectangle($seam, $seamRect) } finally { $seam.Dispose() }

    $logoTarget = [System.Drawing.Rectangle]::new(32, 169, 482, 161)
    $graphics.DrawImage($logoImage, $logoTarget)
    $gold = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(190, 185, 140, 62), 3)
    try {
      $graphics.DrawLine($gold, 38, 365, 475, 365)
    } finally { $gold.Dispose() }
  } finally { $graphics.Dispose() }
  $feature.Save((Join-Path $output 'feature-1024x500.png'), [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $feature.Dispose()
  $screenImage.Dispose()
  $logoImage.Dispose()
}

Write-Output "Store preview assets written to $output"
