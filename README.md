# Homelab Sensor Panel

So I basically rebuilt AIDA64's sensor panel, minus all the junk, and only showing the stuff I actually care about. And you don't need fancy gear to do it.

![The dashboard](docs/screenshot-480x800.png)

## Who this is for

Anyone with **cheap, small, or old hardware** who wants to see how their home server is doing without opening ten browser tabs.

My two "servers" are tiny LattePanda Delta boards with 4 GB of RAM each. You can do the same thing with an old laptop or office PC from Goodwill or a thrift store for about $25. If it can run Linux, it can run this.

That's the whole point: **you don't need a big expensive server.**

And it's not just a theory. This whole setup (a media server, a seedbox, ad blocking for the house, monitoring, and this dashboard) runs every day on two boards about the size of a coaster, with 4 GB of RAM each. If it runs on these, it'll run on almost anything.

## What it shows

One screen, no scrolling:

- **Rings** for CPU, RAM, temperature and drive space on each server (they turn orange at 80% and red at 90%)
- **How much trash** is sitting on each drive
- **Uptime Kuma:** what's up and what's down
- Your apps, if you run them: qBittorrent, Pi-hole, Radarr, Sonarr, Prowlarr, Jellyfin

Don't run some of those apps? No problem. Just delete those parts from the config. The rings work on their own.

## What you need

| What | What I used | The cheap way |
|---|---|---|
| A server (or two) | 2x LattePanda Delta | Any old PC or laptop that runs Linux (~$25 at Goodwill) |
| A screen to show it on | A $35 480x800 screen from AliExpress, built into my PC case | Any old monitor, an old tablet, or just your phone |
| A computer to show it from | My Windows PC | Any computer with Chrome |
| Phone (optional) | Android | Any phone with Chrome |

Software is all free: Debian Linux, Docker, Homepage, Glances, Uptime Kuma and Tailscale.

## Words you'll see

- **Server:** just a computer that stays on and runs stuff for you.
- **Docker:** a way to install apps on Linux with one command, each in its own little box so they don't mess with each other.
- **Homepage:** the free app that makes the dashboard page.
- **Glances:** a tiny free app that reads a computer's CPU, RAM, temp and drive use.
- **Uptime Kuma:** a free app that checks if your stuff is up or down.
- **IP address:** your computer's address on your home network, like 192.168.1.50.
- **Tailscale:** a free app that lets your phone reach your home stuff from anywhere, safely, without opening anything to the internet.
- **Kiosk mode:** Chrome full-screen with no tabs or address bar.

## How to set it up

I'll call the computer that shows the page **the dashboard server**, and any other computer you want stats from **the other server**. If you only have one, it can be both.

### Step 1: Install Docker on your server(s)

On each Linux server, open a terminal and run:

```
curl -fsSL https://get.docker.com | sudo sh
```

That downloads Docker's official installer and runs it. It asks for your password.

### Step 2: Find each server's IP address

On each server, run:

```
hostname -I
```

The first number (like 192.168.1.50) is that server's address. Write it down.

### Step 3: Download this project

On the dashboard server:

```
git clone https://github.com/Anonymous00220/homelab-sensor-panel.git
```

That makes a folder called homelab-sensor-panel with everything in it.

### Step 4: Put your addresses in

In the files, my addresses are replaced with placeholder words. Swap them for your own:

- **MEDIA_SERVER_IP:** the dashboard server's address
- **SEEDBOX_IP:** the other server's address (or the same one if you only have one)

This one command swaps them for you in every file. Run it from inside the homelab-sensor-panel folder, using your own addresses:

```
grep -rl "MEDIA_SERVER_IP\|SEEDBOX_IP" . | xargs sed -i "s/MEDIA_SERVER_IP/192.168.1.50/g; s/SEEDBOX_IP/192.168.1.51/g"
```

**One more:** in compose/compose.yaml there's a line with **TAILSCALE_IP**. If you don't use Tailscale, delete that line. If you do, put your server's Tailscale address there. This shows it:

```
tailscale ip -4
```

### Step 5: Glances on the other server

Copy the glances folder over to the other server. In docker-compose.yml, change the lines that start with /mnt/ to match your own drives (or delete them if you only have one drive). Then, inside that folder:

```
docker compose up -d
```

Glances has no password, so only let the dashboard server talk to it:

