# Homelab Sensor Panel

A one-page, always-on status screen for a small homelab. It shows the CPU, RAM, temperature and disk use of two tiny servers as segmented ring gauges, plus the trash on every drive, Uptime Kuma, qBittorrent, Pi-hole, Radarr, Sonarr, Prowlarr and Jellyfin. It runs on a $35 screen built into my gaming PC's case, and the same page installs as an app on my phone.

Basically AIDA64's sensor panel without the bloat, showing only what I actually care about. And it pulls from two Linux boxes instead of the PC it's sitting in.

![The dashboard at 480x800](docs/screenshot-480x800.png)

---

## Why I built it

I run a media server and a seedbox on two LattePanda Deltas. They work great, but the only way to see how they were doing was to open Uptime Kuma or Homepage in a browser tab, or SSH in. I wanted a glance-and-go screen that's always there while my PC is awake.

About ten years ago I built almost exactly this layout as a desktop sensor panel. This is that same idea done properly: live data from real servers, a theme I actually like, and it fits on one screen with no scrolling.

The goals were:

- **Zero extra load on the servers.** Each Delta has about 3.7 GB of usable RAM, so nothing heavy runs on them. All the drawing happens in the browser that shows the page (my PC or my phone).
- **One page, no scrolling** on a 480x800 portrait screen.
- **Readable from across the desk:** big numbers and bright accent colors on a dark background.
- **Works on my phone too,** at home or away, **without port forwarding** and without exposing anything to the internet.
- **No secrets in the browser.** API keys and passwords stay on the server.

## The hardware

| Part | What it is | Role |
|---|---|---|
| **The screen** | 480x800 portrait IPS panel from AliExpress, about $35 during the pandemic (I bought three) | Built into my PC case myself, cabled to the graphics card's video out. Windows sees it as a normal monitor. |
| **Main PC** | i9-10980XE, RTX 3080 FE, 128 GB RAM, watercooled | Shows the dashboard in a borderless Chrome window. Costs roughly 200-400 MB of RAM, which it doesn't notice. |
| **panda2 (seedbox)** | LattePanda Delta: Intel Celeron N4100, 4 GB RAM, 500 GB NVMe, three USB drives | qBittorrent, Radarr, Sonarr, Prowlarr, Pi-hole, and **Glances** for its stats |
| **cinema (media server)** | LattePanda Delta: same board | Jellyfin, **Homepage** (the dashboard itself) and **Uptime Kuma** |
| **Phone** | Android (OnePlus 12) | Same dashboard, installed as an app over Tailscale |

Nothing here was bought for this project. It's all stuff I already had lying around.

## How it fits together

```
 panda2 (seedbox)                         cinema (media server)
 ┌────────────────────────┐   LAN only   ┌──────────────────────────────┐
 │ Glances API :61208     │ ───────────▶ │ Homepage :3000               │
 │  (CPU/RAM/temp/disks,  │  (firewall:  │  + custom.css / custom.js    │
 │   trash folder sizes)  │   cinema     │  (segmented rings, Dracula)  │
 │ qBittorrent, Pi-hole,  │   only)      │ Uptime Kuma :3001            │
 │ Radarr, Sonarr,        │ ───────────▶ │  (status page "homelab")     │
 │ Prowlarr               │              │ Jellyfin :8096               │
 └────────────────────────┘              └──────────────┬───────────────┘
                                                        │
                        ┌───────────────────────────────┴──────────────┐
                        │                                              │
          LAN: http://MEDIA_SERVER_IP:3000           Tailscale (private network, no port forwarding):
                        │                            https://media-server.your-tailnet.ts.net
             ┌──────────┴───────────┐                                   │
             │ Main PC, Chrome kiosk │                       ┌──────────┴──────────┐
             │ on the 480x800 screen │                       │ Phone: installed app │
             └──────────────────────┘                       └─────────────────────┘
```

- **Homepage** collects everything on the server side, using its built-in widgets for Glances, Uptime Kuma, qBittorrent, Pi-hole, the *arr apps and Jellyfin. Keys and passwords live in an env file on the server, never in the page.
- **custom.css + custom.js** (Homepage supports both) restyle its normal bars into segmented ring gauges. That's plain CSS and SVG masks, with no extra libraries or containers.
- **Glances** on the seedbox runs in API-only mode with a 150 MB memory cap. It measured about 96 MB idle and 115 MB at peak with the trash-folder sizes turned on.
- **Tailscale serve** puts the dashboard behind HTTPS inside my tailnet, which is what lets Android install it as a real full-screen app (a WebAPK). No ports are open on the router.

## What's in this repo

