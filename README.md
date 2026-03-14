# HOME CORE

**A cinematic, sci-fi HUD dashboard for Home Assistant.**

Inspired by Jarvis / Stark Industries / Iron Man style interfaces. Built with vanilla HTML, CSS, JavaScript, and SVG — no frameworks, no build step, no dependencies.

Connects directly to Home Assistant via WebSocket for real-time data.

![Home Core Preview](docs/preview.png)
<!-- Replace with your own screenshot once you have one -->

---

## What Does It Do?

Home Core replaces the stock Lovelace dashboard with a cinematic, animated interface. It shows your home's state across **7 animated domain rings**:

| Ring | Color | What It Shows |
|------|-------|--------------|
| **Energy** | Cyan | Solar production, battery, grid flow, house load |
| **Garden** | Green | Soil moisture across all sensors, average health |
| **Weather** | Blue | Atmospheric calmness — wind, rain, UV, PM2.5, pressure |
| **Security** | Amber | Alarm panel state, camera motion/person/pet detection |
| **Infrastructure** | Purple | Server/network uptime, UPS, HA system health |
| **Water** | Teal | Daily irrigation zone totals |
| **House Health** | Rose | Indoor temps, humidity, air quality, internet speed |

Each ring fills based on a health score (0–100%). **Hover over any ring** (or tap on mobile/tablet) to see a detailed tooltip with all the data behind it.

---

## What Do I Need?

- **Home Assistant** (any installation type — HAOS, Docker, Core, Supervised)
- **A web browser** (for viewing the dashboard)
- **The File Editor add-on** (for copying files into HA) — or SSH access
- **Entity IDs** from your Home Assistant (sensors, alarm panels, etc.)

You do **NOT** need:
- Any coding experience
- Node.js, npm, or any build tools
- HACS (though we may add HACS support later)
- Any external services or accounts

---

## Setup Guide (Step by Step)

### Step 1: Download This Repository

Click the green **Code** button at the top of this page, then click **Download ZIP**.

Unzip it somewhere on your computer. You should see these files:

```
homecore/
├── index.html          ← The dashboard
├── homecore.js         ← The engine
├── config.example.js   ← Template config (you'll copy this)
├── config.js           ← YOUR config (you'll create this)
├── .gitignore
├── LICENSE
└── README.md
```

### Step 2: Create Your Config File

1. Find the file called `config.example.js`
2. **Make a copy** of it and rename the copy to `config.js`
3. Open `config.js` in any text editor (Notepad, VS Code, TextEdit — anything works)

You'll see sections like this:

```js
HA_URL: 'http://YOUR_HA_IP:8123',
HA_TOKEN: 'YOUR_LONG_LIVED_ACCESS_TOKEN',
```

Replace these with your actual values. The rest of this guide explains how.

### Step 3: Find Your Home Assistant IP Address

You need the IP address of your Home Assistant. This is the address you type into your browser to access HA.

It usually looks something like: `http://192.168.1.100:8123` or `http://homeassistant.local:8123`

Put this in your `config.js`:
```js
HA_URL: 'http://192.168.1.100:8123',  // ← Your actual HA address
```

### Step 4: Create a Long-Lived Access Token

Home Core needs permission to read your HA data. Here's how to create a token:

1. Open Home Assistant in your browser
2. Click your **profile icon** (bottom-left of the sidebar — it shows your name or initial)
3. Scroll ALL the way to the bottom of the page
4. Find the section called **Long-Lived Access Tokens**
5. Click **Create Token**
6. Give it a name like `homecore`
7. Click OK
8. **IMPORTANT:** Copy the token immediately! You will never see it again after closing this popup.

Paste it into your `config.js`:
```js
HA_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6Ik...very long string...',
```

> **Security note:** This token gives full access to your HA. Never share it publicly or commit it to GitHub. The `.gitignore` file ensures `config.js` is never uploaded.

