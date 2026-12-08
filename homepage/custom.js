// Turns Homepage's usage bars into ring gauges. Only adds data-* attributes and a CSS
// variable (never new elements), so React refreshes are left alone.
(() => {
  const DISKS = ["/ disk", "media8tb", "videos", "seeddata"]; // order of disk: in widgets.yaml
  const CRIT_F = 221; // 105 C, the N4100 critical temperature (both LattePandas)
  // panda2 trash rings: [name, mount] in the same order as the Glances folders list
  const TRASH = [["root", "/rootfs"], ["media8tb", "/mnt/media8tb"], ["videos", "/mnt/videos"], ["seeddata", "/mnt/seeddata"]];
  let totals = {};
  const loadTotals = () => fetch("/api/widgets/glances?version=4&disk=%2Frootfs&index=0")
    .then((r) => r.json()).then((d) => { (d.fs || []).forEach((f) => { totals[f.mnt_point] = f.size; }); paint(); }).catch(() => {});
  loadTotals();
  setInterval(loadTotals, 600000);
  // segmented HUD rings: an SVG mask of n arcs (small corner radius) over a conic fill
  const mask = (n, gap) => {
    const R = 48.8, r = 40.15, pt = (rad, a) => (50 + rad * Math.sin(a)).toFixed(2) + " " + (50 - rad * Math.cos(a)).toFixed(2);
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = ((i * 360) / n + gap / 2) * (Math.PI / 180), z = (((i + 1) * 360) / n - gap / 2) * (Math.PI / 180);
      const o = 1.2 / R, q = 1.2 / r; // shrink by the stroke radius so the gaps stay even
      d += `M${pt(R, a + o)}A${R} ${R} 0 0 1 ${pt(R, z - o)}L${pt(r, z - q)}A${r} ${r} 0 0 0 ${pt(r, a + q)}Z`;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}" stroke="#000" stroke-width="2.4" stroke-linejoin="round"/></svg>`)}")`;
  };
  document.documentElement.style.setProperty("--seg32", mask(32, 4.5));
  document.documentElement.style.setProperty("--seg20", mask(20, 7));
  // light the nearest whole segment (at least 1 above zero) in the colour for its range
  const fill = (el, value, n, warn, crit) => {
    const lit = value > 0 ? Math.min(n, Math.max(1, Math.round((value / 100) * n))) : 0;
    const vars = { "--deg": (lit * 360) / n + "deg", "--c": value >= crit ? "var(--down)" : value >= warn ? "var(--warn)" : "var(--accent)" };
    for (const k in vars) if (el.style.getPropertyValue(k) !== vars[k]) el.style.setProperty(k, vars[k]);
  };
  const set = (el, k, v) => { if (el.dataset[k] !== v) el.dataset[k] = v; };
  function paint() {
    // phone app: our own manifest and #282a36 theme colour (Homepage only offers fixed palettes)
    const m = document.querySelector('link[rel="manifest"]');
    if (m && m.getAttribute("href") !== "/images/homelab.webmanifest") m.setAttribute("href", "/images/homelab.webmanifest");
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc && tc.content !== "#282a36") tc.content = "#282a36";
    document.querySelectorAll('.service[data-name="Trash GB"] .service-block').forEach((b, i) => {
      const digits = (b.firstElementChild?.textContent || "").replace(/\D/g, "");
      const [name, mount] = TRASH[i] || [];
      const gb = digits === "" ? NaN : Number(digits) / 1e9;
      const pct = totals[mount] ? Math.min(100, (gb * 1e9 * 100) / totals[mount]) : 0;
      set(b, "trash", !Number.isFinite(gb) ? "-" : gb >= 10 || gb === 0 ? String(Math.round(gb)) : gb.toFixed(1));
      set(b, "drive", name || "");
      fill(b, pct || 0, 20, 80, 90);
    });
    // Pi-hole has no "allowed" field: overlay queries - blocked on the 4th (gravity) block
    const ph = document.querySelectorAll('.service[data-name="Pi-hole"] .service-block');
    if (ph.length === 4) {
      const num = (b) => parseInt((b.firstElementChild?.textContent || "").replace(/\D/g, ""), 10);
      const allowed = num(ph[0]) - num(ph[1]);
      set(ph[3], "allowed", Number.isFinite(allowed) ? allowed.toLocaleString("en-US") : "-");
    }
    // kiosk: ring sections must not be links; every other link opens elsewhere
    document.querySelectorAll("#information-widgets a[href]").forEach((a) => { a.removeAttribute("href"); a.removeAttribute("target"); });
    document.querySelectorAll('a[href]:not([target="_blank"])').forEach((a) => a.setAttribute("target", "_blank"));
    // Uptime Kuma "sites down" turns red when above zero
    const down = document.querySelector('.service[data-name="Uptime Kuma"] .service-block:nth-child(2)');
    if (down) down.toggleAttribute("data-alert", parseInt(down.firstElementChild?.textContent, 10) > 0);
    document.querySelectorAll("#widgets-wrap > *").forEach((box) => {
      const items = [...box.querySelectorAll(".information-widget-resource")];
      const glances = box.classList.contains("information-widget-glances");
      items.forEach((item, i) => {
        const bar = item.querySelector(".resource-usage");
        if (!bar || !bar.firstElementChild) return;
        const value = item.querySelector(".resource-value")?.textContent || "";
        const isTemp = value.includes("°");
        // temperature rings fill against the CPU critical limit (Homepage's own scale is wrong for cinema)
        const raw = Math.min(100, (isTemp ? (parseFloat(value) / CRIT_F) * 100 : parseFloat(bar.firstElementChild.style.width)) || 0);
        const pct = Math.round(raw);
        const waiting = value === "";
        // usage warns at 80%, red at 90%; temperature warns at 176°F, red at 194°F
        fill(bar, raw, 32, isTemp ? (176 / CRIT_F) * 100 : 80, isTemp ? (194 / CRIT_F) * 100 : 90);
        set(bar, "ring", waiting ? "…" : isTemp ? Math.round(parseFloat(value)) + "°F" : pct + "%");
        let name = isTemp ? "temp" : i === 0 ? "cpu" : i === 1 ? "ram" : "disk";
        // name panda2's disks only when all of them were found (cpu, ram, 3 disks, +temp)
        if (glances && name === "disk" && items.filter((x) => !x.textContent.includes("°")).length === 2 + DISKS.length) name = DISKS[i - 2];
        set(item, "name", waiting ? "" : name);
      });
    });
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; paint(); }, 100);
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["style", "class", "href", "target"] });
  paint();
})();