```
sudo ufw allow from 192.168.1.50 to any port 61208 proto tcp
```

(Use your dashboard server's address. ufw is Linux's firewall.)

### Step 6: Your passwords and keys

Back on the dashboard server, make your own copy of the settings file:

```
cp homepage.env.example homepage.env
```

Open it with nano, a simple text editor:

```
nano homepage.env
```

On the HOMEPAGE_ALLOWED_HOSTS line, put the addresses you'll open the dashboard with (like 192.168.1.50:3000). Fill in the passwords and API keys for the apps you use, and leave the rest blank. Save with Ctrl+O, then Enter, then exit with Ctrl+X.

Then lock it so only you can read it:

```
chmod 600 homepage.env
```

**Never put this file on GitHub or share it.**

### Step 7: Start the dashboard

```
cd compose
```

```
docker compose up -d
```

Now open a browser on any computer at home and go to http://YOUR-DASHBOARD-SERVER-IP:3000

### Step 8: Uptime Kuma (optional)

Go to http://YOUR-DASHBOARD-SERVER-IP:3001, make an account, and add the things you want watched. Then make a **Status Page** and name its slug **homelab**. That's what the dashboard reads.

### Step 9: Put it on a screen

**On Windows (opens by itself every time you log in):**

1. Copy start-dashboard.ps1 from the windows-kiosk folder into your user folder (C:\Users\YourName).
2. Open it in Notepad and change the $url line to your dashboard's address.
3. Press Windows key + R, type **shell:startup**, and press Enter. Copy Dashboard.cmd into the folder that opens.
4. Log out and back in. The dashboard opens full-screen on your smallest extra screen. Alt+F4 closes it.

**Anything else (old tablet, Chromebook, etc.):** just open the address in Chrome and make it full-screen.

### Step 10: On your phone (optional)

**At home:** open the address in Chrome on your phone, tap the three dots, then **Add to Home screen**.

**From anywhere:**

1. Install Tailscale on the dashboard server and your phone, and sign in on both with the same account.
2. In the Tailscale website's admin page, go to **DNS** and turn on **HTTPS Certificates**.
3. On the dashboard server, run:

```
sudo tailscale serve --bg 3000
```

4. On your phone, with Tailscale on, open the https address it gave you in Chrome. Tap the three dots, **Add to Home screen**, then **Install**. Now it's a real app.

No router changes and no port forwarding. Only your own devices can see it.

## Why it's light enough for cheap hardware

- All the drawing happens **in the browser** on the screen you're looking at, not on the server.
- Glances uses about **100 MB of RAM**, and Homepage about **150 MB**.
- The trash check only runs **every 10 minutes**, so it doesn't keep your drives busy.
- Nothing extra to install: the rings are just a style file (custom.css) and a small script (custom.js).

## Stuff that bit us (so it doesn't bite you)

- **Leftover test links:** a test link sent the full-screen dashboard to a dead page, and kiosk mode has no back button. Now nothing on the rings is clickable.
- **qBittorrent locks you out** if the dashboard tries to log in before the password's filled in. Put passwords in first, then start it.
- **Passwords with an & in them** get scrambled if you save them with sed. Use nano instead.
- **On Pi-hole's settings page, "Enable 2FA" is right next to "Configure app password".** Read before you click.
- **Use Glances 4.x, not 5.x.** Homepage doesn't understand the new version yet. The compose file already pins it.
- **"Host validation failed" error?** Add the address you're using to HOMEPAGE_ALLOWED_HOSTS in homepage.env.

## What's in here

- **homepage/:** the dashboard settings plus the ring style (custom.css and custom.js)
- **compose/:** starts Homepage and Uptime Kuma
- **glances/:** starts Glances on the other server
- **windows-kiosk/:** puts the dashboard on a screen when Windows starts
- **homepage.env.example:** a blank template for your passwords
- **docs/NOTES.md:** the nerdy details

## Thanks

Built with [Homepage](https://gethomepage.dev), [Uptime Kuma](https://github.com/louislam/uptime-kuma), [Glances](https://github.com/nicolargo/glances), [Tailscale](https://tailscale.com), and the [Dracula](https://draculatheme.com) colors with #1bbfbf as the accent. I came up with the idea, the look and the rules, and Claude did most of the hands-on building.