### Step 5: Add Your Entity IDs

This is the most involved step, but it's just copy-pasting entity IDs from Home Assistant.

**How to find entity IDs:**
1. In Home Assistant, go to **Developer Tools** (bottom of sidebar)
2. Click the **States** tab
3. Use the **filter** box at the top to search for entities

For each section in `config.js`, find the matching entity in HA and paste its ID.

**Don't have a sensor?** Just leave the example value or set it to `''` (empty string) — Home Core will skip missing entities gracefully.

Here's what to look for in each section:

#### Energy (Solar / Inverter)
Search for your solar inverter entities. Common brands:
- **Sungrow**: `sensor.sg_pv_power`, `sensor.sg_battery_soc`, etc.
- **Fronius**: `sensor.fronius_power_photovoltaics`, etc.
- **SolarEdge**: `sensor.solaredge_current_power`, etc.
- **Enphase**: `sensor.envoy_current_power_production`, etc.

> **Grid sign convention:** Different inverters use different signs for grid power. Sungrow uses positive = exporting, negative = importing. Other brands may be the opposite. If your dashboard shows "GRID IMPORT" when you're actually exporting, swap the `>` and `<` on the grid lines in `homecore.js` (search for "GRID" in the file).

> **Daily export entity:** Some Sungrow setups have both `sg_grid_export_today` and `sg_solar_export_today`. If your export daily total shows 0, check Developer Tools → States to see which entity actually has data, and update your `config.js` accordingly.

#### Weather
Search for your weather station or weather integration entities:
- **Ecowitt**: `sensor.gw2000c_*` or `sensor.ecowitt_*`
- **Ambient Weather**: `sensor.ambient_*`
- **OpenWeatherMap**: `sensor.openweathermap_*`
- **BOM (Australia)**: `sensor.your_location_*`, `weather.your_location`

#### Security
Search for `alarm_control_panel.` and any camera detection `binary_sensor.*_person_detected`.

#### Garden (Soil Sensors)
Search for your soil moisture sensors. If you don't have soil sensors, you can leave this section with empty entries — the garden ring will just show 0%.

#### Infrastructure
Search for any uptime monitoring entities (Uptime Kuma, ping sensors, etc.) whose state is `up` or `down`.

### Step 6: Copy Files to Home Assistant

You need to put the files in HA's `www` folder so it can serve them as a web page.

**Using the File Editor add-on** (easiest method):

1. Install the **File Editor** add-on if you don't have it (Settings → Add-ons → Search "File Editor" → Install)
2. Open File Editor from the sidebar
3. Navigate to the `www` folder (shown as `/homeassistant/www/`)
   - If there's no `www` folder, create one
4. Inside `www`, create a new folder called `homecore`
5. Upload these files into `/homeassistant/www/homecore/`:
   - `index.html`
   - `homecore.js`
   - `config.js` (your personal config — NOT config.example.js)

**Using SSH/terminal** (alternative):
```bash
mkdir -p /config/www/homecore
cp index.html homecore.js config.js /config/www/homecore/
```

### Step 7: Open the Dashboard

In your browser, go to:

```
http://YOUR_HA_IP:8123/local/homecore/index.html
```

You should see the HUD with your live data!

**If you see "CONFIG NOT FOUND":** Your `config.js` file is missing or wasn't uploaded. Go back to Step 6.

**If you see data but it's all dashes (---):** Check the browser console (press F12 → Console tab) for error messages. Usually means a typo in the token or URL.

**If the page loads but data doesn't update:** Make sure `USE_LIVE_DATA` is set to `true` in your config.

### Step 8 (Optional): Add to the HA Sidebar

To make Home Core appear in the Home Assistant sidebar as its own panel:

1. Open your `configuration.yaml` file (using File Editor)
2. Add this at the **bottom** of the file (at the root level, no indentation before `panel_iframe:`):

