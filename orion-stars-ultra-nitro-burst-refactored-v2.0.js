// ==UserScript==
// @name         Orion Stars Ultra Nitro + Burst (Refactored with Debugging)
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Extreme speed touch-clicker with Double (2x) and Triple (5x) bursts. Enhanced reliability + debugging.
// @author       Gemini (Refactored)
// @match        *://*.orionstars.org/*
// @match        *://*.orionstars.rocks/*
// @match        *://*.firekirin.in/*
// @match        *://*.pandamaster.vip/*
// @match        *://*.pandamaster.org/*
// @grant        none
// @run-at       document-end
// ==UserScript==

(function() {
    'use strict';

    // ============================================================
    // CONFIGURATION & CONSTANTS
    // ============================================================
    const CONFIG = {
        BURST_WINDOW: 250,          // Time window to detect multi-clicks (ms)
        MIN_DELAY: 5,               // Minimum safe click interval (ms)
        MAX_DELAY: 50,              // Maximum click interval (ms)
        DEFAULT_DELAY: 20,          // Default delay between clicks (ms)
        DOUBLE_BURST_COUNT: 2,      // Clicks on double-tap
        TRIPLE_BURST_COUNT: 5,      // Clicks on triple-tap
        DOT_SIZE: 15,               // Visual indicator size (px)
        UI_PANEL_WIDTH: 220,        // UI panel width (px)
        LOG_RETENTION: 100,         // Keep last N log entries
        STORAGE_PREFIX: 'nitro_'    // localStorage key prefix
    };

    // Game-specific mechanics
    const GAME_MECHANICS = {
        description: 'Orion Stars / Fire Kirin / Panda Master Fishing Games',
        mechanics: {
            'single_hold': {
                name: 'Continuous Fire',
                description: 'Hold pointer down for rapid auto-clicking. Accumulates points per click.',
                example: 'Tap and hold = 50-100 clicks/sec based on delay setting'
            },
            'double_tap': {
                name: '2x Burst (Combo Multiplier)',
                description: 'Quick double-tap triggers 2x rapid clicks. Activates combo multiplier on some games.',
                example: 'Double-tap fish = 2x damage + multiplier bonus'
            },
            'triple_tap': {
                name: '5x Burst (Jackpot Trigger)',
                description: 'Triple-tap within 250ms fires 5 rapid clicks. Increases jackpot meter faster.',
                example: 'Triple-tap high-value fish = massive point spike'
            }
        }
    };

    // ============================================================
    // STATE MANAGEMENT
    // ============================================================
    const state = {
        nitroEnabled: localStorage.getItem(CONFIG.STORAGE_PREFIX + 'active') === 'true',
        fireSpeed: parseInt(localStorage.getItem(CONFIG.STORAGE_PREFIX + 'speed')) || CONFIG.DEFAULT_DELAY,
        debugMode: localStorage.getItem(CONFIG.STORAGE_PREFIX + 'debug') === 'true',
        fireInterval: null,
        clickCount: 0,
        lastClickTime: 0,
        clickResetTimer: null,
        totalClicks: 0,
        sessionStartTime: Date.now(),
        logs: []
    };

    // Validate fireSpeed on load
    if (state.fireSpeed < CONFIG.MIN_DELAY) state.fireSpeed = CONFIG.MIN_DELAY;
    if (state.fireSpeed > CONFIG.MAX_DELAY) state.fireSpeed = CONFIG.MAX_DELAY;

    // ============================================================
    // LOGGING SYSTEM
    // ============================================================
    const Logger = {
        log: function(level, message, data = null) {
            const timestamp = new Date().toLocaleTimeString('en-US', { 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit', 
                second: '2-digit', 
                fractionalSecondDigits: 3 
            });
            
            const logEntry = {
                timestamp,
                level,
                message,
                data,
                elapsed: Date.now() - state.sessionStartTime
            };

            state.logs.push(logEntry);
            if (state.logs.length > CONFIG.LOG_RETENTION) {
                state.logs.shift();
            }

            // Console output
            const icon = {
                'INFO': 'ℹ️',
                'DEBUG': '🐛',
                'WARN': '⚠️',
                'ERROR': '❌',
                'SUCCESS': '✅',
                'CLICK': '🖱️'
            }[level] || '•';

            const color = {
                'INFO': 'color: #0099ff',
                'DEBUG': 'color: #aa00ff',
                'WARN': 'color: #ffaa00',
                'ERROR': 'color: #ff0000',
                'SUCCESS': 'color: #00ff00',
                'CLICK': 'color: #ffff00'
            }[level] || 'color: white';

            console.log(
                `%c[${timestamp}] ${icon} ${level}: ${message}`,
                color,
                data || ''
            );

            // Update debug panel if visible
            this.updateDebugPanel();
        },

        info: function(msg, data) { this.log('INFO', msg, data); },
        debug: function(msg, data) { if (state.debugMode) this.log('DEBUG', msg, data); },
        warn: function(msg, data) { this.log('WARN', msg, data); },
        error: function(msg, data) { this.log('ERROR', msg, data); },
        success: function(msg, data) { this.log('SUCCESS', msg, data); },
        click: function(msg, data) { if (state.debugMode) this.log('CLICK', msg, data); },

        updateDebugPanel: function() {
            const panel = document.getElementById('nitro-debug-panel');
            if (!panel) return;

            const logDisplay = panel.querySelector('.debug-logs');
            if (logDisplay) {
                logDisplay.innerHTML = state.logs
                    .slice(-15) // Show last 15 entries
                    .map(entry => `
                        <div class="log-entry" style="font-size: 11px; margin: 2px 0; padding: 2px 4px; border-left: 2px solid ${this.getLevelColor(entry.level)}; opacity: 0.9;">
                            <span style="color: #888;">[${entry.timestamp}]</span>
                            <span style="color: ${this.getLevelColor(entry.level)}; font-weight: bold;">${entry.level}</span>
                            <span style="color: #ccc;">${entry.message}</span>
                        </div>
                    `)
                    .join('');
                logDisplay.scrollTop = logDisplay.scrollHeight;
            }
        },

        getLevelColor: function(level) {
            const colors = {
                'INFO': '#0099ff',
                'DEBUG': '#aa00ff',
                'WARN': '#ffaa00',
                'ERROR': '#ff0000',
                'SUCCESS': '#00ff00',
                'CLICK': '#ffff00'
            };
            return colors[level] || '#ffffff';
        },

        exportLogs: function() {
            const csv = state.logs
                .map(entry => `"${entry.timestamp}","${entry.level}","${entry.message}","${JSON.stringify(entry.data)}"`)
                .join('\n');
            
            const header = '"Timestamp","Level","Message","Data"\n';
            const blob = new Blob([header + csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `nitro-logs-${Date.now()}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            Logger.success('Logs exported to CSV');
        }
    };

    Logger.info('Script initialized', { version: '2.0', debugMode: state.debugMode });

    // ============================================================
    // TARGET DETECTION & VALIDATION
    // ============================================================
    const TargetFinder = {
        // Priority list of selectors to target
        selectors: [
            'canvas',                    // Primary: HTML5 canvas
            '#zoomResize',               // Orion Stars specific
            '[data-game-container]',     // Generic game container
            '#game-container',
            '.game-canvas',
            'div[style*="canvas"]'
        ],

        cache: null,
        lastValidated: 0,
        CACHE_TTL: 5000, // Re-validate every 5 seconds

        find: function() {
            const now = Date.now();
            
            // Return cached if still valid
            if (this.cache && (now - this.lastValidated < this.CACHE_TTL)) {
                return this.cache;
            }

            for (let selector of this.selectors) {
                const element = document.querySelector(selector);
                if (element && this.isValidGameElement(element)) {
                    this.cache = element;
                    this.lastValidated = now;
                    Logger.debug('Target found', { selector, element: element.tagName });
                    return element;
                }
            }

            Logger.warn('No valid game target found. Falling back to document.body');
            this.cache = document.body;
            this.lastValidated = now;
            return document.body;
        },

        isValidGameElement: function(element) {
            // Check if element is visible and interactive
            const rect = element.getBoundingClientRect();
            const isVisible = rect.width > 0 && rect.height > 0 && window.getComputedStyle(element).visibility !== 'hidden';
            const isNotDisabled = !element.hasAttribute('disabled');
            return isVisible && isNotDisabled;
        },

        invalidateCache: function() {
            this.cache = null;
            this.lastValidated = 0;
        }
    };

    // ============================================================
    // CLICK ENGINE
    // ============================================================
    const ClickEngine = {
        fireInterval: null,

        performBurst: function(x, y, count) {
            if (!state.nitroEnabled) {
                Logger.warn('Burst attempted while nitro disabled');
                return;
            }

            const target = TargetFinder.find();
            if (!target) {
                Logger.error('No valid target for burst');
                return;
            }

            Logger.click(`Burst triggered: ${count}x clicks`, { x, y, count });

            for (let i = 0; i < count; i++) {
                this.dispatchClick(target, x, y);
                state.totalClicks++;
            }
        },

        startContinuousFire: function(x, y) {
            if (!state.nitroEnabled || this.fireInterval) {
                return;
            }

            const target = TargetFinder.find();
            if (!target) {
                Logger.error('Cannot start fire - no valid target');
                return;
            }

            Logger.click('Continuous fire started', { x, y, delay: state.fireSpeed });

            // Show visual indicator
            this.showIndicator(x, y);

            this.fireInterval = setInterval(() => {
                this.dispatchClick(target, x, y);
                state.totalClicks++;
            }, state.fireSpeed);
        },

        stopContinuousFire: function() {
            if (this.fireInterval) {
                clearInterval(this.fireInterval);
                this.fireInterval = null;
                Logger.click('Continuous fire stopped', { totalInSession: state.totalClicks });
                this.hideIndicator();
            }
        },

        dispatchClick: function(target, x, y) {
            try {
                const options = {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    screenX: x,
                    screenY: y,
                    view: window
                };

                target.dispatchEvent(new MouseEvent('mousedown', options));
                target.dispatchEvent(new MouseEvent('mouseup', options));

                // Additional events for better game compatibility
                target.dispatchEvent(new PointerEvent('pointerdown', options));
                target.dispatchEvent(new PointerEvent('pointerup', options));

            } catch (err) {
                Logger.error('Click dispatch failed', { error: err.message, x, y });
            }
        },

        showIndicator: function(x, y) {
            let dot = document.getElementById('nitro-click-indicator');
            if (!dot) {
                dot = document.createElement('div');
                dot.id = 'nitro-click-indicator';
                dot.style = `
                    position: fixed;
                    width: ${CONFIG.DOT_SIZE}px;
                    height: ${CONFIG.DOT_SIZE}px;
                    background: radial-gradient(circle, #ff3333, #ff0000);
                    border-radius: 50%;
                    pointer-events: none;
                    z-index: 10001;
                    box-shadow: 0 0 15px #ff0000, inset 0 0 5px rgba(255,255,255,0.5);
                    transition: box-shadow 0.1s;
                `;
                document.body.appendChild(dot);
            }
            dot.style.display = 'block';
            dot.style.left = (x - CONFIG.DOT_SIZE / 2) + 'px';
            dot.style.top = (y - CONFIG.DOT_SIZE / 2) + 'px';
        },

        hideIndicator: function() {
            const dot = document.getElementById('nitro-click-indicator');
            if (dot) dot.style.display = 'none';
        }
    };

    // ============================================================
    // MULTI-CLICK DETECTION (Improved)
    // ============================================================
    const ClickDetector = {
        detect: function(x, y) {
            const now = Date.now();
            const timeSinceLastClick = now - state.lastClickTime;

            // Reset counter if outside burst window
            if (timeSinceLastClick > CONFIG.BURST_WINDOW) {
                state.clickCount = 0;
                Logger.debug('Click counter reset (timeout)', { timeSinceLastClick });
            }

            state.clickCount++;
            state.lastClickTime = now;

            Logger.debug(`Click #${state.clickCount}`, { 
                timeSinceLastClick, 
                bursts: `${CONFIG.BURST_WINDOW}ms window`
            });

            // Handle different click patterns
            switch (state.clickCount) {
                case 1:
                    Logger.info('Single click detected - starting continuous fire');
                    ClickEngine.startContinuousFire(x, y);
                    break;

                case 2:
                    Logger.success('Double-click detected - 2x burst activated');
                    ClickEngine.performBurst(x, y, CONFIG.DOUBLE_BURST_COUNT);
                    break;

                case 3:
                    Logger.success('Triple-click detected - 5x burst activated! 🎯');
                    ClickEngine.performBurst(x, y, CONFIG.TRIPLE_BURST_COUNT);
                    state.clickCount = 0; // Reset after triple
                    break;
            }
        }
    };

    // ============================================================
    // UI COMPONENTS
    // ============================================================
    const UI = {
        createMainPanel: function() {
            const container = document.createElement('div');
            container.id = 'nitro-main-panel';
            container.style = `
                position: fixed;
                top: 10px;
                left: 10px;
                z-index: 10000;
                background: linear-gradient(135deg, rgba(0, 0, 0, 0.95) 0%, rgba(20, 20, 30, 0.95) 100%);
                padding: 12px;
                border: 2px solid #00ff00;
                border-radius: 10px;
                display: flex;
                flex-direction: column;
                gap: 8px;
                color: white;
                font-family: 'Courier New', monospace;
                min-width: ${CONFIG.UI_PANEL_WIDTH}px;
                box-shadow: 0 0 20px rgba(0, 255, 0, 0.3), inset 0 0 10px rgba(0, 255, 0, 0.1);
            `;

            // Toggle Button
            const toggleBtn = document.createElement('button');
            toggleBtn.id = 'nitro-toggle-btn';
            toggleBtn.innerHTML = state.nitroEnabled ? '⚡ NITRO: ACTIVE' : '⏸ NITRO: STANDBY';
            toggleBtn.style = `
                padding: 10px;
                background: ${state.nitroEnabled ? 'linear-gradient(135deg, #006600 0%, #00aa00 100%)' : 'linear-gradient(135deg, #333 0%, #555 100%)'};
                color: white;
                border: 1px solid ${state.nitroEnabled ? '#00ff00' : '#666'};
                border-radius: 5px;
                cursor: pointer;
                font-weight: bold;
                text-transform: uppercase;
                font-size: 12px;
                transition: all 0.2s;
            `;
            toggleBtn.onclick = () => this.toggleNitro(toggleBtn);
            toggleBtn.onmouseover = () => toggleBtn.style.filter = 'brightness(1.2)';
            toggleBtn.onmouseout = () => toggleBtn.style.filter = 'brightness(1)';
            container.appendChild(toggleBtn);

            // Speed Label
            const speedLabel = document.createElement('div');
            speedLabel.id = 'nitro-speed-label';
            speedLabel.innerHTML = `⏱️ DELAY: <span style="color: #ffaa00; font-weight: bold;">${state.fireSpeed}ms</span>`;
            speedLabel.style = 'font-size: 12px; text-align: center; color: #00ff00; margin: 4px 0;';
            container.appendChild(speedLabel);

            // Speed Slider
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = CONFIG.MIN_DELAY;
            slider.max = CONFIG.MAX_DELAY;
            slider.value = state.fireSpeed;
            slider.id = 'nitro-speed-slider';
            slider.style = `
                width: 100%;
                height: 22px;
                cursor: pointer;
                accent-color: #00ff00;
            `;
            slider.oninput = (e) => this.updateSpeed(e.target.value, speedLabel);
            container.appendChild(slider);

            // Stats
            const stats = document.createElement('div');
            stats.id = 'nitro-stats';
            stats.style = `
                font-size: 11px;
                color: #888;
                text-align: center;
                padding: 6px;
                border-top: 1px solid #444;
                border-bottom: 1px solid #444;
            `;
            this.updateStats(stats);
            container.appendChild(stats);

            // Debug Toggle
            const debugBtn = document.createElement('button');
            debugBtn.innerHTML = state.debugMode ? '🐛 DEBUG: ON' : '🐛 DEBUG: OFF';
            debugBtn.style = `
                padding: 8px;
                background: ${state.debugMode ? '#440044' : '#333'};
                color: ${state.debugMode ? '#ff00ff' : '#888'};
                border: 1px solid ${state.debugMode ? '#ff00ff' : '#555'};
                border-radius: 5px;
                cursor: pointer;
                font-size: 11px;
                font-weight: bold;
                transition: all 0.2s;
            `;
            debugBtn.onclick = () => this.toggleDebugMode(debugBtn);
            container.appendChild(debugBtn);

            // Show Debug Panel Button
            const showDebugBtn = document.createElement('button');
            showDebugBtn.innerHTML = '📋 LOGS';
            showDebugBtn.style = `
                padding: 8px;
                background: #004488;
                color: #0099ff;
                border: 1px solid #0099ff;
                border-radius: 5px;
                cursor: pointer;
                font-size: 11px;
                font-weight: bold;
            `;
            showDebugBtn.onclick = () => this.toggleDebugPanel();
            container.appendChild(showDebugBtn);

            // Export Logs Button
            const exportBtn = document.createElement('button');
            exportBtn.innerHTML = '💾 EXPORT';
            exportBtn.style = `
                padding: 8px;
                background: #004400;
                color: #00ff00;
                border: 1px solid #00ff00;
                border-radius: 5px;
                cursor: pointer;
                font-size: 11px;
                font-weight: bold;
            `;
            exportBtn.onclick = () => Logger.exportLogs();
            container.appendChild(exportBtn);

            document.body.appendChild(container);
            Logger.success('Main UI panel created');

            // Update stats periodically
            setInterval(() => this.updateStats(stats), 1000);
        },

        createDebugPanel: function() {
            const panel = document.createElement('div');
            panel.id = 'nitro-debug-panel';
            panel.style = `
                position: fixed;
                top: 10px;
                right: 10px;
                z-index: 9999;
                background: rgba(0, 0, 0, 0.95);
                padding: 12px;
                border: 2px solid #0099ff;
                border-radius: 10px;
                width: 350px;
                max-height: 500px;
                display: none;
                flex-direction: column;
                gap: 8px;
                color: #0099ff;
                font-family: 'Courier New', monospace;
                font-size: 11px;
                box-shadow: 0 0 20px rgba(0, 153, 255, 0.3);
            `;

            // Title
            const title = document.createElement('div');
            title.style = `
                font-weight: bold;
                border-bottom: 1px solid #0099ff;
                padding-bottom: 4px;
                display: flex;
                justify-content: space-between;
            `;
            title.innerHTML = `
                <span>🐛 DEBUG LOGS</span>
                <button id="close-debug" style="
                    background: none;
                    border: none;
                    color: #0099ff;
                    cursor: pointer;
                    font-weight: bold;
                ">✕</button>
            `;
            panel.appendChild(title);

            // Log Display
            const logDisplay = document.createElement('div');
            logDisplay.className = 'debug-logs';
            logDisplay.style = `
                overflow-y: auto;
                max-height: 420px;
                border: 1px solid #0099ff;
                border-radius: 5px;
                padding: 6px;
                background: rgba(0, 20, 40, 0.8);
            `;
            panel.appendChild(logDisplay);

            document.body.appendChild(panel);

            // Close button handler
            document.getElementById('close-debug').onclick = () => {
                panel.style.display = 'none';
            };

            Logger.success('Debug panel created');
        },

        toggleNitro: function(button) {
            state.nitroEnabled = !state.nitroEnabled;
            button.innerHTML = state.nitroEnabled ? '⚡ NITRO: ACTIVE' : '⏸ NITRO: STANDBY';
            button.style.background = state.nitroEnabled 
                ? 'linear-gradient(135deg, #006600 0%, #00aa00 100%)' 
                : 'linear-gradient(135deg, #333 0%, #555 100%)';
            button.style.borderColor = state.nitroEnabled ? '#00ff00' : '#666';
            localStorage.setItem(CONFIG.STORAGE_PREFIX + 'active', state.nitroEnabled);
            Logger.success(`Nitro ${state.nitroEnabled ? 'ENABLED' : 'DISABLED'}`);
        },

        updateSpeed: function(value, label) {
            state.fireSpeed = parseInt(value);
            if (state.fireSpeed < CONFIG.MIN_DELAY) state.fireSpeed = CONFIG.MIN_DELAY;
            if (state.fireSpeed > CONFIG.MAX_DELAY) state.fireSpeed = CONFIG.MAX_DELAY;

            label.innerHTML = `⏱️ DELAY: <span style="color: #ffaa00; font-weight: bold;">${state.fireSpeed}ms</span>`;
            localStorage.setItem(CONFIG.STORAGE_PREFIX + 'speed', state.fireSpeed);
            Logger.debug('Speed updated', { fireSpeed: state.fireSpeed });
        },

        toggleDebugMode: function(button) {
            state.debugMode = !state.debugMode;
            button.innerHTML = state.debugMode ? '🐛 DEBUG: ON' : '🐛 DEBUG: OFF';
            button.style.background = state.debugMode ? '#440044' : '#333';
            button.style.color = state.debugMode ? '#ff00ff' : '#888';
            button.style.borderColor = state.debugMode ? '#ff00ff' : '#555';
            localStorage.setItem(CONFIG.STORAGE_PREFIX + 'debug', state.debugMode);
            Logger.success(`Debug mode ${state.debugMode ? 'ENABLED' : 'DISABLED'}`);
        },

        toggleDebugPanel: function() {
            const panel = document.getElementById('nitro-debug-panel');
            if (!panel) this.createDebugPanel();
            const displayPanel = document.getElementById('nitro-debug-panel');
            displayPanel.style.display = displayPanel.style.display === 'none' ? 'flex' : 'none';
        },

        updateStats: function(statsDiv) {
            const uptime = Math.floor((Date.now() - state.sessionStartTime) / 1000);
            const hours = Math.floor(uptime / 3600);
            const minutes = Math.floor((uptime % 3600) / 60);
            const seconds = uptime % 60;
            const uptimeStr = `${hours}h ${minutes}m ${seconds}s`;

            statsDiv.innerHTML = `
                📊 Total Clicks: <span style="color: #00ff00;">${state.totalClicks}</span><br>
                ⏰ Uptime: <span style="color: #ffaa00;">${uptimeStr}</span><br>
                🎯 State: <span style="color: ${state.nitroEnabled ? '#00ff00' : '#ff0000'};"><strong>${state.nitroEnabled ? 'ACTIVE' : 'STANDBY'}</strong></span>
            `;
        }
    };

    // ============================================================
    // GAME MECHANICS DOCUMENTATION
    // ============================================================
    const displayGameMechanics = function() {
        console.log('%c=== ORION STARS / FIRE KIRIN / PANDA MASTER - GAME MECHANICS ===', 'color: #00ff00; font-size: 14px; font-weight: bold;');
        console.log('%c' + GAME_MECHANICS.description, 'color: #0099ff; font-size: 12px;');
        console.log('\n%c📋 SUPPORTED MECHANICS:', 'color: #ffaa00; font-size: 12px; font-weight: bold;');

        Object.entries(GAME_MECHANICS.mechanics).forEach(([key, mechanic]) => {
            console.log(`\n%c${mechanic.name.toUpperCase()}`, 'color: #00ff00; font-weight: bold; font-size: 11px;');
            console.log(`%c  Description: ${mechanic.description}`, 'color: #ccc; font-size: 11px;');
            console.log(`%c  Example: ${mechanic.example}`, 'color: #888; font-size: 11px; font-style: italic;');
        });

        console.log('\n%c💡 TIPS FOR OPTIMAL PLAY:', 'color: #ffaa00; font-size: 12px; font-weight: bold;');
        console.log(`%c• Delay 5-10ms: Fastest clicks, may cause lag. Use for burst attacks.`, 'color: #ccc; font-size: 11px;');
        console.log(`%c• Delay 15-20ms: Balanced speed and stability. Default recommended setting.`, 'color: #ccc; font-size: 11px;');
        console.log(`%c• Delay 25-35ms: Slower but most stable. Use if game lags with lower values.`, 'color: #ccc; font-size: 11px;');
        console.log(`%c• Single Hold: Good for accumulating continuous points on regular fish.`, 'color: #ccc; font-size: 11px;');
        console.log(`%c• Double-Tap: Use when combo meter is filling to maximize multiplier.`, 'color: #ccc; font-size: 11px;');
        console.log(`%c• Triple-Tap: Deploy on high-value fish or when jackpot meter is active.`, 'color: #ccc; font-size: 11px;');
    };

    // ============================================================
    // EVENT LISTENERS
    // ============================================================
    window.addEventListener('pointerdown', (e) => {
        // Ignore clicks on UI
        if (document.getElementById('nitro-main-panel')?.contains(e.target)) return;
        if (document.getElementById('nitro-debug-panel')?.contains(e.target)) return;

        ClickDetector.detect(e.clientX, e.clientY);
    }, true);

    window.addEventListener('pointerup', () => {
        ClickEngine.stopContinuousFire();
    }, true);

    window.addEventListener('pointercancel', () => {
        ClickEngine.stopContinuousFire();
    }, true);

    // Reset click counter on visibility change
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            ClickEngine.stopContinuousFire();
            Logger.info('Page hidden - auto-fire stopped');
        }
    });

    // ============================================================
    // INITIALIZATION
    // ============================================================
    window.addEventListener('load', () => {
        setTimeout(() => {
            UI.createMainPanel();
            UI.createDebugPanel();
            displayGameMechanics();
            Logger.success('Script fully initialized and ready to use! 🚀');
            Logger.info('Type "nitroStats()" in console for real-time stats');
            Logger.info('Type "nitroLogs()" in console to view log history');
        }, 500);
    });

    // ============================================================
    // GLOBAL CONSOLE HELPERS
    // ============================================================
    window.nitroStats = function() {
        const uptime = Math.floor((Date.now() - state.sessionStartTime) / 1000);
        console.table({
            'Nitro Enabled': state.nitroEnabled,
            'Click Delay': `${state.fireSpeed}ms`,
            'Debug Mode': state.debugMode,
            'Total Clicks': state.totalClicks,
            'Current Count': state.clickCount,
            'Session Uptime': `${uptime}s`,
            'Logs Stored': state.logs.length
        });
    };

    window.nitroLogs = function() {
        console.table(state.logs.map(log => ({
            'Time': log.timestamp,
            'Level': log.level,
            'Message': log.message,
            'Elapsed': `${log.elapsed}ms`
        })));
    };

    window.nitroClearLogs = function() {
        state.logs = [];
        Logger.success('Logs cleared');
    };

    Logger.info('Global helpers loaded: nitroStats(), nitroLogs(), nitroClearLogs()');

})();