| Path | What it is |
|---|---|
| homepage/ | Homepage config: settings.yaml, services.yaml, widgets.yaml, plus the ring skin custom.css and custom.js, and the phone app manifest |
| compose/compose.yaml | Docker Compose for Homepage + Uptime Kuma on the media server |
| homepage.env.example | Every variable Homepage needs, with empty values. Copy it to homepage.env and fill it in. |
| glances/ | Docker Compose for Glances on the seedbox, plus the folders section for the trash rings |
| windows-kiosk/ | The PowerShell script and Startup launcher that open the dashboard full-screen on the small monitor at login |
| docs/NOTES.md | Design notes: ring geometry, colors, thresholds, gotchas, RAM numbers |
| docs/screenshot-480x800.png | What it looks like |

All addresses are placeholders: **MEDIA_SERVER_IP**, **SEEDBOX_IP**, **TAILSCALE_IP**, **your-tailnet.ts.net**. Swap in your own.

## Setting it up

You'll need Docker on both machines, and Tailscale if you want phone access away from home.

### 1. Glances on the seedbox

Copy the glances folder to the seedbox. Change the drive mount lines in docker-compose.yml to your own drives, add the folders section to a copy of Glances' default glances.conf (pointing at each drive's trash folder), then start it:

```
docker compose up -d
```

Glances has no password in API mode, so **only let the media server reach it**:

```
sudo ufw allow from MEDIA_SERVER_IP to any port 61208 proto tcp comment 'Glances for Homepage'
```

### 2. Homepage and Uptime Kuma on the media server

Copy homepage/, compose/ and homepage.env.example to the media server. Then:

1. Copy homepage.env.example to homepage.env, fill in your keys and passwords, and lock it down with chmod 600.
2. Replace the placeholder IPs in the YAML files.
3. In Uptime Kuma, create a **status page** with the slug **homelab** and add your monitors to it. That's what the Kuma row reads.
4. Start it from the compose folder:

```
docker compose up -d
```

### 3. The small screen on Windows

1. Put start-dashboard.ps1 in your user folder and set $url inside it.
2. Put Dashboard.cmd in your Startup folder (press Windows key + R, type **shell:startup**, press Enter).
3. Log out and back in. The dashboard opens full-screen on the smallest non-main monitor. Alt+F4 closes it.

### 4. The phone app (optional, over Tailscale)

1. Enable **HTTPS Certificates** in the Tailscale admin console (DNS page). Note that this puts your machine's name in public certificate logs. Nobody outside your tailnet can reach it, but the name is visible.
2. On the media server:

```
sudo tailscale serve --bg 3000
```

3. On the phone, with Tailscale on, open https://media-server.your-tailnet.ts.net in Chrome. Then tap the three-dot menu, **Add to Home screen**, then **Install**.

## Security choices

- **Nothing is port-forwarded.** Away from home, everything goes through Tailscale.
- **Glances is firewalled** so only the media server can reach it.
- **Secrets stay on the server** in a chmod 600 env file. The browser only ever sees numbers.
- **The kiosk can't be navigated away from.** Ring sections aren't links, and every other link opens in a new window, because a kiosk has no back button.
- **Use a Pi-hole app password,** not your admin login, for the Pi-hole widget.

## Things that bit us (so they don't bite you)

- **Test leftovers in live config.** A placeholder "mock" Glances URL from testing stayed in a link. Clicking the screen sent the kiosk to a dead page with no way back. That's why the rings have no links now.
- **qBittorrent bans you for failed logins.** Homepage kept trying to log in before the password was filled in, and qBittorrent blocked the media server's IP for a while. Fill in credentials *before* enabling the widget.
- **Don't save passwords with sed.** A password containing **&** got silently mangled, because sed treats & as "insert the matched text". Edit the env file with a text editor instead.
- **Pi-hole's "Configure app password" sits right next to "Enable 2FA".** Read the button before you click it.
- **Containers can't always reach the host's own LAN IP.** For Kuma, the widget uses the compose service name (uptime-kuma).
- **Homepage's newer versions check the host name.** Every address you'll use (LAN IP, short name, Tailscale name) must be in HOMEPAGE_ALLOWED_HOSTS, or you get an error page.
- **Glances 5.x changed the API.** Pin 4.x, because Homepage's widget speaks API version 4.
- **Kiosk windows cache hard.** If a style change doesn't show, close the kiosk window and reopen it.

## Credits

Built on [Homepage](https://gethomepage.dev), [Uptime Kuma](https://github.com/louislam/uptime-kuma), [Glances](https://github.com/nicolargo/glances) and [Tailscale](https://tailscale.com). The colors follow the [Dracula](https://draculatheme.com) theme palette, with **#1bbfbf** as the accent.

I designed it and set the goals, look and rules; Claude did most of the hands-on building and testing on the servers.
