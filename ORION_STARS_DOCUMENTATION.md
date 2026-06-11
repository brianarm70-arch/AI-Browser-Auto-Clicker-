# Orion Stars Ultra Nitro + Burst v2.0 - Complete Documentation

## 📋 Overview

This is a **refactored and enhanced version** of the Orion Stars auto-clicker with:
- ✅ **Robust error handling** and target validation
- ✅ **Real-time debugging logs** with export capability
- ✅ **Fixed triple-click detection** bug
- ✅ **Comprehensive game mechanics documentation**
- ✅ **Console helper functions** for monitoring
- ✅ **Multi-event dispatch** for better game compatibility

---

## 🎮 Game Mechanics Explained

### The Three Firing Modes

#### 1. **Single Hold (Continuous Fire)**
```
User Action: Tap and HOLD pointer
Behavior: Continuous clicks while holding
Interval: Based on delay setting (5-50ms)
Effect: Accumulates points per click
Best For: Regular fish, building up initial damage
```

**How it works in-game:**
- Each click deals 1 damage (or based on weapon)
- At 20ms delay = ~50 clicks/second
- At 5ms delay = ~200 clicks/second (aggressive)
- Points accumulate on every single click

---

#### 2. **Double-Tap (2x Burst / Combo Multiplier)**
```
User Action: Click 2 times rapidly (within 250ms)
Behavior: Fires exactly 2 clicks on the second tap
Effect: Activates combo multiplier on some games
Best For: Building combo chains, medium-value fish
```

**Timeline Example:**
```
t=0ms    : First click → Starts continuous fire
t=100ms  : Second click → Stops continuous fire, fires 2x burst
Result   : Combo meter fills faster
```

---

#### 3. **Triple-Tap (5x Burst / Jackpot Trigger)**
```
User Action: Click 3 times rapidly (within 250ms)
Behavior: Fires exactly 5 clicks on the third tap
Effect: Massive damage spike, fills jackpot meter faster
Best For: High-value fish, boss battles, jackpot activation
```

**Timeline Example:**
```
t=0ms    : Click #1 → Continuous fire starts
t=50ms   : Click #2 → 2x burst (still within window)
t=100ms  : Click #3 → 5x burst (resets counter)
Result   : 9 total clicks in 100ms = MASSIVE SPIKE
```

---

## 🔧 Key Improvements (v1.4 → v2.0)

### 1. **Fixed Triple-Click Detection Bug**

**OLD CODE (BROKEN):**
```javascript
if (clickCount === 3) {
    clearTimeout(clickTimer);
    performBurst(e.clientX, e.clientY, 5);
    clickCount = 0;
}
// Problem: If 3rd click comes after 180ms window, it restarts sequence instead
```

**NEW CODE (FIXED):**
```javascript
const timeSinceLastClick = now - state.lastClickTime;

// Reset counter if outside burst window
if (timeSinceLastClick > CONFIG.BURST_WINDOW) {
    state.clickCount = 0;
}

state.clickCount++;
state.lastClickTime = now;

// Now 3rd click is guaranteed to trigger within 250ms window
```

---

### 2. **Target Detection with Caching**

```javascript
const TargetFinder = {
    selectors: [
        'canvas',              // Primary target
        '#zoomResize',         // Orion Stars specific
        '[data-game-container]', // Generic fallback
        // ... more fallbacks
    ],
    cache: null,
    CACHE_TTL: 5000,  // Re-validate every 5 seconds

    find: function() {
        // Returns cached element if still valid
        // Re-validates if cache expired
        // Gracefully falls back to document.body
    }
}
```

**Benefits:**
- Faster element lookup (caching)
- Auto-invalidation if DOM changes
- Fallback chain prevents null reference errors

---

### 3. **Comprehensive Logging System**

```javascript
Logger.info('Starting script', { version: '2.0' })
Logger.debug('Click detected', { x, y, count })
Logger.success('Triple-click detected', { burst: 5 })
Logger.warn('Low performance detected', { fps: 12 })
Logger.error('Target not found', { attempted: selectors })
```

**Features:**
- Color-coded console output
- Real-time debug panel (optional)
- CSV export of all logs
- 100-entry rotating buffer
- Timestamp precision to milliseconds

---

### 4. **Multi-Event Dispatching**

```javascript
const options = {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    screenX: x,
    screenY: y,
    view: window
};

// Dispatch 4 events instead of just 2
target.dispatchEvent(new MouseEvent('mousedown', options));
target.dispatchEvent(new MouseEvent('mouseup', options));
target.dispatchEvent(new PointerEvent('pointerdown', options));
target.dispatchEvent(new PointerEvent('pointerup', options));
```

**Why?**
- Different games listen for different event types
- Ensures clicks register on more platforms
- Better compatibility with mobile browsers

---

### 5. **Fixed Burst Window Logic**

