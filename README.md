# Homelab Sensor Panel

So I basically rebuilt AIDA64's sensor panel, minus all the junk, and only showing the stuff I actually care about.

![The dashboard](docs/screenshot-480x800.png)

## What it is

A little always-on screen built into my PC case that shows how my two home servers are doing. CPU, RAM, temps, drive space, trash on every drive, plus Uptime Kuma, qBittorrent, Pi-hole, Radarr, Sonarr, Prowlarr and Jellyfin. All on one page, no scrolling. The same page also installs as an app on my phone.

Funny part: I built almost this exact layout about 10 years ago. This time it actually pulls live data from real servers.

## The hardware

Nothing here was bought for this. It's all stuff I had lying around.

- **The screen:** a 480x800 portrait screen I got off AliExpress for like $35 during the pandemic. I bought three of them. I built one into my case and ran a cable to my 3080, so Windows just sees it as another monitor.
- **panda2:** a LattePanda Delta (Celeron N4100, 4 GB RAM) that runs my seedbox: qBittorrent, Radarr, Sonarr, Prowlarr and Pi-hole.
- **cinema:** another LattePanda Delta that runs Jellyfin, Homepage and Uptime Kuma.
- **My main PC:** i9-10980XE, RTX 3080, 128 GB RAM, watercooled. It shows the dashboard in a borderless Chrome window.
- **My phone:** an Android, with the dashboard installed as an app.

## What I wanted

- **No extra load on the servers.** Those little Deltas only have about 3.7 GB of RAM each, so they can't take anything heavy. All the drawing happens on my PC or phone.
- **One page, no scrolling,** big enough to read from across the desk.
- **Dracula colors** with **#1bbfbf** as the accent, and segmented ring gauges.
- **Works on my phone anywhere,** with **no port forwarding.** It all goes through Tailscale.
- **No passwords or keys in the page.** They stay on the server.

## How it works

- **Homepage** on cinema pulls everything together with its built-in widgets.
- **Glances** on panda2 sends its CPU, RAM, temp, disk and trash numbers. It only uses about 100 MB of RAM, and the firewall only lets cinema talk to it.
- **custom.css and custom.js** turn Homepage's normal bars into the segmented rings: 32 segments on the big ones, 20 on the trash ones. They go orange at 80% and red at 90%.
- **A tiny PowerShell script** opens it full-screen on the small monitor every time I log in.
- **Tailscale serve** gives it HTTPS inside my own network, so Android lets me install it as a real app.

## What's in here

- **homepage/:** the dashboard config plus the ring skin (custom.css and custom.js)
- **compose/:** Docker Compose for Homepage and Uptime Kuma
- **glances/:** Docker Compose for Glances, plus the trash-folder config
- **windows-kiosk/:** the script that puts it on the small screen at login
- **homepage.env.example:** fill this in with your own keys, and never commit the real one
- **docs/NOTES.md:** the nerdy details (ring sizes, colors, thresholds, RAM numbers)

All the IPs are placeholders (MEDIA_SERVER_IP, SEEDBOX_IP, your-tailnet.ts.net). Swap in your own.

## Stuff that bit us

- **A leftover test link** sent the kiosk to a dead page, and a kiosk has no back button. Now nothing on the rings is clickable.
- **qBittorrent bans you** if Homepage tries to log in before the password's filled in. Put the password in first.
- **Don't save passwords with sed.** A password with an & in it got scrambled.
- **On Pi-hole's page, "Enable 2FA" sits right next to "Configure app password".** Read before you click.
- **Pin Glances to 4.x,** because Homepage doesn't speak the 5.x API yet.
- **Add every address you'll use** (LAN IP, Tailscale name) to HOMEPAGE_ALLOWED_HOSTS, or you'll just get an error page.

## Thanks

Built on [Homepage](https://gethomepage.dev), [Uptime Kuma](https://github.com/louislam/uptime-kuma), [Glances](https://github.com/nicolargo/glances), [Tailscale](https://tailscale.com) and the [Dracula](https://draculatheme.com) color palette. I came up with the idea, the look and the rules, and Claude did most of the hands-on building.
