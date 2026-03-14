// ═══════════════════════════════════════════════════════════════
// HOME CORE — CONFIGURATION
// ═══════════════════════════════════════════════════════════════
//
// Copy this file to config.js and fill in your own values.
// See README.md for setup instructions.
//
// ═══════════════════════════════════════════════════════════════

const HOMECORE_CONFIG = {

  // ─── CONNECTION ───────────────────────────────────────────
  // Your Home Assistant URL (internal IP or hostname)
  HA_URL: 'http://YOUR_HA_IP:8123',

  // Long-Lived Access Token (create in HA → Profile → Long-Lived Access Tokens)
  // ⚠ NEVER commit this to a public repo. Use config.js (gitignored) instead.
  HA_TOKEN: 'YOUR_LONG_LIVED_ACCESS_TOKEN',

  // Set to false to preview with dummy/demo data (no HA connection needed)
  USE_LIVE_DATA: true,


  // ─── THRESHOLDS ───────────────────────────────────────────
  // Solar inverter max output in watts (used to scale the energy ring)
  SOLAR_MAX_W: 10000,

  // House load alert threshold in watts (widget turns red above this)
  LOAD_ALERT_W: 4000,

  // Grid export max in watts (used to scale grid portion of energy ring)
  GRID_EXPORT_MAX_W: 5000,

  // Daily water usage max in litres (used to scale the water ring)
  WATER_DAILY_MAX_L: 200,


  // ─── ENERGY ENTITIES (Sungrow / inverter) ─────────────────
  // Replace with your own inverter entity IDs
  ENERGY: {
    solar_power:            'sensor.sg_pv_power',             // Current solar production (W)
    battery_power:          'sensor.sg_battery_power_raw',    // Battery power (+ = discharge, - = charge)
    battery_soc:            'sensor.sg_battery_soc',          // Battery state of charge (%)
    grid_power:             'sensor.sg_grid_power_raw',       // Grid power — sign varies by brand! See README
    house_load:             'sensor.sg_load_power',           // Current house consumption (W)
    solar_today:            'sensor.sg_solar_today',          // Total solar production today (kWh)
    grid_export_today:      'sensor.sg_solar_export_today',   // Grid/solar export today (kWh)
    grid_import_today:      'sensor.sg_grid_import_today',    // Grid import today (kWh)
    battery_charge_today:   'sensor.sg_battery_charge_today', // Battery charge today (kWh)
  },


  // ─── WEATHER ENTITIES ─────────────────────────────────────
  // Supports Ecowitt, Ambient Weather, or any weather station with similar sensors.
  // Set any entity to '' (empty string) to disable that reading.
  WEATHER: {
    outdoor_temp:       'sensor.gw2000c_wifib043_outdoor_temperature',
    outdoor_humidity:   'sensor.gw2000c_wifib043_outdoor_humidity',
    wind_speed:         'sensor.gw2000c_wifib043_wind_speed',
    wind_gust:          'sensor.gw2000c_wifib043_wind_gust',
    rain_rate:          'sensor.gw2000c_wifib043_piezo_rain_rate',
    rain_today:         'sensor.gw2000c_wifib043_daily_piezo_rainfall',
    uv_index:           'sensor.gw2000c_wifib043_uv_index',
    pm25:               'sensor.gw2000c_wifib043_pm2_5_ch1',
    pressure:           'sensor.gw2000c_wifib043_relative_pressure',
    rain_status:        'binary_sensor.gw2000c_wifib043_rain_status',  // on = raining
    thunder_count:      'sensor.gw2000c_wifib043_thunder_daily_count',
    thunder_distance:   'sensor.gw2000c_wifib043_thunder_last_distance',
  },


  // ─── FORECAST ENTITIES ────────────────────────────────────
  // Bureau of Meteorology, OpenWeatherMap, Met Office, etc.
  FORECAST: {
    high_today:         'sensor.your_forecast_high_today',
    low_today:          'sensor.your_forecast_low_today',
    description:        'sensor.your_forecast_icon_descriptor',   // e.g. "partly_cloudy"
    short_text:         'sensor.your_forecast_short_text',        // e.g. "Possible showers"
    weather_entity:     'weather.your_location',                  // Used for rain probability forecast
  },


  // ─── SECURITY ─────────────────────────────────────────────
  // Alarm panels — the reactor shows ARMED if any panel is armed.
  // Add as many as you have, or leave the array with one entry.
  ALARM_PANELS: [
    // 'alarm_control_panel.your_alarm_panel',
    // 'alarm_control_panel.your_second_panel',
  ],

  // Camera person/pet/vehicle detection binary sensors.
  // These feed the security ring and "last event" tooltip.
  // Format: { entity_id: 'friendly location name' }
  SECURITY_SENSORS: {
    person: {
      'binary_sensor.front_yard_person_detected':           'Front Yard',
      'binary_sensor.driveway_person_detected':             'Driveway',
      'binary_sensor.doorbell_person_detected':             'Doorbell',
      'binary_sensor.patio_person_detected':                'Patio',
      'binary_sensor.front_door_person_detected':           'Front Door',
      // Add your own...
    },
    pet: {
      'binary_sensor.front_yard_pet_detected':              'Front Yard',
      'binary_sensor.patio_pet_detected':                   'Patio',
      // Add your own...
    },
    vehicle: {
      'binary_sensor.driveway_motion_detected':             'Driveway',
      // Add your own...
    },
    other: {
      // e.g. dog poop detection, package detection, etc.
      // 'binary_sensor.your_camera_dog_poop_detected': 'Back Yard',
    },
  },


  // ─── GARDEN / SOIL SENSORS ────────────────────────────────
  // Array of { entity, name, indoor }.
  // The garden ring shows average moisture of all connected sensors.
  // Sensors reporting 0 or unavailable are treated as disconnected.
  SOIL_SENSORS: [
    { entity: 'sensor.gw2000c_wifib043_soil_ch1',  name: 'Swamp Cypress',    indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch2',  name: 'Lime Tree',        indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch3',  name: 'Elephant Bush',    indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch4',  name: 'Front Memorial',   indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch5',  name: 'Lemon Tree',       indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch6',  name: 'Grape Fruit',      indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch7',  name: 'Echos Plant',      indoor: true  },
    { entity: 'sensor.gw2000c_wifib043_soil_ch8',  name: 'Moonah Tree',      indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch9',  name: 'Creeping Roses',   indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch10', name: 'Finger Lime',      indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch11', name: 'Fens Starlight',   indoor: true  },
    { entity: 'sensor.gw2000c_wifib043_soil_ch12', name: 'Front Lawn',       indoor: false },
    { entity: 'sensor.gw2000c_wifib043_soil_ch13', name: 'Oak Tree',         indoor: false },
  ],


  // ─── WATER / IRRIGATION ───────────────────────────────────
  // Daily irrigation zone totals. These should reset at midnight via HA utility meters.
  WATER_ZONES: [
    { entity: 'sensor.front_yard_sprinkler_daily_total',  name: 'FY Sprinkler' },
    { entity: 'sensor.by_fence_sprinkler_daily_total',    name: 'Fence Sprinkler' },
    { entity: 'sensor.front_yard_drip_daily_total',       name: 'FY Drip' },
    { entity: 'sensor.back_yard_veg_garden_daily_total',  name: 'BY Veg Garden' },
  ],


  // ─── INFRASTRUCTURE MONITORS ──────────────────────────────
  // Uptime Kuma, ping sensors, or any entity whose state is "up"/"down"/"on"/"off".
  INFRA_MONITORS: [
    'sensor.home_assistant_status',
    'sensor.mariadb_status',
    'sensor.mqtt_status',
    'sensor.internet_status',
    'sensor.avalon_ledger_status',
    'sensor.eero_garage_router_status',
    // Add your own...
  ],

  // UPS monitoring (Network UPS Tools or similar)
  UPS: {
    status:         'sensor.myups_status',          // e.g. "OL" = online
    battery:        'sensor.myups_battery_charge',  // Battery %
    load:           'sensor.myups_load',            // Load %
  },

  // Home Assistant system monitor
  HA_SYSTEM: {
    cpu:            'sensor.system_monitor_processor_use',
    ram:            'sensor.system_monitor_memory_usage',
    temperature:    'sensor.system_monitor_processor_temperature',
  },


  // ─── HOUSE HEALTH (Indoor Sensors) ────────────────────────
  // Indoor temperature/humidity sensors. Add as many rooms as you like.
  INDOOR_SENSORS: [
    {
      name: 'Sitting Room',
      temp: 'sensor.lounge_room_temp_temperature',
      humidity: 'sensor.lounge_room_temp_humidity',
    },
    {
      name: 'Master Bedroom',
      temp: 'sensor.main_bedroom_temp_temperature',
      humidity: 'sensor.main_bedroom_temp_humidity',
    },
    {
      name: 'Office',
      temp: 'sensor.office_temp_temperature',
      humidity: 'sensor.office_temp_humidity',
    },
  ],

  // Indoor air quality (PM2.5). Set to '' to disable.
  INDOOR_PM25: 'sensor.gw2000c_wifib043_pm2_5_ch1',


  // ─── INTERNET SPEED ───────────────────────────────────────
  INTERNET: {
    ping:       'sensor.speedtest_ping',
    download:   'sensor.speedtest_download',
    upload:     'sensor.speedtest_upload',
  },

};