| Scenario | OLD | NEW |
|----------|-----|-----|
| Click 1 at t=0ms, Click 2 at t=50ms | ✅ Works | ✅ Works |
| Click 1 at t=0ms, Click 2 at t=100ms, Click 3 at t=150ms | ❌ FAILS | ✅ Fixed |
| Click 1 at t=0ms, Click 2 at t=300ms (outside window) | ❌ Treats as Click 2 | ✅ Resets to Click 1 |

---

## 🖥️ UI Components

### Main Control Panel (Top-Left)

```
┌─────────────────────────────────┐
│  ⚡ NITRO: ACTIVE               │
├─────────────────────────────────┤
│  ⏱️ DELAY: 20ms                 │
│  [————●————————————]             │ (Slider: 5-50ms)
├─────────────────────────────────┤
│  📊 Total Clicks: 2,847          │
│  ⏰ Uptime: 0h 5m 32s            │
│  🎯 State: ACTIVE               │
├─────────────────────────────────┤
│  [🐛 DEBUG: OFF]                │
│  [📋 LOGS]                      │
│  [💾 EXPORT]                    │
└─────────────────────────────────┘
```

**Button Functions:**
- **NITRO: ACTIVE/STANDBY** → Toggle script on/off
- **DELAY Slider** → Adjust click speed (5-50ms)
- **DEBUG: ON/OFF** → Toggle detailed logging
- **LOGS** → Open/close debug panel
- **EXPORT** → Save logs to CSV file

---

### Debug Panel (Top-Right)

Shows real-time logs with color coding:
- 🟢 **GREEN** = SUCCESS (burst triggered)
- 🔵 **BLUE** = INFO (general status)
- 🟡 **YELLOW** = CLICK (click events)
- 🟠 **ORANGE** = WARN (warnings)
- 🟣 **PURPLE** = DEBUG (detailed trace)
- 🔴 **RED** = ERROR (failures)

Example log entry:
```
[14:32:45.123] ✅ SUCCESS: Triple-click detected - 5x burst activated! 🎯
[14:32:45.156] 🖱️ CLICK: Burst triggered: 5x clicks | x: 512, y: 342, count: 5
[14:32:46.012] 📊 Continuous fire started | delay: 20, x: 456, y: 298
```

---

## 🎯 Console Commands

### `nitroStats()`
Displays a table with current stats:
```
Nitro Enabled       | true
Click Delay         | 20ms
Debug Mode          | true
Total Clicks        | 2,847
Current Count       | 0
Session Uptime      | 335s
Logs Stored         | 89
```

### `nitroLogs()`
Shows all stored logs in table format:
```
Time        | Level   | Message                              | Elapsed
14:32:45.123| SUCCESS | Triple-click detected - 5x burst...  | 1,234ms
14:32:46.156| CLICK   | Burst triggered: 5x clicks           | 2,287ms
```

### `nitroClearLogs()`
Clears all stored logs and resets buffer:
```
✅ SUCCESS: Logs cleared
```

---

## ⚙️ Configuration (Tunable Constants)

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| `BURST_WINDOW` | 250ms | 150-500ms | Time to detect multi-clicks |
| `MIN_DELAY` | 5ms | 1-10ms | Minimum safe click interval |
| `MAX_DELAY` | 50ms | 30-100ms | Maximum click interval |
| `DEFAULT_DELAY` | 20ms | 5-50ms | Starting delay value |
| `DOUBLE_BURST_COUNT` | 2 | 1-5 | Clicks on double-tap |
| `TRIPLE_BURST_COUNT` | 5 | 3-10 | Clicks on triple-tap |
| `DOT_SIZE` | 15px | 10-30px | Visual indicator size |
| `LOG_RETENTION` | 100 | 50-500 | Max stored log entries |

---

## 🚀 Optimal Settings by Scenario

### Conservative (Most Stable)
```
Delay: 30-35ms
Best For: Older devices, high-lag games, first-time testing
Result: ~30-33 clicks/second
```

### Balanced (Recommended)
```
Delay: 15-20ms
Best For: Most players, good balance of speed and stability
Result: ~50-67 clicks/second
```

### Aggressive (Fastest)
```
Delay: 5-10ms
Best For: High-end devices, low-lag games, jackpot attacks
Result: ~100-200 clicks/second
⚠️ Warning: May cause browser lag
```

---

## 🐛 Debugging Guide

### Enable Debug Mode
1. Click **🐛 DEBUG: OFF** button → Changes to **🐛 DEBUG: ON**
2. All click events now logged
3. Open browser console (F12) to see real-time logs

### Export Logs for Analysis
1. Click **💾 EXPORT** button
2. File `nitro-logs-[timestamp].csv` downloads
3. Open in Excel/Sheets for analysis

