/**
 * ============================================================================
 * JASPE NETWORK SUITE — LATIA THEME MANAGER (10 DARK + 10 LIGHT + CUSTOM)
 * Zero "Blender" branding | Full Light/Dark contrast | Interactive Custom Editor
 * ============================================================================
 */
(function (window) {
  'use strict';

  const THEME_STORAGE_KEY = 'jaspe_app_theme';
  const CUSTOM_STORAGE_KEY = 'jaspe_custom_theme_colors';

  const THEMES = [
    // ==================== 10 TEMAS OSCUROS ====================
    {
      id: 'latia-dark', mode: 'dark', name: 'Latia Dark (Original)', tag: 'Oscuro • Por defecto',
      bg900: '#181818', bg850: '#1e1e1e', bg800: '#242424', bg700: '#2d2d2d', bg600: '#383838', bg500: '#454545',
      accent: '#ea7600', accent2: '#38bdf8', textPrimary: '#f1f5f9', textMuted: '#94a3b8',
      borderDark: '#121212', borderLight: '#363636', canvasBg: '#12141a'
    },
    {
      id: 'nord-dark', mode: 'dark', name: 'Nord Dark', tag: 'Oscuro • Ártico',
      bg900: '#242933', bg850: '#2e3440', bg800: '#3b4252', bg700: '#434c5e', bg600: '#4c566a', bg500: '#5e81ac',
      accent: '#88c0d0', accent2: '#81a1c1', textPrimary: '#eceff4', textMuted: '#d8dee9',
      borderDark: '#1d2129', borderLight: '#4c566a', canvasBg: '#20252e'
    },
    {
      id: 'dracula', mode: 'dark', name: 'Dracula Official', tag: 'Oscuro • Púrpura',
      bg900: '#1e1f29', bg850: '#282a36', bg800: '#303341', bg700: '#3b3e4f', bg600: '#44475a', bg500: '#6272a4',
      accent: '#bd93f9', accent2: '#50fa7b', textPrimary: '#f8f8f2', textMuted: '#b9c0d9',
      borderDark: '#181922', borderLight: '#44475a', canvasBg: '#1a1b24'
    },
    {
      id: 'tokyo-night', mode: 'dark', name: 'Tokyo Night', tag: 'Oscuro • Neón',
      bg900: '#13141c', bg850: '#1a1b26', bg800: '#24283b', bg700: '#292e42', bg600: '#333952', bg500: '#414868',
      accent: '#7aa2f7', accent2: '#bb9af7', textPrimary: '#c0caf5', textMuted: '#9aa5ce',
      borderDark: '#0f1017', borderLight: '#363d59', canvasBg: '#11121a'
    },
    {
      id: 'catppuccin-mocha', mode: 'dark', name: 'Catppuccin Mocha', tag: 'Oscuro • Pastel',
      bg900: '#11111b', bg850: '#181825', bg800: '#1e1e2e', bg700: '#313244', bg600: '#45475a', bg500: '#585b70',
      accent: '#fab387', accent2: '#89b4fa', textPrimary: '#cdd6f4', textMuted: '#a6adc8',
      borderDark: '#0d0d15', borderLight: '#45475a', canvasBg: '#12121d'
    },
    {
      id: 'gruvbox-dark', mode: 'dark', name: 'Gruvbox Dark', tag: 'Oscuro • Retro',
      bg900: '#1d2021', bg850: '#282828', bg800: '#32302f', bg700: '#3c3836', bg600: '#504945', bg500: '#665c54',
      accent: '#fe8019', accent2: '#b8bb26', textPrimary: '#ebdbb2', textMuted: '#bdae93',
      borderDark: '#161819', borderLight: '#504945', canvasBg: '#1b1d1e'
    },
    {
      id: 'one-dark', mode: 'dark', name: 'One Dark Pro', tag: 'Oscuro • Clásico',
      bg900: '#1e2127', bg850: '#21252b', bg800: '#282c34', bg700: '#313640', bg600: '#3e4451', bg500: '#4b5263',
      accent: '#61afef', accent2: '#98c379', textPrimary: '#abb2bf', textMuted: '#828997',
      borderDark: '#16191e', borderLight: '#3e4451', canvasBg: '#1a1d23'
    },
    {
      id: 'monokai-pro', mode: 'dark', name: 'Monokai Pro', tag: 'Oscuro • Contraste',
      bg900: '#1e1f1c', bg850: '#272822', bg800: '#2e2f29', bg700: '#383a32', bg600: '#49483e', bg500: '#5e5d52',
      accent: '#ffd866', accent2: '#ff6188', textPrimary: '#fcfcfa', textMuted: '#c1c0b8',
      borderDark: '#151614', borderLight: '#49483e', canvasBg: '#1b1c19'
    },
    {
      id: 'solarized-dark', mode: 'dark', name: 'Solarized Dark', tag: 'Oscuro • Precisión',
      bg900: '#001e26', bg850: '#002b36', bg800: '#073642', bg700: '#0d4554', bg600: '#175464', bg500: '#266878',
      accent: '#2aa198', accent2: '#b58900', textPrimary: '#eee8d5', textMuted: '#93a1a1',
      borderDark: '#00171d', borderLight: '#175464', canvasBg: '#00222b'
    },
    {
      id: 'rose-pine', mode: 'dark', name: 'Rosé Pine', tag: 'Oscuro • Elegante',
      bg900: '#13111c', bg850: '#191724', bg800: '#1f1d2e', bg700: '#26233a', bg600: '#403d52', bg500: '#524f67',
      accent: '#ebbcba', accent2: '#c4a7e7', textPrimary: '#e0def4', textMuted: '#908caa',
      borderDark: '#0f0d16', borderLight: '#403d52', canvasBg: '#151320'
    },

    // ==================== 10 TEMAS CLAROS ====================
    {
      id: 'latia-light', mode: 'light', name: 'Latia Light (Oficial)', tag: 'Claro • Por defecto',
      bg900: '#e2e8f0', bg850: '#f1f5f9', bg800: '#ffffff', bg700: '#e8edf3', bg600: '#cbd5e1', bg500: '#94a3b8',
      accent: '#d97706', accent2: '#0284c7', textPrimary: '#0f172a', textMuted: '#475569',
      borderDark: '#cbd5e1', borderLight: '#94a3b8', canvasBg: '#f8fafc'
    },
    {
      id: 'nord-light', mode: 'light', name: 'Nord Light (Snow Storm)', tag: 'Claro • Nórdico',
      bg900: '#d8dee9', bg850: '#e5e9f0', bg800: '#eceff4', bg700: '#d8dee9', bg600: '#c7d0df', bg500: '#aebacf',
      accent: '#5e81ac', accent2: '#88c0d0', textPrimary: '#2e3440', textMuted: '#4c566a',
      borderDark: '#c0c8d6', borderLight: '#aebacf', canvasBg: '#f4f6f9'
    },
    {
      id: 'github-light', mode: 'light', name: 'GitHub Light', tag: 'Claro • Limpio',
      bg900: '#eaeef2', bg850: '#f6f8fa', bg800: '#ffffff', bg700: '#eef2f6', bg600: '#d0d7de', bg500: '#afb8c1',
      accent: '#0969da', accent2: '#1a7f37', textPrimary: '#1f2328', textMuted: '#59636e',
      borderDark: '#d0d7de', borderLight: '#afb8c1', canvasBg: '#ffffff'
    },
    {
      id: 'catppuccin-latte', mode: 'light', name: 'Catppuccin Latte', tag: 'Claro • Suave',
      bg900: '#dce0e8', bg850: '#e6e9ef', bg800: '#eff1f5', bg700: '#ccd0da', bg600: '#bcc0cc', bg500: '#9ca0b0',
      accent: '#fe640b', accent2: '#1e66f5', textPrimary: '#4c4f69', textMuted: '#6c6f85',
      borderDark: '#bcc0cc', borderLight: '#9ca0b0', canvasBg: '#f5f6fa'
    },
    {
      id: 'gruvbox-light', mode: 'light', name: 'Gruvbox Light', tag: 'Claro • Cálido',
      bg900: '#ebdbb2', bg850: '#f2e5bc', bg800: '#fbf1c7', bg700: '#d5c4a1', bg600: '#bdae93', bg500: '#a89984',
      accent: '#af3a03', accent2: '#076678', textPrimary: '#3c3836', textMuted: '#665c54',
      borderDark: '#d5c4a1', borderLight: '#bdae93', canvasBg: '#fdf6dc'
    },
    {
      id: 'one-light', mode: 'light', name: 'One Light', tag: 'Claro • Técnico',
      bg900: '#e5e5e6', bg850: '#f0f0f2', bg800: '#fafafa', bg700: '#e3e4e8', bg600: '#d0d1d7', bg500: '#a0a1a7',
      accent: '#4078f2', accent2: '#50a14f', textPrimary: '#383a42', textMuted: '#696c77',
      borderDark: '#d0d1d7', borderLight: '#b8b9c0', canvasBg: '#fcfcfc'
    },
    {
      id: 'solarized-light', mode: 'light', name: 'Solarized Light', tag: 'Claro • Crema',
      bg900: '#eee8d5', bg850: '#f5efdc', bg800: '#fdf6e3', bg700: '#e3ddc9', bg600: '#d3ccb7', bg500: '#93a1a1',
      accent: '#268bd2', accent2: '#cb4b16', textPrimary: '#073642', textMuted: '#586e75',
      borderDark: '#d8d0ba', borderLight: '#b8b19c', canvasBg: '#fef9eb'
    },
    {
      id: 'rose-pine-dawn', mode: 'light', name: 'Rosé Pine Dawn', tag: 'Claro • Editorial',
      bg900: '#f2e9e1', bg850: '#faf4ed', bg800: '#fffaf3', bg700: '#dfdad9', bg600: '#cecacd', bg500: '#9893a5',
      accent: '#d7827e', accent2: '#286983', textPrimary: '#575279', textMuted: '#797593',
      borderDark: '#dfdad9', borderLight: '#cecacd', canvasBg: '#fcf7f1'
    },
    {
      id: 'paper-daylight', mode: 'light', name: 'Paper Daylight', tag: 'Claro • Aula',
      bg900: '#e5e7eb', bg850: '#f3f4f6', bg800: '#ffffff', bg700: '#e5e7eb', bg600: '#d1d5db', bg500: '#9ca3af',
      accent: '#2563eb', accent2: '#ea580c', textPrimary: '#111827', textMuted: '#4b5563',
      borderDark: '#d1d5db', borderLight: '#9ca3af', canvasBg: '#f9fafb'
    },
    {
      id: 'ayu-light', mode: 'light', name: 'Ayu Light', tag: 'Claro • Minimal',
      bg900: '#ededed', bg850: '#f3f4f5', bg800: '#fafafa', bg700: '#e7e8eb', bg600: '#d8d9dd', bg500: '#abb0b6',
      accent: '#ff9940', accent2: '#399ee6', textPrimary: '#575f66', textMuted: '#787b80',
      borderDark: '#d8d9dd', borderLight: '#c2c5cb', canvasBg: '#fcfcfc'
    }
  ];

  const DEFAULT_CUSTOM = {
    bg900: '#161922',
    bg850: '#1e222e',
    bg800: '#252a38',
    accent: '#ea7600',
    textPrimary: '#f8fafc',
    textMuted: '#94a3b8',
    borderLight: '#334155',
    canvasBg: '#12151e'
  };

  function _hexLuminance(hex) {
    try {
      const clean = (hex || '#000000').replace('#', '');
      const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
      const r = parseInt(full.slice(0, 2), 16) / 255;
      const g = parseInt(full.slice(2, 4), 16) / 255;
      const b = parseInt(full.slice(4, 6), 16) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    } catch (e) { return 0.1; }
  }

  class ThemeManager {
    constructor() {
      this.themes = THEMES;
      this.customColors = this.loadCustomColors();
      const saved = (localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem('jaspe_theme') || 'latia-dark');
      this.currentThemeId = saved === 'blender-dark' ? 'latia-dark' : saved;
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.applyTheme(this.currentThemeId, false));
      } else {
        this.applyTheme(this.currentThemeId, false);
      }
    }

    getCatalogForCards() {
      const list = THEMES.map(t => ({
        id: t.id,
        mode: t.mode,
        name: t.name,
        tag: t.tag,
        colors: [t.bg900, t.bg800, t.accent, t.accent2]
      }));
      const c = this.customColors;
      list.push({
        id: 'custom',
        mode: _hexLuminance(c.bg800) > 0.5 ? 'light' : 'dark',
        name: 'Custom (Personalizado)',
        tag: 'Editor libre',
        colors: [c.bg900, c.bg800, c.accent, c.canvasBg]
      });
      return list;
    }

    loadCustomColors() {
      try {
        const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
        if (raw) return Object.assign({}, DEFAULT_CUSTOM, JSON.parse(raw));
      } catch (e) { }
      return Object.assign({}, DEFAULT_CUSTOM);
    }

    saveCustomColors(colors) {
      this.customColors = Object.assign({}, DEFAULT_CUSTOM, colors);
      try { localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(this.customColors)); } catch (e) { }
    }

    _resolveThemeSpec(themeId) {
      const cleanId = themeId === 'blender-dark' ? 'latia-dark' : themeId;
      if (cleanId === 'custom') {
        const c = this.customColors;
        const isLight = _hexLuminance(c.bg800) > 0.5;
        return {
          id: 'custom',
          mode: isLight ? 'light' : 'dark',
          bg900: c.bg900,
          bg850: c.bg850,
          bg800: c.bg800,
          bg700: isLight ? c.bg900 : c.bg800,
          bg600: c.borderLight,
          bg500: c.accent,
          accent: c.accent,
          accent2: c.accent,
          textPrimary: c.textPrimary,
          textMuted: c.textMuted,
          borderDark: c.borderLight,
          borderLight: c.borderLight,
          canvasBg: c.canvasBg
        };
      }
      return THEMES.find(t => t.id === cleanId) || THEMES[0];
    }

    applyTheme(themeId, persistRemote = true) {
      const spec = this._resolveThemeSpec(themeId);
      this.currentThemeId = spec.id;
      const root = document.documentElement;
      root.setAttribute('data-theme', spec.id);
      root.setAttribute('data-theme-mode', spec.mode);
      if (document.body) {
        document.body.setAttribute('data-theme', spec.id);
        document.body.setAttribute('data-theme-mode', spec.mode);
        document.body.classList.toggle('theme-light-mode', spec.mode === 'light');
      }
      const statusThemeEl = document.getElementById('status-active-theme');
      if (statusThemeEl) {
        statusThemeEl.textContent = spec.name || spec.id;
      }

      // Apply tokens directly to ALL CSS variables (including 750/650/400/300 & borders)
      const isLight = spec.mode === 'light';
      const vars = {
        '--blender-dark-900': spec.bg900,
        '--blender-dark-850': spec.bg850,
        '--blender-dark-800': spec.bg800,
        '--blender-dark-750': isLight ? spec.bg850 : spec.bg700,
        '--blender-dark-700': spec.bg700,
        '--blender-dark-650': isLight ? spec.bg700 : spec.bg600,
        '--blender-dark-600': spec.bg600,
        '--blender-dark-500': isLight ? spec.bg700 : spec.bg500,
        '--blender-dark-400': isLight ? spec.bg600 : spec.bg500,
        '--blender-dark-300': spec.borderLight,
        '--blender-viewport-bg': spec.canvasBg,
        '--blender-viewport-gradient': spec.canvasBg,
        '--blender-grid-line': isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(255, 255, 255, 0.04)',
        '--blender-orange': spec.accent,
        '--text-primary': spec.textPrimary,
        '--text-secondary': spec.textMuted,
        '--text-muted': spec.textMuted,
        '--text-white': isLight ? spec.textPrimary : '#ffffff',
        '--blender-border-dark': spec.borderDark,
        '--blender-border': spec.borderDark,
        '--blender-border-light': spec.borderLight,
        '--blender-border-subtle': isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.06)',
        '--blender-shadow-panel': isLight ? '0 4px 14px rgba(15, 23, 42, 0.10)' : '0 4px 16px rgba(0, 0, 0, 0.5)',
        '--blender-shadow-popup': isLight ? '0 10px 28px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15,23,42,0.08)' : '0 10px 32px rgba(0, 0, 0, 0.7), 0 0 0 1px #191919',
        '--blender-bevel-btn': isLight ? '0 1px 2px rgba(15, 23, 42, 0.08)' : 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.3)',
        '--latia-canvas-bg': spec.canvasBg,
        '--latia-input-bg': isLight ? '#ffffff' : spec.bg900,
        '--latia-border': spec.borderLight,
        '--latia-focus-border': spec.accent
      };
      Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));

      this._injectModeStylesheet(spec);

      // Keep canvas background & redraw synced
      const canvas = document.getElementById('network-canvas');
      if (canvas) canvas.style.background = spec.canvasBg;
      if (window.app?.canvasRenderer) window.app.canvasRenderer.render();
      if (window.canvasTextAndTables) window.canvasTextAndTables.render();

      try {
        localStorage.setItem(THEME_STORAGE_KEY, spec.id);
        localStorage.setItem('jaspe_theme', spec.id);
      } catch (e) { }

      // Sync theme permanently to authenticated user's profile (local + cloud DB)
      if (persistRemote && window.authManager?.currentUser && !window.authManager.currentUser.isGuest) {
        const u = window.authManager.currentUser;
        if (u.theme !== spec.id) {
          u.theme = spec.id;
          try { window.authManager.saveSession(u); } catch (e) { }
        }
        try {
          fetch(`${window.authManager.getApiBase()}/api/auth/profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              oldUsername: u.username,
              username: u.username,
              email: u.email || '',
              theme: spec.id,
              customThemeColors: spec.id === 'custom' ? this.customColors : undefined
            })
          }).catch(() => { });
        } catch (e) { }
      }
    }

    _injectModeStylesheet(spec) {
      let style = document.getElementById('latia-dynamic-theme-styles');
      if (!style) {
        style = document.createElement('style');
        style.id = 'latia-dynamic-theme-styles';
        document.head.appendChild(style);
      }
      const isLight = spec.mode === 'light';
      style.textContent = `
        /* Themed Scrollbars (Zero-flicker, adapts to all 10 Dark + 10 Light + Custom themes) */
        * {
          scrollbar-color: ${spec.borderLight} ${spec.bg900};
          scrollbar-width: thin;
        }
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        ::-webkit-scrollbar-track {
          background: ${spec.bg900} !important;
        }
        ::-webkit-scrollbar-thumb {
          background: ${isLight ? spec.borderLight : spec.bg600} !important;
          border-radius: 4px;
          border: 2px solid ${spec.bg900};
        }
        ::-webkit-scrollbar-thumb:hover {
          background: ${spec.accent} !important;
        }

        body { background-color: ${spec.bg900}; color: ${spec.textPrimary}; }
        #top-menu-bar, #main-toolbar, #bottom-dock-container, #pt-device-dock {
          background-color: ${spec.bg850} !important;
          border-color: ${spec.borderDark} !important;
          color: ${spec.textPrimary} !important;
        }
        #canvas-container, #canvas-wrapper, #logical-view, #network-canvas {
          background-color: ${spec.canvasBg} !important;
          background-image: none !important;
        }
        ${isLight ? `
          /* Topbar, Menus & Workspace Tabs */
          #top-menu-bar, #main-toolbar {
            background: ${spec.bg850} !important;
            border-bottom: 1px solid ${spec.borderDark} !important;
          }
          .menu-brand-title, .menu-item-dropdown, .menu-item-dropdown > span,
          .blender-ws-tab, .tb-btn, .top-menu-right, .blender-scene-stats, .blender-scene-stats strong {
            color: ${spec.textPrimary} !important;
          }
          .menu-item-dropdown:hover, .blender-ws-tab:hover, .tb-btn:hover {
            background-color: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
          }
          .blender-ws-tab.active {
            background-color: ${spec.bg800} !important;
            color: ${spec.accent} !important;
            border: 1px solid ${spec.accent} !important;
            font-weight: 700 !important;
          }
          .menu-dropdown-content {
            background-color: ${spec.bg800} !important;
            border: 1px solid ${spec.borderLight} !important;
            box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14) !important;
          }
          .menu-dropdown-content a {
            color: ${spec.textPrimary} !important;
          }
          .menu-dropdown-content a:hover {
            background-color: ${spec.accent} !important;
            color: #ffffff !important;
          }
          #btn-nav-home-hub {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          #btn-nav-home-hub:hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
            color: ${spec.accent} !important;
          }

          /* Segmented Controls (2D/3D, Lógica/Racks 19") & Toolbar Buttons */
          .segmented-control, .toolbar-segmented {
            background: ${spec.bg900} !important;
            border: 1px solid ${spec.borderLight} !important;
            box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.08) !important;
          }
          .segmented-btn, .toolbar-seg-btn {
            background: transparent !important;
            color: ${spec.textMuted} !important;
            border-color: transparent !important;
          }
          .tb-btn {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }
          .segmented-btn.active, .toolbar-seg-btn.active {
            background: ${spec.accent} !important;
            color: #ffffff !important;
            border-color: ${spec.accent} !important;
            font-weight: 700 !important;
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.22) !important;
          }
          .segmented-btn.active span, .toolbar-seg-btn.active span {
            color: #ffffff !important;
          }

          /* Left Workspace Tools Sidebar */
          #workspace-tools-bar {
            background: ${spec.bg850} !important;
            border-right: 1px solid ${spec.borderDark} !important;
          }
          .ws-tool-btn {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderDark} !important;
          }
          .ws-tool-btn:hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
          }
          .ws-tool-btn.active {
            background: ${spec.accent} !important;
            color: #ffffff !important;
            border-color: ${spec.accent} !important;
          }
          .ws-tool-btn.active svg, .ws-tool-btn.active .tool-icon {
            color: #ffffff !important;
          }

          /* Viewport HUD */
          .viewport-hud-left, .viewport-hud-left span, .viewport-hud-left strong {
            color: ${spec.textPrimary} !important;
            text-shadow: 0 1px 2px rgba(255, 255, 255, 0.85) !important;
          }

          /* Right Sidebar (#side-panel) */
          #side-panel, #right-sidebar, .sidebar-panel, .side-panel-header, .side-panel-content {
            background-color: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          .side-panel-header {
            background-color: ${spec.bg900} !important;
          }
          #side-panel-title, .side-panel-title-group, .icon-btn-close {
            color: ${spec.textPrimary} !important;
          }

          /* Bottom Device Dock & Categories */
          #bottom-dock, #pt-device-dock, .dock-main-area, .dock-models-area, .dock-mode-controller {
            background-color: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          .dock-cat-btn {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderDark} !important;
          }
          .dock-cat-btn:hover {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
          }
          .dock-cat-btn.active {
            background: ${spec.accent} !important;
            color: #ffffff !important;
            border-color: ${spec.accent} !important;
          }
          .dock-cat-btn.active .dock-cat-icon, .dock-cat-btn.active .dock-cat-title {
            color: #ffffff !important;
          }
          .dock-model-card, .device-card-dock {
            background: ${spec.bg800} !important;
            border: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          .dock-model-card:hover, .device-card-dock:hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12) !important;
          }
          .dock-model-name, .device-name-dock {
            color: ${spec.textPrimary} !important;
          }

          /* Simulation Controller & Bottom Diagnostics Drawer */
          .simulation-toggle-tabs {
            background: ${spec.bg900} !important;
            border: 1px solid ${spec.borderDark} !important;
          }
          .sim-tab {
            background: transparent !important;
            color: ${spec.textMuted} !important;
          }
          .sim-tab.active {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.10) !important;
          }
          .tb-transport-btn {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderDark} !important;
          }
          .tb-transport-btn.btn-play-orange {
            background: ${spec.accent} !important;
            color: #ffffff !important;
            border-color: ${spec.accent} !important;
          }
          .sim-digital-stopwatch, .timeline-frame-counter {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderDark} !important;
          }
          #dock-bottom-drawer, .drawer-header {
            background: ${spec.bg900} !important;
            border-top: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          #dock-bottom-drawer .drawer-tab, #dock-bottom-drawer .drawer-tab strong {
            color: ${spec.textPrimary} !important;
          }
          .drawer-action-btn {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          .drawer-action-btn:hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
          }

          /* Modals, Panels, Dedicated Views & ALL Sub-Windows (History, Nmap, Wireshark, CAD, Budget, Labs, Subnets, AI, MCP, Blueprint, Device Config, PDU) */
          .modal-box, .modal-content, .suite-modal-window, .cisco-modal-window,
          .device-dialog-box, .ai-gemini-box, .mcp-modal-box,
          #pdu-floating-mini-widget, .pdu-mini-body, .pdu-mini-details-drawer,
          #subnet-view, #physical-view, #physical-content-area, #subnet-content-area,
          .physical-toolbar, .subnet-workspace-content,
          #change-history-modal .modal-box, #nmap-modal .modal-box, #wireshark-modal .modal-box,
          #flow-graph-modal .modal-box, #cad-zones-modal .modal-box, #budget-modal .modal-box,
          #guided-labs-modal .modal-box, #modal-asistente-ia .modal-box, #modal-mcp-console .modal-box,
          #modal-pref .modal-box, #modal-cisco-device .modal-box {
            background: ${spec.bg800} !important;
            background-color: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
          }
          .modal-header, .suite-modal-header, .modal-footer, .suite-modal-footer,
          .device-dialog-header, .mcp-header, .pdu-mini-header,
          .device-tabs-bar, .cisco-tabs-bar, .physical-toolbar {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          .modal-body, .mcp-modal-content, .device-dialog-body, .side-panel-content {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
          }
          .modal-header h3, .modal-header h2, .modal-header h4, .suite-modal-title,
          .modal-box h1, .modal-box h2, .modal-box h3, .modal-box h4, .modal-box h5,
          .modal-box label, .modal-box p, .modal-box li, .modal-box td, .modal-box th,
          #side-panel label, #side-panel p, #side-panel span, #side-panel strong, #side-panel div,
          #subnet-view h1, #subnet-view h2, #subnet-view h3, #subnet-view label, #subnet-view td, #subnet-view th,
          #physical-view h1, #physical-view h2, #physical-view h3, #physical-view label,
          .pdu-mini-table td, .pdu-mini-table th, #pdu-drawer-content {
            color: ${spec.textPrimary} !important;
          }
          .modal-box table, #subnet-view table, .pdu-mini-table {
            border-color: ${spec.borderDark} !important;
          }
          .modal-box th, #subnet-view th, .pdu-mini-table th {
            background: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
          }
          .modal-box td, #subnet-view td, .pdu-mini-table td {
            border-color: ${spec.borderDark} !important;
          }

          /* Global Remapper for Inline Dark Backgrounds in Dynamic JS Modals (History, Nmap, CAD, Budget, Labs, AI, MCP, Blueprint, Device Config) */
          body.theme-light-mode [style*="background:#0f172a"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background: #0f172a"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#0d121c"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#090d14"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#111827"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#161920"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#1e293b"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background: #1e293b"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#18181b"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#12151e"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#0b0f19"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:#0a0e17"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:rgba(15,23,42"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background: rgba(15, 23, 42"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background:rgba(30,41,59"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background: rgba(30, 41, 59"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background-color:#0f172a"]:not(.cli-terminal):not(.ios-terminal):not(pre),
          body.theme-light-mode [style*="background-color:#1e293b"]:not(.cli-terminal):not(.ios-terminal):not(pre) {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }

          /* Global Remapper for Inline Pale/White Text Colors so NOTHING is invisible on Light Surfaces */
          body.theme-light-mode [style*="color:#f8fafc"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color: #f8fafc"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color:#f1f5f9"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color: #f1f5f9"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color:#e2e8f0"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color: #e2e8f0"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color:#cbd5e1"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color: #cbd5e1"]:not(.btn-primary):not(.badge-pt):not(.ws-tool-btn.active):not(.dock-cat-btn.active):not(.cli-terminal *),
          body.theme-light-mode [style*="color:#94a3b8"]:not(.cli-terminal *),
          body.theme-light-mode [style*="color: #94a3b8"]:not(.cli-terminal *) {
            color: ${spec.textPrimary} !important;
          }

          /* Keep white text ONLY on explicit solid accent buttons/badges */
          body.theme-light-mode .btn-primary,
          body.theme-light-mode .badge-pt,
          body.theme-light-mode [style*="background:#ea7600"],
          body.theme-light-mode [style*="background: #ea7600"],
          body.theme-light-mode [style*="background:#EA7600"],
          body.theme-light-mode [style*="background:#16a34a"],
          body.theme-light-mode [style*="background:#2563eb"],
          body.theme-light-mode [style*="background:#dc2626"],
          body.theme-light-mode [style*="background:linear-gradient(135deg,#ea7600"],
          body.theme-light-mode [style*="background: linear-gradient(135deg, #ea7600"] {
            color: #ffffff !important;
          }

          /* Secondary & Modal Buttons (Preferences, Blueprint, Device Config, etc.) */
          .btn-secondary, .btn-cancel, .btn-outline, .modal-box button:not(.btn-primary):not(.btn-danger):not(.modal-close) {
            background: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          .btn-secondary:hover, .btn-cancel:hover, .modal-box button:not(.btn-primary):not(.btn-danger):not(.modal-close):hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
          }
          .modal-close, .suite-modal-close {
            color: ${spec.textPrimary} !important;
          }

          /* Range Sliders (Blueprint Calibration & Preferences) */
          input[type="range"] {
            -webkit-appearance: none;
            appearance: none;
            height: 6px !important;
            border-radius: 4px !important;
            background: ${spec.borderDark} !important;
            outline: none;
          }
          input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 15px;
            height: 15px;
            border-radius: 50%;
            background: ${spec.accent};
            border: 2px solid #ffffff;
            box-shadow: 0 1px 4px rgba(15, 23, 42, 0.35);
            cursor: pointer;
          }

          /* Inputs, Selects, Search Boxes (High specificity to override inline dark styles in Preferences/Nmap/etc.) */
          body.theme-light-mode input:not([type="color"]):not([type="range"]):not([type="checkbox"]):not([type="radio"]),
          body.theme-light-mode select,
          body.theme-light-mode textarea {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          body.theme-light-mode select option {
            background: #ffffff !important;
            color: ${spec.textPrimary} !important;
          }
          .app-search-box {
            background: #ffffff !important;
            border-color: ${spec.borderLight} !important;
          }
          .app-search-box .search-icon {
            color: ${spec.textMuted} !important;
          }

          /* Home Hub Complete Light Coverage */
          #home-hub-view, .hub-topbar, .hub-main-container {
            background: ${spec.bg900} !important;
            background-color: ${spec.bg900} !important;
            color: ${spec.textPrimary} !important;
          }
          .hub-topbar *, .hub-brand-text, .hub-brand-title {
            color: ${spec.textPrimary} !important;
          }
          .hub-action-card, .hub-section-block, .hub-hero-banner, .hub-project-item,
          #home-hub-view .hub-hero-banner,
          #home-hub-view .hub-action-card,
          #home-hub-view [style*="background:#1"],
          #home-hub-view [style*="background:#0"],
          #home-hub-view [style*="background: #1"],
          #home-hub-view [style*="background: #0"],
          #home-hub-view [style*="linear-gradient"] {
            background: ${spec.bg800} !important;
            background-color: ${spec.bg800} !important;
            border: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          #home-hub-view .hub-section-header {
            border-bottom: 1px solid ${spec.borderDark} !important;
            border-top: none !important;
            border-left: none !important;
            border-right: none !important;
            background: transparent !important;
          }
          #home-hub-view .hub-hero-banner *,
          #home-hub-view .hub-action-card *,
          #home-hub-view .hub-action-card h4,
          #home-hub-view .hub-card-title,
          #home-hub-view .hub-card-desc,
          #home-hub-view .hub-section-block * {
            color: ${spec.textPrimary} !important;
          }
          #home-hub-view .hub-btn-open-proj,
          #home-hub-view #hub-btn-goto-canvas,
          #home-hub-view button[style*="background:#2563eb"],
          #home-hub-view .btn-go-canvas {
            background: ${spec.accent} !important;
            background-color: ${spec.accent} !important;
            background-image: none !important;
            border-color: ${spec.accent} !important;
            color: #ffffff !important;
          }
          #home-hub-view .hub-btn-open-proj:hover,
          #home-hub-view #hub-btn-goto-canvas:hover {
            filter: brightness(0.92);
            background: ${spec.accent} !important;
            color: #ffffff !important;
          }
          #home-hub-view .hub-section-action-btn,
          #home-hub-view #hub-btn-tutorial {
            background: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          #home-hub-view .hub-section-action-btn:hover,
          #home-hub-view #hub-btn-tutorial:hover {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.accent} !important;
          }
          #home-hub-view #hub-btn-logout-alt {
            border-color: #ef4444 !important;
            color: #dc2626 !important;
          }
          #home-hub-view #hub-btn-logout-alt:hover {
            background: rgba(239, 68, 68, 0.12) !important;
            color: #b91c1c !important;
            border-color: #dc2626 !important;
          }
          #home-hub-view .hub-btn-del-proj {
            color: #dc2626 !important;
            border-color: rgba(220, 38, 38, 0.35) !important;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }
          #home-hub-view .hub-btn-del-proj:hover {
            background: rgba(239, 68, 68, 0.14) !important;
            color: #b91c1c !important;
            border-color: #dc2626 !important;
          }

          /* Explicit Zero-Dark-Strip Overrides for CAD Header, MCP Tabs/Banner & Labs Scrollbar */
          body.theme-light-mode .cad-dialog-header,
          body.theme-light-mode #cad-main-window-box .cad-dialog-header,
          body.theme-light-mode #budget-main-window-box .cad-dialog-header {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            background-image: none !important;
            border-bottom: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .cad-dialog-header h3,
          body.theme-light-mode .cad-dialog-header span {
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .mcp-tabs-nav,
          body.theme-light-mode #modal-mcp-console .mcp-tabs-nav,
          body.theme-light-mode .mcp-guide-banner,
          body.theme-light-mode #modal-mcp-console .mcp-guide-banner {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            background-image: none !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .mcp-guide-banner strong {
            color: ${spec.accent} !important;
          }
          body.theme-light-mode #labs-list-sidebar,
          body.theme-light-mode #lab-active-content {
            scrollbar-color: ${spec.borderLight} ${spec.bg900} !important;
          }
          body.theme-light-mode #labs-list-sidebar::-webkit-scrollbar-track,
          body.theme-light-mode #lab-active-content::-webkit-scrollbar-track {
            background: ${spec.bg900} !important;
          }
          body.theme-light-mode #labs-list-sidebar::-webkit-scrollbar-thumb,
          body.theme-light-mode #lab-active-content::-webkit-scrollbar-thumb {
            background: ${spec.borderLight} !important;
          }

          /* High-Contrast Force for Dark Hardware 2D Rack & Office Floorplan in ALL Light Themes */
          body.theme-light-mode .rack-cabinet-frame,
          body.theme-light-mode .rack-cabinet-frame h3,
          body.theme-light-mode .rack-cabinet-frame h4,
          body.theme-light-mode .rack-cabinet-frame p,
          body.theme-light-mode .rack-cabinet-frame span,
          body.theme-light-mode .rack-cabinet-frame strong,
          body.theme-light-mode .rack-cabinet-frame div:not(.rack-u-badge):not(.rack-power-btn) {
          /* High-Contrast Force for Dark Hardware 2D Rack & Office Floorplan in ALL Light Themes
             ID selector #physical-view guarantees specificity (1,2,2) > both #physical-view h3 (1,0,1)
             and global inline-color remapper (0,9,1). */
          body.theme-light-mode #physical-view .rack-cabinet-frame,
          body.theme-light-mode #physical-view .rack-cabinet-frame h1,
          body.theme-light-mode #physical-view .rack-cabinet-frame h2,
          body.theme-light-mode #physical-view .rack-cabinet-frame h3,
          body.theme-light-mode #physical-view .rack-cabinet-frame h4,
          body.theme-light-mode #physical-view .rack-cabinet-frame p,
          body.theme-light-mode #physical-view .rack-cabinet-frame span,
          body.theme-light-mode #physical-view .rack-cabinet-frame label,
          body.theme-light-mode #physical-view .rack-cabinet-frame strong,
          body.theme-light-mode #physical-view .rack-cabinet-frame small,
          body.theme-light-mode #physical-view .rack-cabinet-frame div:not(.rack-u-badge):not(.rack-power-btn) {
            color: #f8fafc !important;
          }
          body.theme-light-mode .rack-cabinet-frame .rack-badge-specs {
          body.theme-light-mode #physical-view .rack-cabinet-frame .rack-badge-specs {
            color: #fdba74 !important;
          }
          body.theme-light-mode .rack-cabinet-frame .rack-u-label {
          body.theme-light-mode #physical-view .rack-cabinet-frame .rack-u-label,
          body.theme-light-mode #physical-view .rack-cabinet-frame .rack-dev-sub {
            color: #cbd5e1 !important;
          }
          body.theme-light-mode .office-floorplan-container,
          body.theme-light-mode .office-floorplan-container h3,
          body.theme-light-mode .office-floorplan-container h4,
          body.theme-light-mode .office-floorplan-container p,
          body.theme-light-mode .office-floorplan-container span,
          body.theme-light-mode .office-floorplan-container strong {
          body.theme-light-mode #physical-view .rack-cabinet-frame .rack-port-chip {
            color: #e2e8f0 !important;
            border-color: #475569 !important;
          }
          body.theme-light-mode #physical-view .office-floorplan-container,
          body.theme-light-mode #physical-view .office-floorplan-container h1,
          body.theme-light-mode #physical-view .office-floorplan-container h2,
          body.theme-light-mode #physical-view .office-floorplan-container h3,
          body.theme-light-mode #physical-view .office-floorplan-container h4,
          body.theme-light-mode #physical-view .office-floorplan-container p,
          body.theme-light-mode #physical-view .office-floorplan-container span,
          body.theme-light-mode #physical-view .office-floorplan-container label,
          body.theme-light-mode #physical-view .office-floorplan-container strong,
          body.theme-light-mode #physical-view .office-floorplan-container div {
            color: #f8fafc !important;
          }
          body.theme-light-mode .office-floorplan-container button {
          body.theme-light-mode #physical-view .office-floorplan-container button {
            background: #1e293b !important;
            color: #f8fafc !important;
            border-color: #475569 !important;
          }
          body.theme-light-mode .office-floorplan-container #btn-floor-open-rack {
          body.theme-light-mode #physical-view .office-floorplan-container #btn-floor-open-rack {
            background: #ea7600 !important;
            color: #ffffff !important;
          }

          /* 1. CAD Zones & Budget BOM (100% Light surface, zero dark strips or boxes) */
          body.theme-light-mode .cad-dialog-box,
          body.theme-light-mode .budget-dialog-box,
          body.theme-light-mode #cad-main-window-box,
          body.theme-light-mode #budget-main-window-box,
          body.theme-light-mode #budget-main-window-box > div,
          body.theme-light-mode #budget-main-window-box div:not(.win-btn):not(.window-controls):not(#budget-sync-badge):not([style*="border-radius:50%"]),
          body.theme-light-mode #budget-main-window-box table,
          body.theme-light-mode #budget-main-window-box thead,
          body.theme-light-mode #budget-main-window-box tbody,
          body.theme-light-mode #budget-main-window-box tr,
          body.theme-light-mode #budget-main-window-box td,
          body.theme-light-mode #budget-main-window-box th {
            background: ${spec.bg800} !important;
            background-color: ${spec.bg800} !important;
            background-image: none !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }
          body.theme-light-mode #budget-main-window-box th,
          body.theme-light-mode #budget-main-window-box .cad-dialog-header {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
          }

          /* 2. AI Assistant (#modal-asistente-ia — full Light surface) */
          body.theme-light-mode #modal-asistente-ia .modal-box,
          body.theme-light-mode #modal-asistente-ia .ai-gemini-box,
          body.theme-light-mode #modal-asistente-ia .ai-chat-body,
          body.theme-light-mode #modal-asistente-ia .ai-chat-thread,
          body.theme-light-mode #modal-asistente-ia .ai-chat-input-bar {
            background: ${spec.bg800} !important;
            background-color: ${spec.bg800} !important;
            background-image: none !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }
          body.theme-light-mode #modal-asistente-ia .ai-chat-header,
          body.theme-light-mode #modal-asistente-ia .ai-suggestions-bar,
          body.theme-light-mode #modal-asistente-ia .ai-msg-bubble,
          body.theme-light-mode #modal-asistente-ia .ai-chip-pill,
          body.theme-light-mode #modal-asistente-ia .ai-input-wrapper {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            background-image: none !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
          }
          body.theme-light-mode #modal-asistente-ia .ai-title,
          body.theme-light-mode #modal-asistente-ia .ai-status-row,
          body.theme-light-mode #modal-asistente-ia .ai-msg-text,
          body.theme-light-mode #modal-asistente-ia .ai-msg-name {
            color: ${spec.textPrimary} !important;
          }

          /* 3. Device Config Sidebar (.cfg-nav-item), Physical/Modules, Attributes, IoT, Services, GUI & Desktop OS (PC/Laptop/Phone/TV) */
          body.theme-light-mode #devpane-config,
          body.theme-light-mode #devpane-config > div,
          body.theme-light-mode #devpane-physical,
          body.theme-light-mode #devpane-physical .hardware-view-container,
          body.theme-light-mode #devpane-physical .hardware-topbar,
          body.theme-light-mode .modules-catalog-header,
          body.theme-light-mode .module-spec-card,
          body.theme-light-mode #devpane-attributes,
          body.theme-light-mode .attributes-card-wrapper,
          body.theme-light-mode #devpane-iot,
          body.theme-light-mode #devpane-iot > div,
          body.theme-light-mode #iot-actuator-section,
          body.theme-light-mode #iot-sensor-section,
          body.theme-light-mode #devpane-services,
          body.theme-light-mode #devpane-services > div,
          body.theme-light-mode #devpane-gui,
          body.theme-light-mode #devpane-gui > div,
          body.theme-light-mode #devpane-desktop,
          body.theme-light-mode #devpane-desktop > div,
          body.theme-light-mode .desktop-app-icons,
          body.theme-light-mode .app-icon-item {
            background: ${spec.bg800} !important;
            background-color: ${spec.bg800} !important;
            background-image: none !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }
          body.theme-light-mode .modules-catalog-header,
          body.theme-light-mode .module-spec-card,
          body.theme-light-mode .app-icon-item {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
          }
          body.theme-light-mode .cfg-nav-item,
          body.theme-light-mode .cfg-nav-item.active,
          body.theme-light-mode #devpane-attributes label,
          body.theme-light-mode #devpane-attributes span,
          body.theme-light-mode #devpane-attributes h4,
          body.theme-light-mode .modules-catalog-header h4,
          body.theme-light-mode .modules-catalog-header span,
          body.theme-light-mode .module-spec-card h4,
          body.theme-light-mode .module-spec-card p,
          body.theme-light-mode .module-spec-card span,
          body.theme-light-mode .app-icon-item span,
          body.theme-light-mode .app-icon-item strong {
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .cfg-nav-item.active {
            background: ${spec.bg700} !important;
            border-left-color: ${spec.accent} !important;
            font-weight: 700 !important;
          }

          /* 4. Used Devices Panel Header & Acciones Rápidas (High Contrast) */
          body.theme-light-mode #side-panel .blender-prop-nav-header,
          body.theme-light-mode #side-panel .blender-prop-nav-header span {
            background: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }
          body.theme-light-mode #side-panel .btn-blender-action {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border: 1px solid ${spec.borderLight} !important;
            font-weight: 700 !important;
          }
          body.theme-light-mode #side-panel .btn-blender-action:hover {
            background: ${spec.bg700} !important;
            border-color: ${spec.accent} !important;
          }
          body.theme-light-mode #side-panel .btn-blender-action span {
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode #side-panel #prop-btn-delete,
          body.theme-light-mode #side-panel #prop-btn-delete span {
            color: #b91c1c !important;
            border-color: rgba(185, 28, 28, 0.45) !important;
          }

          /* Complete Light Coverage for ALL App Windows & Dynamic Panels:
             Budget, CAD Zones, History, Nmap, Wireshark, Flow Graph, Guided Labs, Subnets,
             AI Assistant, MCP Server, PC Virtual OS, Device Config, Modules, Attributes,
             Program Settings & Edit User Profile */
          body.theme-light-mode [id*="modal"] .modal-box,
          body.theme-light-mode [id*="modal"] .modal-body,
          body.theme-light-mode [id*="modal"] .modal-content,
          body.theme-light-mode #modal-budget *,
          body.theme-light-mode #modal-cad-zones *,
          body.theme-light-mode #change-history-modal *,
          body.theme-light-mode #modal-flow-graph *,
          body.theme-light-mode #modal-wireshark .ws-detail-pane,
          body.theme-light-mode #modal-wireshark #ws-detail-panel,
          body.theme-light-mode #modal-wireshark #ws-packet-details,
          body.theme-light-mode #modal-guided-labs .lab-desc-box,
          body.theme-light-mode #modal-guided-labs .lab-concept-box,
          body.theme-light-mode #modal-subnet-calc .modal-body,
          body.theme-light-mode #modal-subnet-calc .subnet-card,
          body.theme-light-mode #modal-asistente-ia .modal-box,
          body.theme-light-mode #modal-asistente-ia .ai-chat-area,
          body.theme-light-mode #modal-asistente-ia .ai-message,
          body.theme-light-mode #modal-mcp-console .mcp-tabs,
          body.theme-light-mode #modal-mcp-console .mcp-banner,
          body.theme-light-mode .pc-desktop-screen,
          body.theme-light-mode .pc-desktop-grid,
          body.theme-light-mode .pc-app-card,
          body.theme-light-mode .pc-desktop-header,
          body.theme-light-mode .module-card,
          body.theme-light-mode .modules-banner,
          body.theme-light-mode .device-attributes-panel,
          body.theme-light-mode .device-config-sidebar,
          body.theme-light-mode .auth-profile-card,
          body.theme-light-mode .profile-photo-box {
            border-color: ${spec.borderDark} !important;
          }

          /* Catch ALL remaining dark-background containers inside modals, side-panel & views (except CLI/code terminals) */
          body.theme-light-mode .modal-box div:not(.cli-terminal):not(.ios-terminal):not(#nmap-terminal-output):not(.binary-bit):not([class*="terminal"]):not([id*="terminal"]):not([class*="led"]):not([class*="dot"]),
          body.theme-light-mode .modal-box section,
          body.theme-light-mode .modal-box aside,
          body.theme-light-mode .modal-box header,
          body.theme-light-mode .modal-box footer,
          body.theme-light-mode #change-history-modal > div,
          body.theme-light-mode #change-history-modal div,
          body.theme-light-mode #side-panel div:not([class*="led"]):not([class*="dot"]),
          body.theme-light-mode #subnet-view div:not(.binary-bit) {
            color: ${spec.textPrimary};
          }

          /* Specific dark surfaces converted cleanly to light surfaces */
          body.theme-light-mode #modal-budget .modal-box,
          body.theme-light-mode #modal-budget .modal-body,
          body.theme-light-mode #modal-budget .modal-footer,
          body.theme-light-mode #modal-budget [style*="background:#0"],
          body.theme-light-mode #modal-budget [style*="background:#1"],
          body.theme-light-mode #modal-cad-zones .modal-box,
          body.theme-light-mode #modal-cad-zones [style*="background:#0"],
          body.theme-light-mode #modal-cad-zones [style*="background:#1"],
          body.theme-light-mode #change-history-modal > div,
          body.theme-light-mode #change-history-modal [style*="background:#0"],
          body.theme-light-mode #change-history-modal [style*="background:#1"],
          body.theme-light-mode #modal-flow-graph [style*="background:#0"],
          body.theme-light-mode #modal-flow-graph [style*="background:#1"],
          body.theme-light-mode #modal-wireshark [style*="background:#0"],
          body.theme-light-mode #modal-wireshark [style*="background:#1"],
          body.theme-light-mode #modal-nmap-scanner [style*="background:#0"]:not(#nmap-terminal-output):not(pre),
          body.theme-light-mode #modal-nmap-scanner [style*="background:#1"]:not(#nmap-terminal-output):not(pre),
          body.theme-light-mode #modal-guided-labs [style*="background:#0"]:not(pre):not(code),
          body.theme-light-mode #modal-guided-labs [style*="background:#1"]:not(pre):not(code),
          body.theme-light-mode #modal-subnet-calc [style*="background:#0"],
          body.theme-light-mode #modal-subnet-calc [style*="background:#1"],
          body.theme-light-mode #modal-asistente-ia [style*="background:#0"],
          body.theme-light-mode #modal-asistente-ia [style*="background:#1"],
          body.theme-light-mode #modal-mcp-console [style*="background:#0"]:not(pre):not(code),
          body.theme-light-mode #modal-mcp-console [style*="background:#1"]:not(pre):not(code),
          body.theme-light-mode #modal-cisco-device [style*="background:#0"]:not(.cli-terminal):not(.ios-terminal):not(pre):not(code),
          body.theme-light-mode #modal-cisco-device [style*="background:#1"]:not(.cli-terminal):not(.ios-terminal):not(pre):not(code),
          body.theme-light-mode #side-panel [style*="background:#0"],
          body.theme-light-mode #side-panel [style*="background:#1"],
          body.theme-light-mode .auth-modal-overlay [style*="background:#0"],
          body.theme-light-mode .auth-modal-overlay [style*="background:#1"],
          body.theme-light-mode .suite-modal-overlay [style*="background:#0"],
          body.theme-light-mode .suite-modal-overlay [style*="background:#1"],
          body.theme-light-mode .pc-desktop-screen,
          body.theme-light-mode .pc-app-card,
          body.theme-light-mode .module-card,
          body.theme-light-mode .device-attributes-panel,
          body.theme-light-mode .ai-chat-messages,
          body.theme-light-mode .ai-message-bubble,
          body.theme-light-mode .mcp-tabs-container,
          body.theme-light-mode .ws-detail-panel {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }

          /* Preserve high-contrast bright text inside ALL CLI / Nmap / Code Terminals */
          body.theme-light-mode .cli-output,
          body.theme-light-mode #dialog-cli-screen,
          body.theme-light-mode .cli-terminal,
          body.theme-light-mode .ios-terminal,
          body.theme-light-mode #nmap-terminal-output {
            background: #0d1117 !important;
            background-color: #0d1117 !important;
            color: #e2e8f0 !important;
            border-color: ${spec.borderDark} !important;
          }
          body.theme-light-mode .cli-output .cli-line,
          body.theme-light-mode #dialog-cli-screen .cli-line,
          body.theme-light-mode .cli-output div,
          body.theme-light-mode .cli-output span,
          body.theme-light-mode .cli-terminal *,
          body.theme-light-mode .ios-terminal * {
            color: #e2e8f0 !important;
          }
          body.theme-light-mode .cli-output .cli-line.sys-msg,
          body.theme-light-mode #dialog-cli-screen .cli-line.sys-msg {
            color: #38bdf8 !important;
          }
          body.theme-light-mode .cli-output .cli-line.err-msg,
          body.theme-light-mode #dialog-cli-screen .cli-line.err-msg {
            color: #f87171 !important;
          }
          body.theme-light-mode .cli-output .cli-line.ok-msg,
          body.theme-light-mode #dialog-cli-screen .cli-line.ok-msg {
            color: #4ade80 !important;
          }

          /* MCP Code Header & Step Description (Light Mode) */
          body.theme-light-mode .mcp-code-header {
            background: ${spec.bg850} !important;
            border: 1px solid ${spec.borderDark} !important;
            border-bottom: none !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .mcp-code-header span,
          body.theme-light-mode .mcp-code-header code {
            color: ${spec.textPrimary} !important;
            background: transparent !important;
          }
          body.theme-light-mode .mcp-step-desc {
            background: ${spec.bg850} !important;
            border: 1px solid ${spec.borderDark} !important;
            border-left: 3px solid ${spec.accent} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .mcp-step-desc code {
            background: ${spec.bg900} !important;
            color: ${spec.textPrimary} !important;
            padding: 1px 4px;
            border-radius: 3px;
          }

          /* Subnet Calculator Cards, Inputs & Binary Box (Light Mode) */
          body.theme-light-mode #modal-subnet-calc .modal-body,
          body.theme-light-mode #subnet-content-area {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode #modal-subnet-calc .modal-body > div,
          body.theme-light-mode #modal-subnet-calc .subnet-card,
          body.theme-light-mode #modal-subnet-calc [class*="subnet-"],
          body.theme-light-mode #subnet-content-area [class*="subnet-"],
          body.theme-light-mode #modal-subnet-calc .modal-body div[style*="background:#2"],
          body.theme-light-mode #modal-subnet-calc .modal-body div[style*="background:#1"],
          body.theme-light-mode #modal-subnet-calc .modal-body div[style*="background:#0"],
          body.theme-light-mode #subnet-content-area div[style*="background:#2"],
          body.theme-light-mode #subnet-content-area div[style*="background:#1"],
          body.theme-light-mode #subnet-content-area div[style*="background:#0"] {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            border-color: ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode #modal-subnet-calc .modal-body label,
          body.theme-light-mode #subnet-content-area label {
            color: ${spec.textPrimary} !important;
          }

          /* Device Config Left Sidebar (Settings, Algorithm Settings, Static, RIP, Interfaces) */
          body.theme-light-mode .device-config-nav-item,
          body.theme-light-mode .config-tree-item,
          body.theme-light-mode .cisco-config-nav button,
          body.theme-light-mode .cisco-config-nav li,
          body.theme-light-mode #device-config-sidebar button,
          body.theme-light-mode #device-config-sidebar div,
          body.theme-light-mode #device-config-sidebar span {
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .config-tree-item.active,
          body.theme-light-mode .device-config-nav-item.active {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
            font-weight: 700 !important;
          }

          /* Program Settings (Discord-style Settings Modal) & Edit Profile Complete Light Coverage */
          body.theme-light-mode .discord-settings-modal,
          body.theme-light-mode .discord-settings-content {
            background: ${spec.bg800} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
          }
          body.theme-light-mode .discord-settings-sidebar {
            background: ${spec.bg850} !important;
            border-right: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .discord-sidebar-title {
            color: ${spec.textMuted} !important;
            font-weight: 800 !important;
          }
          body.theme-light-mode .discord-nav-btn {
            color: ${spec.textPrimary} !important;
            background: transparent !important;
          }
          body.theme-light-mode .discord-nav-btn:hover {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .discord-nav-btn.active {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
            font-weight: 700 !important;
            border-left: 3px solid ${spec.accent} !important;
          }
          body.theme-light-mode .discord-close-btn,
          body.theme-light-mode .discord-close-circle,
          body.theme-light-mode .discord-close-label {
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderLight} !important;
          }
          body.theme-light-mode .theme-card {
            background: ${spec.bg850} !important;
            border: 1px solid ${spec.borderDark} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .theme-card.active {
            border-color: ${spec.accent} !important;
            box-shadow: 0 0 0 2px ${spec.accent} !important;
          }
          body.theme-light-mode .theme-card-name {
            color: ${spec.textPrimary} !important;
            font-weight: 700 !important;
          }
          body.theme-light-mode .theme-card-tag {
            color: ${spec.textMuted} !important;
          }
          body.theme-light-mode .shortcut-kbd-pill {
            background: ${spec.bg900} !important;
            border: 1px solid ${spec.borderLight} !important;
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .auth-label,
          body.theme-light-mode .settings-nav-item,
          body.theme-light-mode .settings-nav-item.active,
          body.theme-light-mode #btn-cancel-profile {
            color: ${spec.textPrimary} !important;
          }
          body.theme-light-mode .avatar-preset-btn,
          body.theme-light-mode [data-avatar-id] {
            background: ${spec.bg700} !important;
            color: ${spec.textPrimary} !important;
            border: 2px solid ${spec.borderLight} !important;
          }
          body.theme-light-mode [data-avatar-id] svg {
            stroke: ${spec.textPrimary} !important;
            color: ${spec.textPrimary} !important;
          }

          /* Catch ALL remaining class-based dark panels in CSS (Budget, CAD, Wireshark, Flow, Labs, Subnets, AI, MCP, PC Desktop, Device Config, Modules, Attributes) */
          body.theme-light-mode .budget-modal-box,
          body.theme-light-mode .budget-kpi-card,
          body.theme-light-mode .budget-table-container,
          body.theme-light-mode .budget-summary-bar,
          body.theme-light-mode .cad-zones-modal-box,
          body.theme-light-mode .cad-sidebar,
          body.theme-light-mode .cad-preview-panel,
          body.theme-light-mode .cad-export-panel,
          body.theme-light-mode .cad-card,
          body.theme-light-mode .ws-detail-panel,
          body.theme-light-mode .ws-packet-details,
          body.theme-light-mode .flow-graph-viewport,
          body.theme-light-mode .ai-chat-container,
          body.theme-light-mode .ai-chat-messages,
          body.theme-light-mode .ai-msg-bubble,
          body.theme-light-mode .ai-input-wrapper,
          body.theme-light-mode .mcp-tabs-bar,
          body.theme-light-mode .mcp-info-banner,
          body.theme-light-mode .subnet-calc-body,
          body.theme-light-mode .subnet-kpi-card,
          body.theme-light-mode .subnet-binary-box,
          body.theme-light-mode .pc-desktop-container,
          body.theme-light-mode .pc-desktop-topbar,
          body.theme-light-mode .pc-app-tile,
          body.theme-light-mode .device-modules-banner,
          body.theme-light-mode .device-module-card,
          body.theme-light-mode .device-attr-container,
          body.theme-light-mode .side-panel-back-header,
          body.theme-light-mode .lab-levels-bar,
          body.theme-light-mode .lab-desc-card,
          body.theme-light-mode .lab-concept-card,
          body.theme-light-mode .lab-cli-card {
            background: ${spec.bg850} !important;
            background-color: ${spec.bg850} !important;
            color: ${spec.textPrimary} !important;
            border-color: ${spec.borderDark} !important;
          }

          /* Preserve dark terminal readability ONLY inside actual CLI/Nmap/Code outputs */
          body.theme-light-mode pre,
          body.theme-light-mode #nmap-terminal-output,
          body.theme-light-mode .cli-terminal,
          body.theme-light-mode .ios-terminal {
            background: #0d1117 !important;
            color: #e6edf3 !important;
            border: 1px solid ${spec.borderLight} !important;
          }
          body.theme-light-mode pre *,
          body.theme-light-mode .cli-terminal *,
          body.theme-light-mode .ios-terminal * {
            color: inherit;
          }
        ` : ''}
      `;
    }

    populateSelect(selectEl) {
      if (!selectEl) return;
      const darks = THEMES.filter(t => t.mode === 'dark');
      const lights = THEMES.filter(t => t.mode === 'light');
      selectEl.innerHTML = `
        <optgroup label="Temas Oscuros (${darks.length})">
          ${darks.map(t => `<option value="${t.id}">${t.name} — ${t.tag}</option>`).join('')}
        </optgroup>
        <optgroup label="Temas Claros (${lights.length})">
          ${lights.map(t => `<option value="${t.id}">${t.name} — ${t.tag}</option>`).join('')}
        </optgroup>
        <optgroup label="Personalizado">
          <option value="custom">Custom (Editor de Colores)</option>
        </optgroup>
      `;
      selectEl.value = this.currentThemeId;
    }

    openCustomThemeModal() {
      let modal = document.getElementById('modal-custom-theme-editor');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-custom-theme-editor';
        modal.className = 'modal-dialog-backdrop';
        modal.style.zIndex = '200000';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      const c = this.customColors;
      const pickers = [
        { key: 'bg900', label: 'Fondo Principal / Ventanas' },
        { key: 'bg850', label: 'Barras y Paneles Laterales' },
        { key: 'bg800', label: 'Tarjetas y Modales' },
        { key: 'canvasBg', label: 'Fondo del Lienzo de Red' },
        { key: 'accent', label: 'Color de Acento y Botones' },
        { key: 'textPrimary', label: 'Texto Principal' },
        { key: 'textMuted', label: 'Texto Secundario' },
        { key: 'borderLight', label: 'Bordes y Separadores' }
      ];

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:520px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Editor de Tema Personalizado (Custom)</h3>
            <button class="suite-modal-close" id="btn-close-custom-theme">×</button>
          </div>
          <div class="suite-modal-body" style="padding:16px;gap:10px;max-height:70vh;overflow-y:auto">
            <p style="font-size:12px;color:#94a3b8;margin:0 0 6px">Elige los colores para cada parte del simulador (los cambios se previsualizan al instante):</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              ${pickers.map(p => `
                <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--blender-dark-850,#181c24);border:1px solid var(--blender-border-light,#334155);padding:8px 10px;border-radius:6px;font-size:11.5px;cursor:pointer">
                  <span>${p.label}</span>
                  <input type="color" class="custom-theme-picker" data-key="${p.key}" value="${c[p.key] || '#181818'}" style="width:32px;height:24px;border:none;background:transparent;cursor:pointer">
                </label>
              `).join('')}
            </div>
          </div>
          <div class="suite-modal-footer" style="display:flex;justify-content:space-between">
            <button class="hub-section-action-btn" id="btn-reset-custom-theme">Restablecer Valores</button>
            <div style="display:flex;gap:8px">
              <button class="hub-section-action-btn" id="btn-cancel-custom-theme">Cerrar</button>
              <button class="hub-btn-open-proj" id="btn-save-custom-theme">Guardar y Aplicar Custom</button>
            </div>
          </div>
        </div>
      `;

      const draft = Object.assign({}, this.customColors);
      modal.querySelectorAll('.custom-theme-picker').forEach(inp => {
        inp.oninput = () => {
          draft[inp.dataset.key] = inp.value;
          this.saveCustomColors(draft);
          this.applyTheme('custom');
        };
      });

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-custom-theme').onclick = close;
      modal.querySelector('#btn-cancel-custom-theme').onclick = close;
      modal.querySelector('#btn-reset-custom-theme').onclick = () => {
        this.saveCustomColors(DEFAULT_CUSTOM);
        this.applyTheme('custom');
        this.openCustomThemeModal();
      };
      modal.querySelector('#btn-save-custom-theme').onclick = () => {
        this.saveCustomColors(draft);
        this.applyTheme('custom');
        const sel = document.getElementById('pref-theme-select');
        if (sel) sel.value = 'custom';
        close();
        window.app?._showToast?.('Tema personalizado guardado y aplicado.', 'success');
      };
    }
  }

  window.themeManager = new ThemeManager();
})(window);
