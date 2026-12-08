# Opens the Homepage dashboard full-screen (kiosk mode) on the small case screen.
# Started at login by Dashboard.cmd in the Windows Startup folder.
# Close the window with Alt+F4; log out and back in (or run Dashboard.cmd) to reopen it.

# Change this to your dashboard address (LAN IP, or your Tailscale https name).
$url = 'http://MEDIA_SERVER_IP:3000'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'

# A separate Chrome profile just for the kiosk, so it never mixes with your normal browsing.
$profileDir = "$env:LOCALAPPDATA\DashboardChrome"

# Wait up to 2 minutes for Homepage to answer (the server may still be booting).
for ($i = 0; $i -lt 24; $i++) {
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5 | Out-Null; break } catch { Start-Sleep -Seconds 5 }
}

# Find the small screen: the smallest monitor that is not the main one.
Add-Type -AssemblyName System.Windows.Forms
$screen = [System.Windows.Forms.Screen]::AllScreens |
    Where-Object { -not $_.Primary } |
    Sort-Object { $_.Bounds.Width * $_.Bounds.Height } |
    Select-Object -First 1
if (-not $screen) { $screen = [System.Windows.Forms.Screen]::PrimaryScreen }
$x = $screen.Bounds.X + 20
$y = $screen.Bounds.Y + 20

Start-Process $chrome -ArgumentList "--user-data-dir=`"$profileDir`"", "--window-position=$x,$y", '--kiosk', '--no-first-run', '--no-default-browser-check', $url
