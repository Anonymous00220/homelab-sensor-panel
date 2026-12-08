# Sensor panel: design notes

A one-page Homepage dashboard for a 480x800 touch screen and a phone (checked at 412x915),
watching a media server and a seedbox (labelled `cinema` and `panda2` in the config).

## Versions
- Homepage v2.6.0 (gethomepage), Uptime Kuma 2.5.6, Glances 4.5.10 (API v4) on the seedbox

## Segmented ring gauges
- No new elements or libraries: `custom.js` sets data attributes and CSS variables, `custom.css` draws.
- Each ring is a `conic-gradient` (lit angle `--deg`, colour `--c`) cut by an SVG mask built in `custom.js`.
- System rings: 32 segments, 4.5 degree gaps, 78px (72px on screens up to 440px).
- Trash rings: 20 segments, 7 degree gaps, 46px.
- Mask geometry (viewBox 100): outer radius 50, inner radius about 39, ends rounded with a 1.2 radius.
- Lit segments = value rounded to the nearest segment; anything above 0 lights at least 1.

## Colours (Dracula base)
| Use | Colour |
|---|---|
| Page and ring disc | #282a36 |
| Cards and empty segments | #44475a |
| Numbers | #f8f8f2 |
| Labels and lit segments | #1bbfbf |
| Warning | #ffb86c |
| Error | #ff5555 |

## Thresholds
- Usage and trash rings: orange from 80%, red from 90%.
- Temperature: shown in Fahrenheit (`units: imperial`). The ring fills against 221 F
  (105 C, the Intel N4100 critical temperature); orange from 176 F (80 C), red from 194 F (90 C).
  Change `CRIT_F` for a different CPU.
- Trash rings: trash folder size as a percentage of its drive, GB in the middle.

## Kiosk link safety
A kiosk has no back button. Ring sections have their links removed and `pointer-events: none`;
every other link opens with `target="_blank"`.

## Cache-busting
Homepage generates the `custom.css` / `custom.js` links itself, so no `?v=` can be added.
Both files are served with an ETag, so a normal reload should pick up changes.
An already open page does not reload by itself.

## Setup gotchas
- The order of `disk:` in `widgets.yaml` must match `DISKS` in `custom.js`; the Glances folder list
  must match `TRASH` (order and mount points).
- Containers may not reach the host's own LAN address: use the compose service name (`uptime-kuma`).
- qBittorrent bans an address after repeated failed logins, so set the credentials before enabling the widget.
- Icons are Homepage's built-in ones.

## RAM (3.7 GB media server)
| | Available RAM | Homepage container |
|---|---|---|
| Before the redesign | 1881 MB | 135 MiB |
| Just after the first redesign (about 1 min after restart) | 1891 MB | 110 MiB |
| Today, in normal use | 1341 MB | 150 MiB |

Uptime Kuma currently uses about 143 MiB. "Available" also moves with everything else on the machine,
so the last row is not the cost of the dashboard alone.