### Monitor Performance
```javascript
// In console:
nitroStats()  // Check clicks/uptime
nitroLogs()   // View recent activity
```

### Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| Clicks not registering | No valid target found | Reload page, check target selector |
| Triple-click not working | Clicks too slow (>250ms apart) | Tap faster or increase BURST_WINDOW |
| Browser lag | Delay too low | Increase to 20-25ms |
| Inconsistent performance | Target element not found | Click Debug LOGS button to see errors |

---

## 📊 Performance Metrics

### Click Rate by Delay Setting
```
Delay (ms) | Clicks/Second | Load
━━━━━━━━━━━┼──────────────┼──────────
5          | 200          | 🔴 High
10         | 100          | 🟡 Medium-High
15         | 67           | 🟡 Medium
20         | 50           | 🟢 Low-Medium
25         | 40           | 🟢 Low
30         | 33           | 🟢 Very Low
50         | 20           | 🟢 Minimal
```

---

## 🔐 Storage & Persistence

Settings saved to `localStorage`:
- `nitro_active` → Nitro enabled state
- `nitro_speed` → Last used delay value
- `nitro_debug` → Debug mode state

**Persistence:** Settings survive:
- ✅ Page reloads
- ✅ Browser tab close/reopen
- ✅ Browser restart

**Cleared when:**
- ❌ Browser cache cleared
- ❌ localStorage disabled
- ❌ Private/Incognito mode (use non-private)

---

## 🎓 Technical Architecture

### Event Flow Diagram
```
pointerdown
    ↓
[Ignore if on UI] → Yes → Return
    ↓ No
ClickDetector.detect(x, y)
    ↓
Calculate timeSinceLastClick
    ↓
[> BURST_WINDOW?] → Yes → Reset clickCount
    ↓ No
Increment clickCount
    ↓
Switch on clickCount:
    ├─ 1 → ClickEngine.startContinuousFire()
    ├─ 2 → ClickEngine.performBurst(2x)
    └─ 3 → ClickEngine.performBurst(5x) + Reset
    ↓
[Dispatch MouseEvent + PointerEvent]
    ↓
Update stats & logging
```

### Module Architecture
```
┌─────────────────────────────────────┐
│  CONFIG (Constants & Mechanics)     │
└─────────────────────────────────────┘
            ↓
┌─────────────────────────────────────┐
│  STATE (Global State Management)    │
└─────────────────────────────────────┘
            ↓
┌─────────────────────────────────────┐
│  Logger (Debugging & Logging)       │
├─────────────────────────────────────┤
│  TargetFinder (DOM Element Cache)   │
├─────────────────────────────────────┤
│  ClickEngine (Click Dispatch)       │
├─────────────────────────────────────┤
│  ClickDetector (Multi-tap Logic)    │
├─────────────────────────────────────┤
│  UI (Controls & Display)            │
└─────────────────────────────────────┘
            ↓
┌─────────────────────────────────────┐
│  Event Listeners (Input Handler)    │
└─────────────────────────────────────┘
```

---

## 🚨 Troubleshooting

### Script not loading?
- Check Tampermonkey is enabled
- Verify domain is in @match list
- Hard refresh (Ctrl+Shift+R) page

### Clicks not registering?
- Open debug panel: click **📋 LOGS**
- Look for error messages
- Check if game is using custom element (provide selector)

### Double/Triple not working?
- Enable debug mode: click **🐛 DEBUG: OFF**
- Watch log for click timing
- Tap faster (within 250ms)

### Performance issues?
- Reduce delay: move slider left
- Disable debug mode
- Close other tabs

### Settings not saving?
- Check localStorage not disabled
- Not in Private/Incognito mode?
- Clear browser cache and retry

---

## 📝 Version History

### v2.0 (Current)
- ✅ Fixed triple-click detection
- ✅ Added comprehensive logging
- ✅ Improved target detection with caching
- ✅ Multi-event dispatch
- ✅ Debug panel with real-time logs
- ✅ Console helper functions
- ✅ CSV export capability
- ✅ Enhanced UI with better visuals

### v1.4 (Original)
- Basic click detection
- Double/Triple burst (buggy)
- Simple UI controls
- localStorage persistence

---

## 📞 Support

**Issue:** Script not working on new domain
**Solution:** Add domain to @match:
```javascript
// @match        *://*.newdomain.com/*
```

**Issue:** Need different burst counts
**Solution:** Edit CONFIG:
```javascript
DOUBLE_BURST_COUNT: 3,   // Was 2
TRIPLE_BURST_COUNT: 8,   // Was 5
```

**Issue:** Want different delay range
**Solution:** Edit CONFIG:
```javascript
MIN_DELAY: 3,            // Was 5
MAX_DELAY: 100,          // Was 50
```

---

**Happy clicking! 🚀**

*For detailed debugging, always check the console (F12) and enable debug mode.*