```yaml
panel_iframe:
  homecore:
    title: "Home Core"
    icon: mdi:atom
    url: "/local/homecore/index.html"
```

3. Go to **Developer Tools → YAML → Check Configuration** to make sure there are no errors
4. Go to **Settings → System → Restart** (you need a FULL restart, not just "Reload YAML")
5. After restart, check your **Profile** (bottom-left) — new sidebar items can be hidden by default. Toggle it on if needed.

> **Tip:** If the panel doesn't appear, try opening an incognito window or hard-refreshing with Ctrl+Shift+R.

---

## Demo Mode

Want to see what it looks like before connecting to HA? Set this in your `config.js`:

```js
USE_LIVE_DATA: false,
```

The dashboard will run with animated dummy data — no HA connection needed. Great for testing or showing off the design.

---

## Browser Cache Issues

After updating files, your browser may show the old version. Fix this by adding a cache buster to the URL:

```
http://YOUR_HA_IP:8123/local/homecore/index.html?v=2
```

Change the number each time you update. Or just press **Ctrl+Shift+R** (hard refresh).

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Page is blank | Check that files are in `/config/www/homecore/` (not `/config/homecore/`) |
| "CONFIG NOT FOUND" | Make sure `config.js` exists in the same folder as `index.html` |
| Connection dot is red | Token is wrong, HA URL is wrong, or HA isn't accessible from your browser |
| Data shows but doesn't update | Check browser console (F12) for WebSocket errors |
| Grid shows import when exporting | Your inverter may use opposite sign convention — flip the `>` and `<` comparisons in the grid section of `homecore.js` |
| Panel not in sidebar after restart | Check your Profile settings — new panels may be hidden by default |
| All values show `--` | Entity IDs in config.js don't match your actual HA entities |

---

## Customization

### Thresholds

In `config.js` you can adjust:
- `SOLAR_MAX_W` — Your inverter's max output (ring closes at this value)
- `LOAD_ALERT_W` — House load turns red above this (in watts)
- `GRID_EXPORT_MAX_W` — Max export for ring scaling
- `WATER_DAILY_MAX_L` — Max daily water for ring scaling

### Colors

All colors are CSS variables at the top of `index.html`. Change them to match your preference:
```css
:root {
  --cyan: #00e5ff;    /* Energy, main accent */
  --green: #00e676;   /* Garden, battery */
  --amber: #ffab00;   /* Warnings, security */
  --red: #ff1744;     /* Critical alerts */
  --purple: #b388ff;  /* Infrastructure */
  --blue: #448aff;    /* Weather */
  --rose: #ff80ab;    /* House health */
}
```

---

## Features

- 7 animated SVG domain rings with data-driven fill and color shifts
- Real-time WebSocket connection (no polling, instant updates)
- Hover/tap tooltips with full breakdown per domain
- Security event tracking with type, location, and time
- Rain prediction using pressure, humidity, and thunder data
- Multi-line 24hr power graph (solar, load, grid, battery)
- Responsive layout for desktop, tablet, and TV
- Demo mode with animated dummy data
- Zero external dependencies
- All icons are inline SVG (no emoji)

---

## Roadmap

- [ ] Multiple page views (Energy detail, Security camera grid)
- [ ] Configurable color themes
- [ ] HACS integration
- [ ] Historical graph from HA recorder
- [ ] Mobile-optimized single-column layout

---

## Tech Stack

- Vanilla HTML / CSS / JavaScript / SVG
- CSS animations for ring rotation (smooth, no JS animation loops)
- Home Assistant WebSocket API
- Google Fonts (Orbitron + Share Tech Mono)

---

## Contributing

PRs welcome! Please keep it vanilla — no React, Vue, or build tooling for now. The whole point is that it's a few files you drop into HA.

---

## License

MIT — see [LICENSE](LICENSE).

---

*Built by a Home Assistant enthusiast who wanted something that looked like it belonged on the Helicarrier.*
