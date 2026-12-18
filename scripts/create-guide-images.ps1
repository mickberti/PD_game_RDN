Add-Type -AssemblyName System.Drawing

$repo = Split-Path -Parent $PSScriptRoot
$output = Join-Path $repo 'src/assets/tutorial'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$images = @(
  @{ Source = 'Screenshot 2026-12-18 172041.png'; Target = 'core-gameplay.jpg' },
  @{ Source = 'partita_effetti.png'; Target = 'gem-effects.jpg' },
  @{ Source = 'partita_azioni.png'; Target = 'game-actions.jpg' },
  @{ Source = 'partita_link.png'; Target = 'link-flow.jpg' }
)
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$parameters = [System.Drawing.Imaging.EncoderParameters]::new(1)
$parameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]88)
try {
  foreach ($item in $images) {
    $image = [System.Drawing.Image]::FromFile((Join-Path $repo "docs/screenshot/$($item.Source)"))
    try { $image.Save((Join-Path $output $item.Target), $jpeg, $parameters) } finally { $image.Dispose() }
  }

  $menu = [System.Drawing.Image]::FromFile((Join-Path $repo 'docs/screenshot/home_menu.png'))
  $modes = [System.Drawing.Bitmap]::new(628, 575)
  try {
    $graphics = [System.Drawing.Graphics]::FromImage($modes)
    try {
      $graphics.Clear([System.Drawing.Color]::FromArgb(13, 22, 18))
      $graphics.DrawImage($menu, [System.Drawing.Rectangle]::new(0, 0, 628, 278), [System.Drawing.Rectangle]::new(23, 189, 628, 278), [System.Drawing.GraphicsUnit]::Pixel)
      $graphics.DrawImage($menu, [System.Drawing.Rectangle]::new(0, 296, 628, 279), [System.Drawing.Rectangle]::new(23, 809, 628, 279), [System.Drawing.GraphicsUnit]::Pixel)
    } finally { $graphics.Dispose() }
    $modes.Save((Join-Path $output 'game-modes.jpg'), $jpeg, $parameters)
  } finally {
    $modes.Dispose()
    $menu.Dispose()
  }
} finally { $parameters.Dispose() }

Write-Output "Guide images written to $output"
