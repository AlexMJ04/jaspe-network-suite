/**
 * ============================================================================
 * JASPE NETWORK SUITE — AUTHENTICATION, ROLES & USER PROFILE MANAGER
 * Real Accounts | Official Google OAuth 2.0 | Permanent Atomic LAN Master
 * Guest Isolation | Discord-Style Settings, Editable Shortcuts & Persistent i18n
 * Zero Mock / Zero Invented Users
 * ============================================================================
 */

(function (window) {
  'use strict';

  const STORAGE_KEY = 'jaspe_user_session';
  const USERS_DB_KEY = 'jaspe_registered_users';
  const PREFS_KEY = 'jaspe_program_settings';
  const THEME_KEY = 'jaspe_app_theme';
  const DIAGNOSTIC_KEY = 'jaspe_diagnostic_completed';
  const STATION_ID_KEY = 'jaspe_station_install_id';
  const LAN_MASTER_PERMANENT_KEY = 'jaspe_lan_is_master_station';
  const MOCK_PURGE_FLAG = 'jaspe_clean_real_data_v3';

  const PRESET_AVATARS = [
    { id: 'avatar-1', label: 'Router Cyber', color: '#EA7600', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="8" rx="2"/><circle cx="7" cy="15" r="1" fill="currentColor"/><circle cx="12" cy="15" r="1" fill="currentColor"/><circle cx="17" cy="15" r="1" fill="currentColor"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' },
    { id: 'avatar-2', label: 'Switch Matrix', color: '#265787', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="12" x2="6" y2="12"/><line x1="10" y1="12" x2="10" y2="12"/><line x1="14" y1="12" x2="14" y2="12"/><line x1="18" y1="12" x2="18" y2="12"/></svg>' },
    { id: 'avatar-3', label: 'Terminal Root', color: '#22c55e', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>' },
    { id: 'avatar-4', label: 'Fiber Link', color: '#a855f7', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>' },
    { id: 'avatar-5', label: 'Firewall Shield', color: '#ef4444', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' },
    { id: 'avatar-6', label: 'Cloud Core', color: '#06b6d4', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>' }
  ];

  const DEFAULT_SHORTCUTS = {
    undo: { id: 'undo', label: 'Deshacer acción', combo: 'Ctrl+Z' },
    redo: { id: 'redo', label: 'Rehacer acción', combo: 'Ctrl+Y' },
    save: { id: 'save', label: 'Guardar proyecto', combo: 'Ctrl+S' },
    open: { id: 'open', label: 'Abrir proyecto', combo: 'Ctrl+O' },
    new_proj: { id: 'new_proj', label: 'Nuevo proyecto', combo: 'Ctrl+N' },
    copy: { id: 'copy', label: 'Copiar nodos', combo: 'Ctrl+C' },
    paste: { id: 'paste', label: 'Pegar nodos', combo: 'Ctrl+V' },
    duplicate: { id: 'duplicate', label: 'Duplicar nodos', combo: 'Ctrl+D' },
    select_all: { id: 'select_all', label: 'Seleccionar todo', combo: 'Ctrl+A' },
    delete_node: { id: 'delete_node', label: 'Eliminar seleccionado', combo: 'Delete' },
    pdu_ping: { id: 'pdu_ping', label: 'Herramienta PDU Ping', combo: 'P' },
    note_tool: { id: 'note_tool', label: 'Herramienta Nota', combo: 'N' },
    toggle_view: { id: 'toggle_view', label: 'Alternar Vista 2D / 3D', combo: 'F2' },
    open_wireshark: { id: 'open_wireshark', label: 'Abrir Wireshark', combo: 'Ctrl+W' },
    open_subnet: { id: 'open_subnet', label: 'Calculadora Subredes VLSM', combo: 'Ctrl+U' },
    open_nmap: { id: 'open_nmap', label: 'Escáner Nmap', combo: 'Ctrl+M' },
    open_ai: { id: 'open_ai', label: 'Asistente IA Copiloto', combo: 'Ctrl+I' },
    zoom_fit: { id: 'zoom_fit', label: 'Ajustar Zoom al lienzo', combo: 'Ctrl+0' }
  };

  const LANGUAGES = [
    { code: 'es', name: 'Español (América Latina y España)', flag: '🇪🇸' },
    { code: 'en', name: 'English (United States)', flag: '🇺🇸' },
    { code: 'pt', name: 'Português (Brasil e Portugal)', flag: '🇧🇷' },
    { code: 'fr', name: 'Français (France)', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch (Deutschland)', flag: '🇩🇪' },
    { code: 'it', name: 'Italiano (Italia)', flag: '🇮🇹' },
    { code: 'zh', name: '中文 (简体中文)', flag: '🇨🇳' },
    { code: 'ja', name: '日本語 (日本)', flag: '🇯🇵' }
  ];

  const TRANSLATIONS = {
    es: {
      settingsTitle: 'Ajustes de Usuario', appearance: 'Apariencia y Temas', language: 'Idioma del Programa', shortcuts: 'Atajos de Teclado', simulation: 'Motor de Simulación', account: 'Cuenta y Conexión',
      menuFile: 'Archivo', menuEdit: 'Editar', menuOptions: 'Opciones', menuView: 'Ver', menuTemplates: 'Plantillas', menuHelp: 'Ayuda',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Prácticas', wsSubnet: 'Subredes', wsAi: 'Asistente IA', wsMcp: 'Servidor MCP',
      btnHub: 'Hub Principal', tabLogical: 'Lógica', tabRacks: 'Racks 19"', tabBlueprint: 'Plano', tabWifi: 'Wi-Fi RF', tabBudget: 'Presupuesto', tabCad: 'Zonas CAD', tabFlow: 'Flujo Wireshark', tabNmap: 'Nmap',
      hubGoCanvas: 'Ir al Lienzo de Simulación', hubWelcome: 'Bienvenido', hubNewProj: 'Nuevo Proyecto en Blanco', hubCollab: 'Colaboración y Amigos', hubTemplates: 'Plantillas de Práctica',
      hubClassTeacher: 'Aulas Virtuales y Observador', hubClassLan: 'Mis Aulas y Estaciones LAN', hubGradebook: 'Tablero de Calificaciones',
      hubClassStudent: 'Mis Aulas y Tareas', hubGradesStudent: 'Mis Calificaciones y Feedback',
      hubRecentProjs: 'Mis Proyectos Recientes', hubSaveCurrent: 'Guardar Proyecto Actual', hubSessionStatus: 'Estado de la Sesión', hubLogout: 'Cerrar Sesión', hubGuide: '✦ Guía y Onboarding Interactivo'
    },
    en: {
      settingsTitle: 'User Settings', appearance: 'Appearance & Themes', language: 'Program Language', shortcuts: 'Keyboard Shortcuts', simulation: 'Simulation Engine', account: 'Account & Connection',
      menuFile: 'File', menuEdit: 'Edit', menuOptions: 'Options', menuView: 'View', menuTemplates: 'Templates', menuHelp: 'Help',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Labs', wsSubnet: 'Subnets', wsAi: 'AI Assistant', wsMcp: 'MCP Server',
      btnHub: 'Main Hub', tabLogical: 'Logical', tabRacks: '19" Racks', tabBlueprint: 'Floorplan', tabWifi: 'Wi-Fi RF', tabBudget: 'Budget', tabCad: 'CAD Zones', tabFlow: 'Wireshark Flow', tabNmap: 'Nmap',
      hubGoCanvas: 'Go to Simulation Canvas', hubWelcome: 'Welcome', hubNewProj: 'New Blank Project', hubCollab: 'Collaboration and Friends', hubTemplates: 'Practice Templates',
      hubClassTeacher: 'Virtual Classrooms & Observer', hubClassLan: 'My Classrooms & LAN Stations', hubGradebook: 'Gradebook Dashboard',
      hubClassStudent: 'My Classrooms & Tasks', hubGradesStudent: 'My Grades & Feedback',
      hubRecentProjs: 'My Recent Projects', hubSaveCurrent: 'Save Current Project', hubSessionStatus: 'Session Status', hubLogout: 'Sign Out', hubGuide: '✦ Interactive Guide & Onboarding'
    },
    pt: {
      settingsTitle: 'Configurações de Usuário', appearance: 'Aparência e Temas', language: 'Idioma do Programa', shortcuts: 'Atalhos de Teclado', simulation: 'Motor de Simulação', account: 'Conta e Conexão',
      menuFile: 'Arquivo', menuEdit: 'Editar', menuOptions: 'Opções', menuView: 'Exibir', menuTemplates: 'Modelos', menuHelp: 'Ajuda',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Práticas', wsSubnet: 'Sub-redes', wsAi: 'Assistente IA', wsMcp: 'Servidor MCP',
      btnHub: 'Hub Principal', tabLogical: 'Lógica', tabRacks: 'Racks 19"', tabBlueprint: 'Planta Baixa', tabWifi: 'Wi-Fi RF', tabBudget: 'Orçamento', tabCad: 'Zonas CAD', tabFlow: 'Fluxo Wireshark', tabNmap: 'Nmap',
      hubGoCanvas: 'Ir para Área de Simulação', hubWelcome: 'Bem-vindo', hubNewProj: 'Novo Projeto em Branco', hubCollab: 'Colaboração e Amigos', hubTemplates: 'Modelos de Prática',
      hubClassTeacher: 'Salas Virtuais e Observador', hubClassLan: 'Minhas Salas e Estações LAN', hubGradebook: 'Painel de Notas',
      hubClassStudent: 'Minhas Salas e Tarefas', hubGradesStudent: 'Minhas Notas e Feedback',
      hubRecentProjs: 'Meus Projetos Recentes', hubSaveCurrent: 'Salvar Projeto Atual', hubSessionStatus: 'Status da Sessão', hubLogout: 'Encerrar Sessão', hubGuide: '✦ Guia e Onboarding Interativo'
    },
    fr: {
      settingsTitle: 'Paramètres Utilisateur', appearance: 'Apparence et Thèmes', language: 'Langue du Programme', shortcuts: 'Raccourcis Clavier', simulation: 'Moteur de Simulation', account: 'Compte et Connexion',
      menuFile: 'Fichier', menuEdit: 'Édition', menuOptions: 'Options', menuView: 'Affichage', menuTemplates: 'Modèles', menuHelp: 'Aide',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Travaux Pratiques', wsSubnet: 'Sous-réseaux', wsAi: 'Assistant IA', wsMcp: 'Serveur MCP',
      btnHub: 'Hub Principal', tabLogical: 'Logique', tabRacks: 'Baies 19"', tabBlueprint: 'Plan CAD', tabWifi: 'Wi-Fi RF', tabBudget: 'Budget', tabCad: 'Zones CAD', tabFlow: 'Flux Wireshark', tabNmap: 'Nmap',
      hubGoCanvas: 'Aller au Canevas de Simulation', hubWelcome: 'Bienvenue', hubNewProj: 'Nouveau Projet Vierge', hubCollab: 'Collaboration et Amis', hubTemplates: 'Modèles de Pratique',
      hubClassTeacher: 'Classes Virtuelles et Observateur', hubClassLan: 'Mes Classes et Postes LAN', hubGradebook: 'Tableau des Notes',
      hubClassStudent: 'Mes Classes et Devoirs', hubGradesStudent: 'Mes Notes et Commentaires',
      hubRecentProjs: 'Mes Projets Récents', hubSaveCurrent: 'Enregistrer le Projet', hubSessionStatus: 'État de la Session', hubLogout: 'Déconnexion', hubGuide: '✦ Guide Interactif'
    },
    de: {
      settingsTitle: 'Benutzereinstellungen', appearance: 'Erscheinungsbild & Themes', language: 'Programmsprache', shortcuts: 'Tastaturkürzel', simulation: 'Simulations-Engine', account: 'Konto & Verbindung',
      menuFile: 'Datei', menuEdit: 'Bearbeiten', menuOptions: 'Optionen', menuView: 'Ansicht', menuTemplates: 'Vorlagen', menuHelp: 'Hilfe',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Übungen', wsSubnet: 'Subnetze', wsAi: 'KI-Assistent', wsMcp: 'MCP-Server',
      btnHub: 'Haupt-Hub', tabLogical: 'Logik', tabRacks: '19"-Racks', tabBlueprint: 'Grundriss', tabWifi: 'WLAN-HF', tabBudget: 'Kostenvoranschlag', tabCad: 'CAD-Zonen', tabFlow: 'Wireshark-Fluss', tabNmap: 'Nmap',
      hubGoCanvas: 'Zur Simulationsfläche', hubWelcome: 'Willkommen', hubNewProj: 'Neues leeres Projekt', hubCollab: 'Zusammenarbeit und Freunde', hubTemplates: 'Übungsvorlagen',
      hubClassTeacher: 'Virtuelle Klassen & Beobachter', hubClassLan: 'Meine Klassen & LAN-Stationen', hubGradebook: 'Notenübersicht',
      hubClassStudent: 'Meine Klassen & Aufgaben', hubGradesStudent: 'Meine Noten & Feedback',
      hubRecentProjs: 'Letzte Projekte', hubSaveCurrent: 'Aktuelles Projekt speichern', hubSessionStatus: 'Sitzungsstatus', hubLogout: 'Abmelden', hubGuide: '✦ Interaktive Einführung'
    },
    it: {
      settingsTitle: 'Impostazioni Utente', appearance: 'Aspetto e Temi', language: 'Lingua del Programma', shortcuts: 'Scorciatoie da Tastiera', simulation: 'Motore di Simulazione', account: 'Account e Connessione',
      menuFile: 'File', menuEdit: 'Modifica', menuOptions: 'Opzioni', menuView: 'Visualizza', menuTemplates: 'Modelli', menuHelp: 'Aiuto',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 Laboratori', wsSubnet: 'Sottoreti', wsAi: 'Assistente IA', wsMcp: 'Server MCP',
      btnHub: 'Hub Principale', tabLogical: 'Logica', tabRacks: 'Rack 19"', tabBlueprint: 'Planimetria', tabWifi: 'Wi-Fi RF', tabBudget: 'Preventivo', tabCad: 'Zone CAD', tabFlow: 'Flusso Wireshark', tabNmap: 'Nmap',
      hubGoCanvas: 'Vai alla Tela di Simulazione', hubWelcome: 'Benvenuto', hubNewProj: 'Nuovo Progetto Vuoto', hubCollab: 'Collaborazione e Amici', hubTemplates: 'Modelli di Pratica',
      hubClassTeacher: 'Aule Virtuali e Osservatore', hubClassLan: 'Le Mie Aule e Postazioni LAN', hubGradebook: 'Registro Valutazioni',
      hubClassStudent: 'Le Mie Aule e Compiti', hubGradesStudent: 'I Miei Voti e Feedback',
      hubRecentProjs: 'Progetti Recenti', hubSaveCurrent: 'Salva Progetto Attuale', hubSessionStatus: 'Stato della Sessione', hubLogout: 'Disconnetti', hubGuide: '✦ Guida Interattiva'
    },
    zh: {
      settingsTitle: '用户设置', appearance: '外观与主题', language: '程序语言', shortcuts: '键盘快捷键', simulation: '仿真引擎', account: '账户与连接',
      menuFile: '文件', menuEdit: '编辑', menuOptions: '选项', menuView: '视图', menuTemplates: '模板', menuHelp: '帮助',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 实验练习', wsSubnet: '子网划分', wsAi: 'AI 助手', wsMcp: 'MCP 服务器',
      btnHub: '主控制中心', tabLogical: '逻辑拓扑', tabRacks: '19寸机架', tabBlueprint: '平面布局', tabWifi: '无线射频', tabBudget: '成本预算', tabCad: 'CAD分区', tabFlow: '时序流', tabNmap: 'Nmap扫描',
      hubGoCanvas: '进入仿真主画布', hubWelcome: '欢迎', hubNewProj: '新建空白项目', hubCollab: '实时协作与好友', hubTemplates: '实践练习模板',
      hubClassTeacher: '虚拟教室与实时监督', hubClassLan: '教室与局域网工作站', hubGradebook: '成绩评定面板',
      hubClassStudent: '我的课堂与任务', hubGradesStudent: '我的成绩与评语',
      hubRecentProjs: '最近保存的项目', hubSaveCurrent: '保存当前项目', hubSessionStatus: '会话状态', hubLogout: '退出登录', hubGuide: '✦ 交互式向导教程'
    },
    ja: {
      settingsTitle: 'ユーザー設定', appearance: '外観とテーマ', language: 'プログラム言語', shortcuts: 'キーボードショートカット', simulation: 'シミュレーションエンジン', account: 'アカウントと接続',
      menuFile: 'ファイル', menuEdit: '編集', menuOptions: 'オプション', menuView: '表示', menuTemplates: 'テンプレート', menuHelp: 'ヘルプ',
      wsWireshark: '🦈 Wireshark', wsLabs: '🎒 演習ラボ', wsSubnet: 'サブネット', wsAi: 'AI アシスタント', wsMcp: 'MCP サーバー',
      btnHub: 'メインハブ', tabLogical: '論理構成', tabRacks: '19インチラック', tabBlueprint: 'フロアプラン', tabWifi: 'Wi-Fi解析', tabBudget: '予算見積', tabCad: 'CADゾーン', tabFlow: 'Wiresharkフロー', tabNmap: 'Nmapスキャン',
      hubGoCanvas: 'シミュレーション画面へ', hubWelcome: 'ようこそ', hubNewProj: '新規空白プロジェクト', hubCollab: 'コラボレーションと友達', hubTemplates: '演習テンプレート',
      hubClassTeacher: '仮想クラスルームと監視', hubClassLan: 'クラスとLANステーション', hubGradebook: '成績管理ボード',
      hubClassStudent: 'マイクラスと課題', hubGradesStudent: '成績とフィードバック',
      hubRecentProjs: '最近のプロジェクト', hubSaveCurrent: '現在のプロジェクトを保存', hubSessionStatus: 'セッション状態', hubLogout: 'ログアウト', hubGuide: '✦ インタラクティブガイド'
    }
  };

  const getThemesCatalog = () => {
    if (window.themeManager && typeof window.themeManager.getCatalogForCards === 'function') {
      return window.themeManager.getCatalogForCards();
    }
    return [
      { id: 'latia-dark', mode: 'dark', name: 'Latia Dark (Original)', tag: 'Oscuro', colors: ['#181818', '#242424', '#ea7600', '#38bdf8'] },
      { id: 'latia-light', mode: 'light', name: 'Latia Light (Oficial)', tag: 'Claro', colors: ['#e2e8f0', '#ffffff', '#d97706', '#0284c7'] }
    ];
  };

  class AuthManager {
    constructor() {
      this.currentUser = null;
      this.listeners = {
        login: [],
        logout: [],
        profileUpdate: []
      };
      this._purgeLegacyMockArtifacts();
      this.usersDb = this.loadUsersDb();
      this.init();
    }

    init() {
      this.loadTheme();
      this.loadSession();
      this.bindWindowMessages();
      this.bindGlobalEvents();
      this.initGoogleIdentityServices();
      this._syncLocalUsersWithServer();

      const applyInitialState = () => {
        this.applyLanguageToUI(this.getLanguage());
        this.syncRoleMenuVisibility();
        this.renderHeaderWidget();
      };

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyInitialState);
      } else {
        setTimeout(applyInitialState, 0);
      }
    }

    getApiBase(forceLan = null) {
      if (window.JASPE_NET_CONFIG) {
        return window.JASPE_NET_CONFIG.getApiBase(forceLan);
      }
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        return window.location.origin;
      }
      return 'http://localhost:8080';
    }

    getStationId() {
      let sid = localStorage.getItem(STATION_ID_KEY);
      if (!sid) {
        sid = 'ST-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString(36).slice(-4).toUpperCase();
        try { localStorage.setItem(STATION_ID_KEY, sid); } catch (e) { }
      }
      return sid;
    }

    isThisStationPermanentMaster() {
      return localStorage.getItem(LAN_MASTER_PERMANENT_KEY) === 'true';
    }

    /* ------------------------------------------------------------------------
       SANITIZE LEGACY HARDCODED DEMO / INVENTED ARTIFACTS (PRESERVES REAL USERS)
       ------------------------------------------------------------------------ */
    _purgeLegacyMockArtifacts() {
      try {
        if (localStorage.getItem(MOCK_PURGE_FLAG) === 'true') return;

        // 1. Remove hardcoded demo accounts (profesor, estudiante, admin) while keeping real user accounts
        const rawUsers = localStorage.getItem(USERS_DB_KEY);
        if (rawUsers) {
          const parsed = JSON.parse(rawUsers);
          if (parsed && typeof parsed === 'object') {
            if (parsed.profesor && parsed.profesor.fullName === 'Prof. Carlos Mendoza') delete parsed.profesor;
            if (parsed.estudiante && parsed.estudiante.fullName === 'Juan Pérez') delete parsed.estudiante;
            if (parsed.admin && parsed.admin.fullName === 'Ingeniero de Redes') delete parsed.admin;
            localStorage.setItem(USERS_DB_KEY, JSON.stringify(parsed));
          }
        }

        // 2. Remove legacy global sample projects (proj-sample-1, proj-sample-2)
        const rawProjs = localStorage.getItem('jaspe_saved_projects');
        if (rawProjs) {
          localStorage.removeItem('jaspe_saved_projects');
        }

        // 3. Remove legacy hardcoded CISCO-101 mock classroom owned by profesor_cisco
        const rawCls = localStorage.getItem('jaspe_classrooms_data');
        if (rawCls) {
          const clsArr = JSON.parse(rawCls);
          if (Array.isArray(clsArr)) {
            const realCls = clsArr.filter(c => c && c.teacher !== 'profesor_cisco');
            localStorage.setItem('jaspe_classrooms_data', JSON.stringify(realCls));
          }
        }

        localStorage.setItem(MOCK_PURGE_FLAG, 'true');
      } catch (e) { }
    }

    async _syncLocalUsersWithServer() {
      try {
        const db = this.loadUsersDb();
        if (Object.keys(db).length === 0) return;
        await fetch(this.getApiBase() + '/api/auth/sync-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: db })
        });
      } catch (e) { }
    }

    /* ------------------------------------------------------------------------
       SHORTCUTS & PERSISTENT MULTI-LANGUAGE i18n
       ------------------------------------------------------------------------ */
    getCustomShortcuts() {
      try {
        const raw = localStorage.getItem('jaspe_custom_shortcuts');
        if (raw) {
          const parsed = JSON.parse(raw);
          return { ...DEFAULT_SHORTCUTS, ...parsed };
        }
      } catch (e) { }
      return JSON.parse(JSON.stringify(DEFAULT_SHORTCUTS));
    }

    setCustomShortcut(actionId, newComboStr) {
      const shortcuts = this.getCustomShortcuts();
      if (!shortcuts[actionId]) return { success: false, error: 'Acción no encontrada' };

      const cleanNew = newComboStr.trim().toUpperCase();
      for (const id in shortcuts) {
        if (id !== actionId) {
          const existingCombo = (shortcuts[id].combo || '').trim().toUpperCase();
          if (existingCombo === cleanNew) {
            return {
              success: false,
              conflict: true,
              conflictWith: shortcuts[id].label,
              oldCombo: shortcuts[actionId].combo
            };
          }
        }
      }

      shortcuts[actionId].combo = newComboStr.trim();
      try {
        localStorage.setItem('jaspe_custom_shortcuts', JSON.stringify(shortcuts));
      } catch (e) { }
      return { success: true, combo: shortcuts[actionId].combo };
    }

    resetDefaultShortcuts() {
      try {
        localStorage.setItem('jaspe_custom_shortcuts', JSON.stringify(DEFAULT_SHORTCUTS));
      } catch (e) { }
      return JSON.parse(JSON.stringify(DEFAULT_SHORTCUTS));
    }

    getLanguage() {
      return localStorage.getItem('jaspe_app_language') || 'es';
    }

    getTranslations(langCode = null) {
      const code = langCode || this.getLanguage();
      return TRANSLATIONS[code] || TRANSLATIONS.es;
    }

    setLanguage(langCode) {
      if (!TRANSLATIONS[langCode]) langCode = 'es';
      try {
        localStorage.setItem('jaspe_app_language', langCode);
        document.documentElement.setAttribute('lang', langCode);
      } catch (e) { }
      this.applyLanguageToUI(langCode);
      if (window.homeHub && document.body.classList.contains('in-hub')) {
        window.homeHub.render();
      }
    }

    applyLanguageToUI(langCode) {
      const t = this.getTranslations(langCode);

      document.querySelectorAll('[data-i18n-key]').forEach(el => {
        const k = el.dataset.i18nKey;
        if (t[k]) el.innerText = t[k];
      });

      const menuDropdownSpans = document.querySelectorAll('.menu-items > .menu-item-dropdown > span');
      if (menuDropdownSpans.length >= 6) {
        if (t.menuFile) menuDropdownSpans[0].textContent = t.menuFile;
        if (t.menuEdit) menuDropdownSpans[1].textContent = t.menuEdit;
        if (t.menuOptions) menuDropdownSpans[2].textContent = t.menuOptions;
        if (t.menuView) menuDropdownSpans[3].textContent = t.menuView;
        if (t.menuTemplates) menuDropdownSpans[4].textContent = t.menuTemplates;
        if (t.menuHelp) menuDropdownSpans[5].textContent = t.menuHelp;
      }

      const wsMap = {
        'ws-tab-wireshark': t.wsWireshark,
        'ws-tab-labs': t.wsLabs,
        'ws-tab-subnet': t.wsSubnet,
        'ws-tab-ai': t.wsAi,
        'ws-tab-mcp': t.wsMcp
      };
      for (const [id, label] of Object.entries(wsMap)) {
        const el = document.getElementById(id);
        if (el && label) el.textContent = label;
      }

      const btnHub = document.getElementById('btn-nav-home-hub');
      if (btnHub && t.btnHub) {
        const textNode = Array.from(btnHub.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0);
        if (textNode) textNode.textContent = ' ' + t.btnHub;
      }

      const setLastSpan = (sel, val) => {
        const el = document.querySelector(sel);
        if (el && val) el.textContent = val;
      };
      setLastSpan('#btn-view-logical span:last-child', t.tabLogical);
      setLastSpan('#btn-view-physical span:last-child', t.tabRacks);
      setLastSpan('#tb-blueprint span', t.tabBlueprint);
      setLastSpan('#tb-wifi-coverage span', t.tabWifi);
      setLastSpan('#tb-budget span', t.tabBudget);
      setLastSpan('#tb-zone-export span', t.tabCad);
      setLastSpan('#tb-flow-graph span', t.tabFlow);
      setLastSpan('#tb-nmap-scanner span', t.tabNmap);

      // Home Hub translations when rendered
      const hubGo = document.getElementById('hub-btn-goto-canvas');
      if (hubGo && t.hubGoCanvas) {
        const tn = Array.from(hubGo.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0);
        if (tn) tn.textContent = ' ' + t.hubGoCanvas;
      }
      setLastSpan('#hub-card-new-project .hub-card-title', t.hubNewProj);
      setLastSpan('#hub-card-collab .hub-card-title', t.hubCollab);
      setLastSpan('#hub-card-templates .hub-card-title', t.hubTemplates);
      setLastSpan('#hub-card-gradebook .hub-card-title', t.hubGradebook);
      setLastSpan('#hub-card-classroom-student .hub-card-title', t.hubClassStudent);
      setLastSpan('#hub-card-student-grades .hub-card-title', t.hubGradesStudent);
      setLastSpan('#hub-btn-save-current', t.hubSaveCurrent);
      setLastSpan('#hub-btn-logout-alt', t.hubLogout);
      setLastSpan('#hub-btn-tutorial', t.hubGuide);
    }

    /* ------------------------------------------------------------------------
       ROLE-BASED APP MENU & TOOLBAR VISIBILITY
       ------------------------------------------------------------------------ */
    syncRoleMenuVisibility() {
      const u = this.currentUser;
      const isGuest = Boolean(u && (u.isGuest || u.role === 'invitado'));
      const isLan = Boolean(u && u.isLanMode);
      const isMasterLan = Boolean(isLan && (u.isMasterStation || this.isThisStationPermanentMaster()));
      const isTeacher = Boolean(u && !isGuest && (u.role === 'docente' || isMasterLan));

      // 1. Collaboration menu option: ONLY for online non-teacher, non-guest, non-LAN accounts
      const mCollab = document.getElementById('menu-collab-opt');
      if (mCollab) {
        mCollab.style.display = (!u || isGuest || isLan || isTeacher) ? 'none' : '';
      }

      // 2. Onboarding / Novice Guide: Hidden for Teachers & LAN Master
      const mOnboard = document.getElementById('menu-help-onboarding');
      const mGuide = document.getElementById('menu-help-guide');
      if (mOnboard) mOnboard.style.display = isTeacher ? 'none' : '';
      if (mGuide) mGuide.style.display = isTeacher ? 'none' : '';

      // 3. Templates top-menu & Labs tab: Hidden on Teacher stations
      const menuDropdowns = document.querySelectorAll('.menu-items > .menu-item-dropdown');
      if (menuDropdowns.length >= 5) {
        menuDropdowns[4].style.display = isTeacher ? 'none' : '';
      }

      // 4. Teacher Broadcast Toolbar Button
      const sep = document.getElementById('teacher-broadcast-separator');
      const grp = document.getElementById('teacher-broadcast-group');
      if (sep) sep.style.display = isTeacher ? 'block' : 'none';
      if (grp) grp.style.display = isTeacher ? 'flex' : 'none';
    }

    /* ------------------------------------------------------------------------
       THEME MANAGEMENT
       ------------------------------------------------------------------------ */
    loadTheme() {
      const raw = localStorage.getItem(THEME_KEY) || localStorage.getItem('jaspe_theme') || this.currentUser?.theme || 'latia-dark';
      const savedTheme = raw === 'blender-dark' ? 'latia-dark' : raw;
      this.applyTheme(savedTheme, false);
    }

    applyTheme(themeId, persistRemote = true) {
      const cleanId = themeId === 'blender-dark' ? 'latia-dark' : themeId;
      if (window.themeManager && typeof window.themeManager.applyTheme === 'function') {
        window.themeManager.applyTheme(cleanId, persistRemote);
        return;
      }
      document.documentElement.setAttribute('data-theme', cleanId);
      document.body.setAttribute('data-theme', cleanId);
      try {
        localStorage.setItem(THEME_KEY, cleanId);
        localStorage.setItem('jaspe_theme', cleanId);
      } catch (e) { }
    }

    /* ------------------------------------------------------------------------
       1. USERS DATABASE (STRICTLY REAL REGISTERED ACCOUNTS — ZERO DEMO USERS)
       ------------------------------------------------------------------------ */
    loadUsersDb() {
      try {
        const raw = localStorage.getItem(USERS_DB_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch (e) { }
      return {};
    }

    saveUsersDb(users) {
      try {
        localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
        this.usersDb = users;
      } catch (e) { }
    }

    /* ------------------------------------------------------------------------
       2. LOGIN & REGISTRATION (SERVER + LOCAL PERSISTENCE)
       ------------------------------------------------------------------------ */
    async loginWithCredentials(userOrEmail, password) {
      if (!userOrEmail || !password) {
        return { success: false, message: 'Por favor ingresa tu usuario/correo y contraseña.' };
      }

      const cleanId = userOrEmail.trim().toLowerCase().replace(/^@/, '');

      // 1. Check server registry first so cross-browser/cross-station accounts work seamlessly
      try {
        const resp = await fetch(this.getApiBase() + '/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userOrEmail: cleanId, password })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.success && data.user) {
            this.resetWorkspaceState();
            this.usersDb = this.loadUsersDb();
            const safeLocal = Object.assign({}, data.user);
            delete safeLocal.password;
            this.usersDb[data.user.username] = safeLocal;
            this.saveUsersDb(this.usersDb);

            this.saveSession({
              fullName: data.user.fullName,
              username: data.user.username,
              email: data.user.email || '',
              birthdate: data.user.birthdate || '',
              role: data.user.role || 'profesional',
              avatar: data.user.avatar || 'avatar-1',
              sessionToken: data.sessionToken || '',
              isLanMode: false,
              isGuest: false,
              isMasterStation: false,
              authProvider: 'local'
            });
            this.checkDiagnosticPrompt();
            return { success: true, user: this.currentUser };
          }
        } else if (resp.status === 401) {
          return { success: false, message: 'Contraseña incorrecta. Verifica e intenta nuevamente.' };
        }
      } catch (e) {
        // Offline fallback to local DB below
      }

      // 2. Local DB lookup
      this.usersDb = this.loadUsersDb();
      const localUser = Object.values(this.usersDb).find(u =>
        u && ((u.username && u.username.toLowerCase() === cleanId) || (u.email && u.email.toLowerCase() === cleanId))
      );

      if (!localUser) {
        return { success: false, message: 'Esta cuenta no existe. Regístrate primero en la pestaña «Registrarse».' };
      }
      if (localUser.password !== password) {
        return { success: false, message: 'Contraseña incorrecta. Verifica e intenta nuevamente.' };
      }

      // Sync local user to server in background
      this._syncLocalUsersWithServer();

      this.saveSession({
        fullName: localUser.fullName,
        username: localUser.username,
        email: localUser.email || '',
        birthdate: localUser.birthdate || '',
        role: localUser.role || 'profesional',
        avatar: localUser.avatar || 'avatar-1',
        isLanMode: false,
        isGuest: false,
        isMasterStation: false,
        authProvider: 'local'
      });

      this.checkDiagnosticPrompt();
      return { success: true, user: this.currentUser };
    }

    async registerNewUser({ fullName, username, email = '', password, confirmPassword, birthdate = '', role = 'profesional', avatar = 'avatar-1' }) {
      if (!fullName || !username || !password) {
        return { success: false, message: 'Por favor completa todos los campos requeridos.' };
      }

      const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUser.length < 3) {
        return { success: false, message: 'El nombre de usuario debe tener al menos 3 caracteres (letras, números o guion bajo).' };
      }
      if (password !== confirmPassword) {
        return { success: false, message: 'Las contraseñas no coinciden.' };
      }
      if (password.length < 3) {
        return { success: false, message: 'La contraseña debe tener al menos 3 caracteres.' };
      }

      this.usersDb = this.loadUsersDb();
      const localExists = Object.values(this.usersDb).some(u => u && u.username && u.username.toLowerCase() === cleanUser);
      if (localExists || this.usersDb[cleanUser]) {
        return { success: false, message: `El usuario @${cleanUser} ya está registrado. Inicia sesión.` };
      }

      // Register on server so account is persisted in database & Supabase
      let serverUser = null;
      try {
        const resp = await fetch(this.getApiBase() + '/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: fullName.trim(),
            username: cleanUser,
            email: email ? email.trim() : '',
            birthdate,
            password,
            role: role || 'profesional',
            avatar: avatar || 'avatar-1'
          })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.success) {
          return {
            success: false,
            message: data.message || 'No se pudo registrar la cuenta en el servidor. Intenta nuevamente.'
          };
        }
        serverUser = data.user || null;
        if (data.sessionToken && serverUser) serverUser.sessionToken = data.sessionToken;
      } catch (e) {
        return {
          success: false,
          message: 'Error de conexión con el servidor al registrar tu cuenta. Verifica tu conexión e intenta de nuevo.'
        };
      }

      const newUser = Object.assign({
        fullName: fullName.trim(),
        username: cleanUser,
        email: email ? email.trim() : '',
        birthdate: birthdate || '',
        role: role || 'profesional',
        avatar: avatar || 'avatar-1',
        createdAt: new Date().toISOString()
      }, serverUser || {});
      delete newUser.password;

      this.usersDb[cleanUser] = newUser;
      this.saveUsersDb(this.usersDb);

      this.resetWorkspaceState();
      this.saveSession({
        fullName: newUser.fullName,
        username: newUser.username,
        email: newUser.email,
        birthdate: newUser.birthdate,
        role: newUser.role,
        avatar: newUser.avatar,
        sessionToken: newUser.sessionToken || '',
        isLanMode: false,
        isGuest: false,
        isMasterStation: false,
        authProvider: 'local'
      });

      this.checkDiagnosticPrompt();
      return { success: true, user: this.currentUser, message: '¡Cuenta creada con éxito!' };
    }

    /* ------------------------------------------------------------------------
       3. PERMANENT ATOMIC LAN MODE (MASTER CLAIM ONCE -> SILENT STUDENTS)
       ------------------------------------------------------------------------ */
    async loginLanMode(customAlias = null) {
      const stationId = this.getStationId();
      const localPermanentMaster = this.isThisStationPermanentMaster();

      if (window.JASPE_NET_CONFIG && window.JASPE_NET_CONFIG.ensureLanServerConnection) {
        await window.JASPE_NET_CONFIG.ensureLanServerConnection();
      }

      let serverStatus = null;
      try {
        const resp = await fetch(`${this.getApiBase(true)}/api/lan/status?stationId=${encodeURIComponent(stationId)}`);
        if (resp.ok) serverStatus = await resp.json();
      } catch (e) { }

      // CASE A: This physical computer/installation was ALREADY permanently assigned as MASTER
      if (localPermanentMaster || (serverStatus && serverStatus.isThisStationMaster)) {
        try { localStorage.setItem(LAN_MASTER_PERMANENT_KEY, 'true'); } catch (e) { }
        const masterUser = customAlias || serverStatus?.lanMaster?.masterUsername || 'DOCENTE-MASTER';
        const masterDisplay = serverStatus?.masterName || `Estación Máster (${masterUser})`;

        // Ensure server also records it if server restarted
        if (serverStatus && !serverStatus.claimed) {
          try {
            await fetch(`${this.getApiBase(true)}/api/lan/claim-master`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ stationId, username: masterUser, fullName: masterDisplay })
            });
          } catch (e) { }
        }

        this._finalizeLanSession({
          fullName: masterDisplay,
          username: masterUser,
          isMaster: true
        });
        return this.currentUser;
      }

      // CASE B: ANOTHER computer on the LAN has ALREADY claimed MASTER -> Enter SILENTLY as Student (NO alert, NO prompt!)
      const localFallbackClaimed = localStorage.getItem('jaspe_lan_master_claimed') === 'true' && !localPermanentMaster;
      if ((serverStatus && serverStatus.claimed && !serverStatus.isThisStationMaster) || localFallbackClaimed) {
        const studentCode = customAlias ? customAlias.trim().replace(/\s+/g, '_') : ('ESTACION-' + stationId.slice(-4));
        const savedAliasName = localStorage.getItem('jaspe_lan_student_name_' + stationId);
        this._finalizeLanSession({
          fullName: savedAliasName || `Estación de Alumno (${studentCode})`,
          username: studentCode,
          isMaster: false
        });
        return this.currentUser;
      }

      // CASE C: NO computer on the LAN is Master yet -> Show non-blocking atomic setup modal
      // If another station claims Master simultaneously while this dialog is open, it auto-closes immediately and enters as Student!
      return new Promise((resolve) => {
        this._showAtomicLanMasterSetupModal(stationId, customAlias, (sessionUser) => {
          resolve(sessionUser);
        });
      });
    }

    _finalizeLanSession({ fullName, username, isMaster }) {
      this.resetWorkspaceState();
      const stationId = this.getStationId();

      this.saveSession({
        fullName,
        username,
        stationId,
        role: isMaster ? 'docente' : 'estudiante',
        isLanMode: true,
        isGuest: false,
        isMasterStation: Boolean(isMaster),
        avatar: isMaster ? 'avatar-1' : 'avatar-3',
        authProvider: 'lan'
      });

      if (window.auditLogger) {
        window.auditLogger.log('Red LAN', `Conectado como ${fullName} (${isMaster ? 'Puesto MÁSTER Permanente' : 'Estación de Alumno'}).`);
      }

      if (!isMaster) {
        this.checkDiagnosticPrompt();
      }

      if (window.homeHub) {
        window.homeHub.render();
      }
    }

    _showAtomicLanMasterSetupModal(stationId, customAlias, onComplete) {
      let modal = document.getElementById('modal-lan-master-claim');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-lan-master-claim';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      if (window.collaborationEngine && typeof window.collaborationEngine.reconnectForCurrentMode === 'function') {
        window.collaborationEngine.reconnectForCurrentMode(true);
      }

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:500px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              Configuración Inicial de Red Local (LAN)
            </h3>
          </div>
          <div class="suite-modal-body" style="gap:14px">
            <div style="background:#14221a;border:1px solid #22543d;border-radius:6px;padding:12px 14px;font-size:12.5px;color:#d1fae5;line-height:1.5">
              Todavía no se ha asignado una computadora <strong>MÁSTER</strong> en la red local del laboratorio.
              <br><span style="color:#9ca3af;font-size:11.5px">Nota: Al asignar una estación como MÁSTER quedará fijada de forma permanente para el docente, y las demás computadoras entrarán directamente como estaciones de estudiantes sin mostrar este aviso.</span>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Identificador o Nombre de esta Estación (Opcional)</label>
              <input type="text" class="auth-input" id="lan-setup-alias-input" placeholder="Ej. Prof. Docente / PC-Laboratorio-01" value="${this.escapeHtml(customAlias || '')}">
            </div>

            <div style="display:grid;grid-template-columns:1fr;gap:10px;margin-top:4px">
              <button type="button" class="hub-btn-open-proj" id="btn-claim-lan-master-yes" style="padding:11px 16px;font-size:12.5px;background:#1d4ed8;border-color:#3b82f6;display:flex;align-items:center;justify-content:center;gap:8px">
                <span>★ Asignar esta Computadora como MÁSTER Permanente (Docente)</span>
              </button>
              <button type="button" class="hub-section-action-btn" id="btn-claim-lan-master-no" style="padding:10px 16px;font-size:12px;border-color:#22c55e;color:#4ade80;font-weight:700">
                💻 Entrar como Estación de Estudiante
              </button>
            </div>
          </div>
        </div>
      `;

      let resolved = false;
      const enterSilentlyAsStudent = (aliasText) => {
        if (resolved) return;
        resolved = true;
        window.removeEventListener('jaspe-lan-master-claimed-remote', onRemoteMasterClaimed);
        modal.style.display = 'none';
        const code = 'ESTACION-' + stationId.slice(-4);
        const cleanName = (aliasText || '').trim();
        if (cleanName) {
          try { localStorage.setItem('jaspe_lan_student_name_' + stationId, cleanName); } catch (e) { }
        }
        this._finalizeLanSession({
          fullName: cleanName || `Estación de Alumno (${code})`,
          username: code,
          isMaster: false
        });
        if (onComplete) onComplete(this.currentUser);
      };

      // Real-time listener: if another PC simultaneously claims Master while this dialog is open, dismiss immediately!
      const onRemoteMasterClaimed = (ev) => {
        const masterId = ev.detail && ev.detail.masterStationId;
        if (masterId && masterId !== stationId) {
          const inp = modal.querySelector('#lan-setup-alias-input')?.value || '';
          enterSilentlyAsStudent(inp);
        }
      };
      window.addEventListener('jaspe-lan-master-claimed-remote', onRemoteMasterClaimed);

      modal.querySelector('#btn-claim-lan-master-no').onclick = () => {
        const inp = modal.querySelector('#lan-setup-alias-input')?.value || '';
        enterSilentlyAsStudent(inp);
      };

      modal.querySelector('#btn-claim-lan-master-yes').onclick = async () => {
        if (resolved) return;
        const inp = (modal.querySelector('#lan-setup-alias-input')?.value || '').trim();
        const masterUsername = 'DOCENTE-MASTER';
        const masterFullName = inp ? `${inp} (MÁSTER)` : 'Estación Máster (Docente)';

        try {
          const resp = await fetch(`${this.getApiBase(true)}/api/lan/claim-master`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stationId,
              username: masterUsername,
              fullName: masterFullName
            })
          });

          if (resp.status === 409) {
            // Another computer claimed Master milliseconds earlier -> silently become student!
            enterSilentlyAsStudent(inp);
            return;
          }
        } catch (e) { }

        resolved = true;
        window.removeEventListener('jaspe-lan-master-claimed-remote', onRemoteMasterClaimed);
        modal.style.display = 'none';

        try {
          localStorage.setItem(LAN_MASTER_PERMANENT_KEY, 'true');
          localStorage.setItem('jaspe_lan_master_claimed', 'true');
        } catch (e) { }

        this._finalizeLanSession({
          fullName: masterFullName,
          username: masterUsername,
          isMaster: true
        });
        if (onComplete) onComplete(this.currentUser);
      };
    }

    /* ------------------------------------------------------------------------
       4. GUEST MODE (ISOLATED TEMPORARY SESSION — NO COLLABORATION, NO CLASSROOMS)
       ------------------------------------------------------------------------ */
    loginGuestMode() {
      this.resetWorkspaceState();
      if (window.homeHub && window.homeHub.clearGuestProjects) {
        window.homeHub.clearGuestProjects();
      }

      this.saveSession({
        fullName: 'Invitado',
        username: 'invitado_' + Math.floor(Math.random() * 899 + 100),
        role: 'invitado',
        isGuest: true,
        isLanMode: false,
        isMasterStation: false,
        avatar: 'avatar-1',
        authProvider: 'guest'
      });

      this.checkDiagnosticPrompt();
      return this.currentUser;
    }

    /* ------------------------------------------------------------------------
       5. REAL GOOGLE OAUTH 2.0 AUTHENTICATION (ZERO FAKE ACCOUNTS / FORMS)
       ------------------------------------------------------------------------ */
    initGoogleIdentityServices() {
      const clientId = this.getGoogleClientId();
      if (!clientId) return;
      if (window.google && window.google.accounts && window.google.accounts.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => this.handleGoogleCredentialResponse(response)
          });
        } catch (e) { }
      }
    }

    getGoogleClientId() {
      const prefs = this.getProgramSettings();
      const builtIn = window.JASPE_NET_CONFIG?.CONFIG?.DEFAULT_GOOGLE_CLIENT_ID || '';
      return (prefs.googleClientId || builtIn || '').trim();
    }

    async openGoogleSignInWindow(preferredRole = 'profesional') {
      this._pendingGoogleRole = preferredRole || 'profesional';
      let clientId = this.getGoogleClientId();

      // Auto-fetch configured Client ID from server if not yet cached locally
      if (!clientId) {
        try {
          const r = await fetch(`${this.getApiBase(false)}/api/auth/config`);
          if (r.ok) {
            const cfg = await r.json();
            if (cfg && cfg.googleClientId) {
              clientId = cfg.googleClientId.trim();
              this.saveProgramSettings({ googleClientId: clientId });
            }
          }
        } catch (e) { }
      }

      if (!clientId) {
        window.app?._showToast?.('El servidor aún no tiene vinculado el Client ID oficial de Google OAuth 2.0.', 'warning');
        return;
      }

      const apiBase = this.getApiBase(false);
      const redirectUri = `${apiBase}/oauth2callback`;

      // If running inside Electron desktop app (file://), use system default browser so Google OAuth works natively
      if (window.isElectronApp && window.electronAPI && typeof window.electronAPI.openExternalOAuth === 'function') {
        const state = 'jaspe_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent('openid email profile')}&prompt=select_account&state=${encodeURIComponent(state)}`;
        await window.electronAPI.openExternalOAuth(authUrl);
        window.app?._showToast?.('Se abrió el selector oficial de Google en tu navegador. Completa el acceso allí.', 'info');

        // Poll server for completed OAuth handoff
        let attempts = 0;
        const pollTimer = setInterval(async () => {
          attempts++;
          if (attempts > 90) { clearInterval(pollTimer); return; }
          try {
            const pr = await fetch(`${apiBase}/api/auth/oauth-poll?state=${encodeURIComponent(state)}`);
            if (pr.ok) {
              const pdata = await pr.json();
              if (pdata && pdata.ready && pdata.user && pdata.user.email) {
                clearInterval(pollTimer);
                await this._completeRealGoogleLogin({
                  fullName: pdata.user.fullName,
                  email: pdata.user.email,
                  avatar: pdata.user.avatar,
                  role: this._pendingGoogleRole
                });
              }
            }
          } catch (e) { }
        }, 1200);
        return;
      }

      // Web Browser: Official Google Identity Services OAuth 2.0 Token Client Popup (accounts.google.com)
      if (window.google && window.google.accounts && window.google.accounts.oauth2) {
        try {
          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            prompt: 'select_account',
            callback: async (tokenResponse) => {
              if (tokenResponse && tokenResponse.access_token) {
                try {
                  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: { Authorization: 'Bearer ' + tokenResponse.access_token }
                  });
                  const profile = await res.json();
                  if (profile && profile.email) {
                    await this._completeRealGoogleLogin({
                      fullName: profile.name || profile.given_name || profile.email.split('@')[0],
                      email: profile.email,
                      avatar: profile.picture || 'avatar-1',
                      role: this._pendingGoogleRole
                    });
                  }
                } catch (err) {
                  window.app?._showToast('No se pudo obtener el perfil desde Google APIs.', 'error');
                }
              }
            }
          });
          tokenClient.requestAccessToken({ prompt: 'select_account' });
          return;
        } catch (e) { }
      }

      // Direct Real Google OAuth 2.0 Authorization Endpoint Popup
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent('openid email profile')}&prompt=select_account`;
      const w = 520, h = 620;
      const left = Math.round((window.screen.width - w) / 2);
      const top = Math.round((window.screen.height - h) / 2);
      window.open(authUrl, 'JaspeGoogleOAuth', `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    }

    async _completeRealGoogleLogin({ fullName, email, avatar, role }) {
      this.resetWorkspaceState();
      let finalUser = {
        fullName: fullName || email.split('@')[0],
        username: email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, ''),
        email,
        avatar: avatar || 'avatar-1',
        role: role || 'profesional'
      };

      try {
        const resp = await fetch(`${this.getApiBase()}/api/auth/google-upsert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(finalUser)
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.user) finalUser = data.user;
        }
      } catch (e) { }

      this.saveSession({
        fullName: finalUser.fullName,
        username: finalUser.username,
        email: finalUser.email,
        avatar: finalUser.avatar || 'avatar-1',
        role: finalUser.role || 'profesional',
        isLanMode: false,
        isGuest: false,
        isMasterStation: false,
        authProvider: 'google'
      });

      this.checkDiagnosticPrompt();
      if (window.homeHub) window.homeHub.render();
      window.app?._showToast(`Sesión autenticada con Google: ${finalUser.email}`, 'success');
    }

    handleGoogleCredentialResponse(response) {
      if (!response || !response.credential) return;
      try {
        const base64Url = response.credential.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(c =>
          '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        ).join(''));
        const payload = JSON.parse(jsonPayload);
        if (payload && payload.email) {
          this._completeRealGoogleLogin({
            fullName: payload.name || payload.email.split('@')[0],
            email: payload.email,
            avatar: payload.picture || 'avatar-1',
            role: this._pendingGoogleRole || 'profesional'
          });
        }
      } catch (err) {
        console.error('[GIS] Error parsing JWT:', err);
      }
    }

    bindWindowMessages() {
      window.addEventListener('message', (event) => {
        if (event.data && (event.data.type === 'JASPE_GOOGLE_AUTH_SUCCESS' || event.data.type === 'GOOGLE_AUTH_SUCCESS')) {
          const u = event.data.user || event.data;
          if (u && u.email) {
            this._completeRealGoogleLogin({
              fullName: u.fullName,
              email: u.email,
              avatar: u.avatar,
              role: u.role || this._pendingGoogleRole || 'profesional'
            });
          }
        }
      });
    }

    /* ------------------------------------------------------------------------
       6. ONE-TIME DIAGNOSTIC TEST (SKIPPED AUTOMATICALLY FOR TEACHERS/MASTER)
       ------------------------------------------------------------------------ */
    checkDiagnosticPrompt() {
      const u = this.currentUser;
      if (u && (u.role === 'docente' || u.isMasterStation || this.isThisStationPermanentMaster())) {
        return;
      }
      if (localStorage.getItem(DIAGNOSTIC_KEY)) {
        return;
      }
      this.showDiagnosticModal();
    }

    showDiagnosticLevelModal() {
      this.showDiagnosticModal();
    }

    showDiagnosticModal() {
      let modal = document.getElementById('modal-diagnostic-test');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-diagnostic-test';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      if (window.collaborationEngine && typeof window.collaborationEngine.reconnectForCurrentMode === 'function') {
        window.collaborationEngine.reconnectForCurrentMode(true);
      }

      modal.innerHTML = `
        <div class="diagnostic-modal-box">
          <h2 class="diagnostic-title">¿Tienes experiencia previa con simuladores de red?</h2>
          <p class="diagnostic-desc">
            Adaptaremos las herramientas según tu nivel técnico (Cisco Packet Tracer, GNS3, Wireshark). Esta consulta se realiza una única vez.
          </p>
          <div class="diagnostic-options">
            <button class="diagnostic-opt-btn" id="btn-diag-advanced">
              <span class="diagnostic-opt-icon">🚀</span>
              <div>
                <div class="diagnostic-opt-title">Sí, tengo experiencia previa</div>
                <div class="diagnostic-opt-subtitle">Acceso directo al lienzo, consolas IOS completas y topologías avanzadas.</div>
              </div>
            </button>
            <button class="diagnostic-opt-btn" id="btn-diag-beginner">
              <span class="diagnostic-opt-icon">🎓</span>
              <div>
                <div class="diagnostic-opt-title">Soy principiante / Estudiante</div>
                <div class="diagnostic-opt-subtitle">Activar tour didáctico interactivo y práctica guiada paso a paso.</div>
              </div>
            </button>
          </div>
        </div>
      `;

      const completeDiagnostic = (isBeginner) => {
        try {
          localStorage.setItem(DIAGNOSTIC_KEY, 'true');
          localStorage.setItem('jaspe_user_level', isBeginner ? 'beginner' : 'advanced');
        } catch (e) { }
        modal.style.display = 'none';
        if (isBeginner && window.onboardingTutorial) {
          window.onboardingTutorial.startInteractiveTour();
        }
      };

      modal.querySelector('#btn-diag-advanced').onclick = () => completeDiagnostic(false);
      modal.querySelector('#btn-diag-beginner').onclick = () => completeDiagnostic(true);
    }

    /* ------------------------------------------------------------------------
       7. SESSION STORAGE, CLEAN WORKSPACE RESET & LOGOUT
       ------------------------------------------------------------------------ */
    loadSession() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this.currentUser = JSON.parse(raw);
          // Enforce permanent Master station consistency if in LAN mode on Master PC
          if (this.currentUser && this.currentUser.isLanMode && this.isThisStationPermanentMaster()) {
            this.currentUser.isMasterStation = true;
            this.currentUser.role = 'docente';
          }
        }
      } catch (err) {
        this.currentUser = null;
      }
    }

    saveSession(userData) {
      this.currentUser = Object.assign({}, userData, {
        stationId: userData.stationId || this.getStationId(),
        lastLogin: new Date().toISOString()
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser));
      } catch (err) { }
      this.syncRoleMenuVisibility();
      this.notify('login', this.currentUser);
      this.renderHeaderWidget();
    }

    resetWorkspaceState() {
      // Cleanly reset canvas nodes, links, conduits, notes, undo stacks, dialogs, and banners when switching accounts
      try {
        if (window.classroomManager && window.classroomManager.exitSupervisionCleanly) {
          window.classroomManager.exitSupervisionCleanly(true);
        }
        if (window.collaborationEngine && window.collaborationEngine.resetSessionRooms) {
          window.collaborationEngine.resetSessionRooms();
        }
        document.getElementById('observer-mode-banner')?.remove();
        document.getElementById('student-teacher-broadcast-banner')?.remove();
        document.getElementById('collab-live-room-banner')?.remove();

        if (window.app) {
          if (window.app.deviceDialogManager && window.app.deviceDialogManager.windows) {
            window.app.deviceDialogManager.windows.forEach(w => { try { w.destroy(); } catch (e) { } });
            window.app.deviceDialogManager.windows.clear();
          }
          if (window.app.engine) {
            window.app.engine.nodes.clear();
            window.app.engine.links = [];
            window.app.engine.packetQueue = [];
            window.app.engine.packetHistory = [];
            if (window.app.engine.notes) window.app.engine.notes = [];
            if (window.app.engine.conduits) window.app.engine.conduits.clear();
          }
          window.app.undoStack = [];
          window.app.redoStack = [];
          window.app.selectedNode = null;
          if (window.app.canvasRenderer) {
            window.app.canvasRenderer.isReadOnly = false;
            window.app.canvasRenderer.isLockedByBroadcast = false;
            window.app.canvasRenderer.selectedNodes?.clear();
            const bm = window.app.canvasRenderer.blueprintManager;
            if (bm && bm.image) {
              bm.image = null;
              bm.fileName = '';
            }
            window.app.canvasRenderer.centerOrigin();
            window.app.canvasRenderer.render();
          }
          window.app.updatePropertiesUI?.(null);
          window.app.updateOutlinerUI?.();
          window.app.updateSceneStats?.();
          window.app.updateDiagnosticsUI?.();
        }
      } catch (e) {
        console.warn('[AuthManager] Workspace reset notice:', e);
      }
    }

    logout() {
      const prevUser = this.currentUser;
      // IMPORTANT: NEVER delete jaspe_lan_is_master_station on logout!
      // Once a computer is assigned as the Lab Master station, it remains permanently Master.
      if (prevUser && prevUser.isGuest && window.homeHub && window.homeHub.clearGuestProjects) {
        window.homeHub.clearGuestProjects();
      }

      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (err) { }

      this.currentUser = null;
      this.resetWorkspaceState();
      this.syncRoleMenuVisibility();
      this.notify('logout', prevUser);
      this.renderHeaderWidget();

      document.body.classList.add('in-hub');
      if (window.homeHub) {
        window.homeHub.render();
      }
    }

    isLoggedIn() {
      return Boolean(this.currentUser && this.currentUser.username);
    }

    getCurrentUser() {
      return this.currentUser;
    }

    on(event, callback) {
      if (this.listeners[event]) this.listeners[event].push(callback);
    }

    notify(event, data) {
      if (this.listeners[event]) {
        this.listeners[event].forEach(cb => {
          try { cb(data); } catch (e) { console.error(e); }
        });
      }
    }

    /* ------------------------------------------------------------------------
       8. TOP BAR & HUB PROFILE AVATAR WIDGET
       ------------------------------------------------------------------------ */
    bindGlobalEvents() {
      document.addEventListener('click', (e) => {
        document.querySelectorAll('.user-dropdown-menu.show').forEach(dropdown => {
          const parent = dropdown.closest('.user-profile-header-widget');
          if (!parent || !parent.contains(e.target)) {
            dropdown.classList.remove('show');
          }
        });
      });
    }

    renderHeaderWidget(targetContainerId = null) {
      const targets = targetContainerId ? [document.getElementById(targetContainerId)].filter(Boolean) : [
        document.getElementById('user-profile-header-slot'),
        document.getElementById('hub-dashboard-user-slot')
      ].filter(Boolean);

      targets.forEach(container => {
        const prefix = container.id.includes('hub') ? 'hub' : 'top';
        this.renderWidgetInto(container, prefix);
      });
    }

    renderWidgetInto(container, prefix = 'hdr') {
      if (!container) return;

      if (!this.currentUser) {
        container.innerHTML = `
          <button id="${prefix}-btn-login" class="hub-section-action-btn" style="border-color:var(--blender-orange);color:#ffaa55;font-weight:700">
            Iniciar Sesión
          </button>
        `;
        const btn = container.querySelector(`#${prefix}-btn-login`);
        if (btn) {
          btn.onclick = () => {
            document.body.classList.add('in-hub');
            if (window.homeHub) window.homeHub.render();
          };
        }
        return;
      }

      const u = this.currentUser;
      const isMasterLan = Boolean(u.isLanMode && (u.isMasterStation || this.isThisStationPermanentMaster()));
      let roleLabel = 'Usuario Particular';
      let avatarBorderColor = 'var(--blender-orange, #EA7600)';

      if (isMasterLan) {
        roleLabel = 'Puesto MÁSTER (LAN)';
        avatarBorderColor = '#38bdf8';
      } else if (u.isLanMode) {
        roleLabel = `Estación LAN: ${u.username}`;
        avatarBorderColor = '#22c55e';
      } else if (u.isGuest) {
        roleLabel = 'Modo Invitado';
        avatarBorderColor = '#94a3b8';
      } else if (u.role === 'docente') {
        roleLabel = 'Docente / Profesor';
        avatarBorderColor = '#3880c8';
      } else if (u.role === 'estudiante') {
        roleLabel = 'Estudiante';
        avatarBorderColor = '#22c55e';
      }

      let avatarMarkup = '';
      if (u.isLanMode) {
        const strokeCol = isMasterLan ? '#38bdf8' : '#22c55e';
        avatarMarkup = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${strokeCol}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line><polyline points="7 8 10 10 7 12"></polyline><line x1="12" y1="12" x2="16" y2="12"></line></svg>`;
      } else if (u.isGuest) {
        avatarMarkup = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
      } else if (u.avatar && (u.avatar.startsWith('http') || u.avatar.startsWith('data:image'))) {
        avatarMarkup = `<img src="${u.avatar}" alt="Avatar" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
      } else {
        const preset = PRESET_AVATARS.find(a => a.id === u.avatar) || PRESET_AVATARS[0];
        avatarMarkup = preset.icon;
      }

      container.innerHTML = `
        <div class="user-profile-header-widget minimal" id="${prefix}-user-profile-widget" title="${this.escapeHtml(u.fullName || u.username)} (${roleLabel})">
          <button class="compact-avatar-btn" id="${prefix}-compact-avatar-btn" style="border-color:${avatarBorderColor}">
            ${avatarMarkup}
            <span class="user-status-dot" style="background:${u.isLanMode ? '#22c55e' : (u.isGuest ? '#94a3b8' : '#38bdf8')}"></span>
          </button>
          <span class="user-header-caret">▾</span>

          <div class="user-dropdown-menu" id="${prefix}-user-dropdown">
            <div class="user-dropdown-header">
              <div class="user-dropdown-fullname">${this.escapeHtml(u.fullName || (u.isGuest ? 'Invitado' : 'Usuario'))}</div>
              <div class="user-dropdown-handle">${isMasterLan ? '★ Estación MÁSTER LAN' : (u.isLanMode ? '🟢 Estación Red Local LAN' : (u.isGuest ? 'Sesión Temporal Local' : '@' + this.escapeHtml(u.username)))}</div>
            </div>
            ${!u.isLanMode && !u.isGuest ? `
            <button class="user-dropdown-item" id="${prefix}-btn-dropdown-profile">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              Editar Mi Perfil
            </button>
            ` : ''}
            <button class="user-dropdown-item" id="${prefix}-btn-dropdown-settings">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              Configuraciones del Programa
            </button>
            <button class="user-dropdown-item item-danger" id="${prefix}-btn-dropdown-logout">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
              ${u.isLanMode ? 'Salir de Sesión LAN' : (u.isGuest ? 'Salir de Modo Invitado' : 'Cerrar Sesión')}
            </button>
          </div>
        </div>
      `;

      const widgetEl = container.querySelector(`#${prefix}-user-profile-widget`);
      const dropdownEl = container.querySelector(`#${prefix}-user-dropdown`);
      if (widgetEl && dropdownEl) {
        widgetEl.onclick = (e) => {
          e.stopPropagation();
          if (e.target.closest('.user-dropdown-item')) return;
          document.querySelectorAll('.user-dropdown-menu.show').forEach(d => {
            if (d !== dropdownEl) d.classList.remove('show');
          });
          dropdownEl.classList.toggle('show');
        };
      }

      const btnProfile = container.querySelector(`#${prefix}-btn-dropdown-profile`);
      if (btnProfile) btnProfile.onclick = (e) => {
        e.stopPropagation();
        dropdownEl?.classList.remove('show');
        this.showProfileSettingsModal();
      };

      const btnSettings = container.querySelector(`#${prefix}-btn-dropdown-settings`);
      if (btnSettings) btnSettings.onclick = (e) => {
        e.stopPropagation();
        dropdownEl?.classList.remove('show');
        this.showProgramSettingsModal();
      };

      const btnLogout = container.querySelector(`#${prefix}-btn-dropdown-logout`);
      if (btnLogout) btnLogout.onclick = (e) => {
        e.stopPropagation();
        dropdownEl?.classList.remove('show');
        this.logout();
      };
    }

    /* ------------------------------------------------------------------------
       9. DISCORD-STYLE PROGRAM PREFERENCES MODAL
       ------------------------------------------------------------------------ */
    showProgramSettingsModal(initialTab = 'appearance') {
      let modal = document.getElementById('modal-app-preferences');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-app-preferences';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      if (window.collaborationEngine && typeof window.collaborationEngine.reconnectForCurrentMode === 'function') {
        window.collaborationEngine.reconnectForCurrentMode(true);
      }

      const currentSettings = this.getProgramSettings();
      const currentTheme = localStorage.getItem(THEME_KEY) || 'blender-dark';
      const currentLang = this.getLanguage();
      const currentShortcuts = this.getCustomShortcuts();
      const t = this.getTranslations(currentLang);

      modal.innerHTML = `
        <div class="discord-settings-modal">
          <div class="discord-settings-sidebar">
            <div class="discord-sidebar-title">${t.settingsTitle}</div>
            <button class="discord-nav-btn ${initialTab === 'appearance' ? 'active' : ''}" data-tab="appearance">
              <span>🎨</span> ${t.appearance}
            </button>
            <button class="discord-nav-btn ${initialTab === 'language' ? 'active' : ''}" data-tab="language">
              <span>🌐</span> ${t.language}
            </button>
            <button class="discord-nav-btn ${initialTab === 'shortcuts' ? 'active' : ''}" data-tab="shortcuts">
              <span>⌨️</span> ${t.shortcuts}
            </button>

            <div class="discord-sidebar-title">Configuración de Red</div>
            <button class="discord-nav-btn ${initialTab === 'simulation' ? 'active' : ''}" data-tab="simulation">
              <span>⚡</span> ${t.simulation}
            </button>
            <button class="discord-nav-btn ${initialTab === 'account' ? 'active' : ''}" data-tab="account">
              <span>👤</span> ${t.account}
            </button>
          </div>

          <div class="discord-settings-content">
            <button class="discord-close-btn" id="btn-discord-settings-close" title="Cerrar Ajustes (Esc)">
              <div class="discord-close-circle">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </div>
              <span class="discord-close-label">ESC</span>
            </button>

            <!-- TAB 1: APPEARANCE -->
            <div class="discord-tab-content" id="tab-appearance" style="display:${initialTab === 'appearance' ? 'block' : 'none'}">
              <h2 style="font-size:18px;font-weight:700;color:var(--text-primary);margin:0 0 6px">${t.appearance}</h2>
              <p style="font-size:12px;color:var(--text-secondary);margin:0 0 14px">Elige entre 10 temas Oscuros, 10 temas Claros o crea tu propia paleta en Custom:</p>
              <div style="margin-bottom:12px"><button id="btn-settings-open-custom" class="hub-btn-open-proj" style="font-size:11.5px;padding:6px 14px">Abrir Editor de Tema Custom</button></div>
              <div class="themes-grid">
                ${getThemesCatalog().map(th => `
                  <div class="theme-card ${th.id === currentTheme ? 'active' : ''}" data-theme-id="${th.id}">
                    <div class="theme-card-preview">
                      ${th.colors.map(c => `<div class="theme-palette-slice" style="background:${c}"></div>`).join('')}
                    </div>
                    <div class="theme-card-info">
                      <span class="theme-card-name">${th.name}</span>
                      <span class="theme-card-tag">${th.tag}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- TAB 2: LANGUAGE -->
            <div class="discord-tab-content" id="tab-language" style="display:${initialTab === 'language' ? 'block' : 'none'}">
              <h2 style="font-size:18px;font-weight:700;color:var(--text-primary);margin:0 0 6px">${t.language}</h2>
              <p style="font-size:12px;color:var(--text-secondary);margin:0 0 20px">Selecciona el idioma del programa. El cambio se aplica en tiempo real y queda guardado permanentemente.</p>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:560px" id="language-options-grid">
                ${LANGUAGES.map(lang => `
                  <label class="lang-option-card" style="display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--blender-dark-850);border:1px solid ${lang.code === currentLang ? '#ea7600' : 'var(--blender-border-light)'};border-radius:6px;cursor:pointer;transition:border-color 0.15s">
                    <input type="radio" name="program-lang" value="${lang.code}" ${lang.code === currentLang ? 'checked' : ''} style="accent-color:var(--blender-orange)">
                    <span style="font-size:18px">${lang.flag}</span>
                    <span style="font-size:12.5px;font-weight:600;color:var(--text-primary)">${lang.name}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- TAB 3: SHORTCUTS -->
            <div class="discord-tab-content" id="tab-shortcuts" style="display:${initialTab === 'shortcuts' ? 'block' : 'none'}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-right:108px">
                <h2 style="font-size:18px;font-weight:700;color:var(--text-primary);margin:0">${t.shortcuts}</h2>
                <button class="hub-section-action-btn" id="btn-reset-shortcuts" style="font-size:11px;padding:5px 12px;border-color:#64748b;color:#94a3b8;margin-right:16px">
                  Restablecer Predeterminados
                </button>
              </div>
              <p style="font-size:12px;color:var(--text-secondary);margin:0 0 16px">Haz clic en «Cambiar» y presiona la combinación deseada. Si una tecla ya está en uso, se revierte automáticamente y te avisa del conflicto.</p>

              <div id="shortcuts-conflict-banner" style="display:none;background:#450a0a;border:1px solid #dc2626;color:#fca5a5;padding:10px 14px;border-radius:6px;font-size:12px;margin-bottom:14px;font-weight:600"></div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;max-height:54vh;overflow-y:auto;padding-right:6px" id="shortcuts-table-container">
                ${Object.values(currentShortcuts).map(sc => `
                  <div class="shortcut-row-item" data-action-id="${sc.id}" style="padding:10px 14px;background:var(--blender-dark-850);border:1px solid var(--blender-border-light);border-radius:6px;font-size:12px;display:flex;align-items:center;justify-content:space-between">
                    <span style="color:var(--text-primary);font-weight:600">${sc.label}</span>
                    <div style="display:flex;align-items:center;gap:8px">
                      <kbd class="shortcut-kbd-pill" id="kbd-action-${sc.id}" style="background:#090d16;border:1px solid #334155;color:#38bdf8;padding:3px 8px;border-radius:4px;font-family:monospace;font-size:11px;font-weight:700">${sc.combo}</kbd>
                      <button class="hub-section-action-btn btn-reassign-shortcut" data-action-id="${sc.id}" style="font-size:10.5px;padding:3px 8px;border-color:var(--blender-orange);color:#ffaa55">Cambiar</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- TAB 4: SIMULATION -->
            <div class="discord-tab-content" id="tab-simulation" style="display:${initialTab === 'simulation' ? 'block' : 'none'}">
              <h2 style="font-size:18px;font-weight:700;color:var(--text-primary);margin:0 0 6px">${t.simulation}</h2>
              <p style="font-size:12px;color:var(--text-secondary);margin:0 0 20px">Ajusta los parámetros visuales y de audio del simulador en tiempo real.</p>
              <div style="display:flex;flex-direction:column;gap:18px;max-width:520px">
                <div style="display:flex;flex-direction:column;gap:10px">
                  <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--text-secondary);cursor:pointer">
                    <input type="checkbox" id="cfg-show-port-labels" ${currentSettings.showPortLabels !== false ? 'checked' : ''} style="accent-color:var(--blender-orange)">
                    <span>Mostrar nombres de puertos en enlaces (Fa0/1, Gi0/0)</span>
                  </label>
                  <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--text-secondary);cursor:pointer">
                    <input type="checkbox" id="cfg-show-grid" ${currentSettings.showGrid !== false ? 'checked' : ''} style="accent-color:var(--blender-orange)">
                    <span>Mostrar cuadrícula métrica en el lienzo</span>
                  </label>
                  <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--text-secondary);cursor:pointer">
                    <input type="checkbox" id="cfg-audio-enabled" ${currentSettings.soundEnabled !== false ? 'checked' : ''} style="accent-color:var(--blender-orange)">
                    <span>Efectos de sonido WebAudio al conectar interfaces y enviar pings</span>
                  </label>
                </div>

                <div>
                  <label style="font-size:12px;font-weight:700;color:var(--text-primary);display:block;margin-bottom:6px">Velocidad del Reloj de Simulación:</label>
                  <select class="auth-input" id="cfg-sim-speed" style="width:100%;background:var(--blender-dark-850);color:var(--text-primary);border:1px solid var(--blender-border-light);padding:8px 12px;border-radius:4px">
                    <option value="0.5" ${currentSettings.simSpeed === 0.5 ? 'selected' : ''}>0.5x (Cámara lenta didáctica)</option>
                    <option value="1.0" ${!currentSettings.simSpeed || currentSettings.simSpeed === 1.0 ? 'selected' : ''}>1.0x (Tiempo Real estándar)</option>
                    <option value="2.0" ${currentSettings.simSpeed === 2.0 ? 'selected' : ''}>2.0x (Rápido)</option>
                    <option value="4.0" ${currentSettings.simSpeed === 4.0 ? 'selected' : ''}>4.0x (Ultra rápido)</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- TAB 5: ACCOUNT & GOOGLE OAUTH -->
            <div class="discord-tab-content" id="tab-account" style="display:${initialTab === 'account' ? 'block' : 'none'}">
              <h2 style="font-size:18px;font-weight:700;color:var(--text-primary);margin:0 0 6px">${t.account}</h2>
              <p style="font-size:12px;color:var(--text-secondary);margin:0 0 20px">Estado de la estación actual y credenciales de Google OAuth 2.0.</p>
              <div style="display:flex;flex-direction:column;gap:16px;max-width:500px">
                <div style="padding:14px;background:var(--blender-dark-850);border-radius:6px;border:1px solid var(--blender-border-light)">
                  <div style="font-size:11px;color:var(--text-secondary)">Sesión Activa:</div>
                  <div style="font-size:14px;font-weight:700;color:var(--text-primary);margin:2px 0">${this.currentUser ? this.escapeHtml(this.currentUser.fullName || this.currentUser.username) : 'Sin sesión iniciada'}</div>
                  <div style="font-size:11px;color:var(--blender-orange)">${this.currentUser ? (this.currentUser.isLanMode ? (this.isThisStationPermanentMaster() ? '★ Puesto MÁSTER Permanente en Red LAN' : 'Modo Red Local LAN (Estación de Alumno)') : (this.currentUser.isGuest ? 'Modo Invitado (Sesión temporal local)' : 'Cuenta Online (@' + this.escapeHtml(this.currentUser.username) + ')')) : 'Modo Desconectado'}</div>
                  <div style="font-size:10.5px;color:#64748b;margin-top:4px;font-family:monospace">ID de Instalación: ${this.getStationId()}</div>
                </div>

                <div>
                  <label style="font-size:12px;font-weight:700;color:var(--text-primary);display:block;margin-bottom:6px">Google OAuth 2.0 Web Client ID Oficial:</label>
                  <input type="text" id="cfg-google-client-id" value="${this.escapeHtml(this.getGoogleClientId())}" placeholder="ej: 123456789-abcdef.apps.googleusercontent.com" style="width:100%;background:var(--blender-dark-850);color:var(--text-primary);border:1px solid var(--blender-border-light);padding:8px 12px;border-radius:4px;font-family:monospace;font-size:11.5px">
                  <span style="font-size:10.5px;color:var(--text-secondary);display:block;margin-top:4px">Al vincular tu Client ID de Google Cloud Console, el botón «Continuar con Google» autentica directamente contra accounts.google.com.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      const navButtons = modal.querySelectorAll('.discord-nav-btn');
      const tabContents = modal.querySelectorAll('.discord-tab-content');
      navButtons.forEach(btn => {
        btn.onclick = () => {
          navButtons.forEach(b => b.classList.remove('active'));
          tabContents.forEach(tc => { tc.style.display = 'none'; });
          btn.classList.add('active');
          const target = modal.querySelector('#tab-' + btn.dataset.tab);
          if (target) target.style.display = 'block';
        };
      });

      modal.querySelectorAll('.theme-card').forEach(card => {
        card.onclick = () => {
          modal.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
          card.classList.add('active');
          this.applyTheme(card.dataset.themeId);
          if (card.dataset.themeId === 'custom') window.themeManager?.openCustomThemeModal?.();
        };
      });
      modal.querySelector('#btn-settings-open-custom')?.addEventListener('click', () => {
        window.themeManager?.openCustomThemeModal?.();
      });

      modal.querySelectorAll('input[name="program-lang"]').forEach(radio => {
        radio.onchange = () => {
          this.setLanguage(radio.value);
          this.showProgramSettingsModal('language');
          window.app?._showToast(`Idioma del programa actualizado y guardado (${radio.value.toUpperCase()}).`, 'success');
        };
      });

      modal.querySelector('#btn-reset-shortcuts').onclick = () => {
        this.resetDefaultShortcuts();
        const scs = this.getCustomShortcuts();
        for (const id in scs) {
          const kbd = modal.querySelector('#kbd-action-' + id);
          if (kbd) {
            kbd.innerText = scs[id].combo;
            kbd.style.borderColor = '#334155';
          }
        }
        const banner = modal.querySelector('#shortcuts-conflict-banner');
        if (banner) banner.style.display = 'none';
        window.app?._showToast('Atajos de teclado restablecidos a sus valores originales.', 'info');
      };

      let activeListeningActionId = null;
      let listeningHandler = null;

      modal.querySelectorAll('.btn-reassign-shortcut').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const actionId = btn.dataset.actionId;
          const kbd = modal.querySelector('#kbd-action-' + actionId);
          const banner = modal.querySelector('#shortcuts-conflict-banner');
          if (banner) banner.style.display = 'none';

          if (activeListeningActionId && listeningHandler) {
            window.removeEventListener('keydown', listeningHandler, true);
          }

          activeListeningActionId = actionId;
          btn.innerText = 'Presiona teclas...';
          btn.style.borderColor = '#38bdf8';
          btn.style.color = '#38bdf8';
          if (kbd) {
            kbd.style.borderColor = '#38bdf8';
            kbd.innerText = '...';
          }

          listeningHandler = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(ev.key)) return;

            const parts = [];
            if (ev.ctrlKey || ev.metaKey) parts.push('Ctrl');
            if (ev.altKey) parts.push('Alt');
            if (ev.shiftKey) parts.push('Shift');

            let keyName = ev.key;
            if (keyName === ' ') keyName = 'Space';
            else if (keyName.length === 1) keyName = keyName.toUpperCase();
            parts.push(keyName);

            const comboStr = parts.join('+');
            const result = this.setCustomShortcut(actionId, comboStr);

            window.removeEventListener('keydown', listeningHandler, true);
            listeningHandler = null;
            activeListeningActionId = null;

            btn.innerText = 'Cambiar';
            btn.style.borderColor = 'var(--blender-orange)';
            btn.style.color = '#ffaa55';

            if (result.conflict) {
              if (kbd) {
                kbd.innerText = result.oldCombo;
                kbd.style.borderColor = '#ef4444';
              }
              if (banner) {
                banner.innerText = `⚠️ Conflicto detectado: «${comboStr}» ya está asignado a «${result.conflictWith}». Se conservó «${result.oldCombo}».`;
                banner.style.display = 'block';
              }
              window.jaspeModal.alert(`El atajo "${comboStr}" ya está asignado a la función "${result.conflictWith}". Se ha restaurado "${result.oldCombo}".`, 'Conflicto de Atajo');
            } else {
              if (kbd) {
                kbd.innerText = result.combo;
                kbd.style.borderColor = '#22c55e';
              }
              if (banner) banner.style.display = 'none';
              window.app?._showToast(`Atajo actualizado: ${result.combo}`, 'success');
            }
          };

          window.addEventListener('keydown', listeningHandler, { capture: true, once: false });
        };
      });

      const closeSettings = () => {
        if (listeningHandler) {
          window.removeEventListener('keydown', listeningHandler, true);
          listeningHandler = null;
        }
        const soundEnabled = modal.querySelector('#cfg-audio-enabled')?.checked ?? true;
        const showPortLabels = modal.querySelector('#cfg-show-port-labels')?.checked ?? true;
        const showGrid = modal.querySelector('#cfg-show-grid')?.checked ?? true;
        const simSpeed = parseFloat(modal.querySelector('#cfg-sim-speed')?.value) || 1.0;
        const googleClientId = modal.querySelector('#cfg-google-client-id')?.value.trim() ?? '';

        this.saveProgramSettings({ soundEnabled, showPortLabels, showGrid, simSpeed, googleClientId });
        this.initGoogleIdentityServices();

        if (window.app) {
          if (window.app.canvasRenderer) {
            window.app.canvasRenderer.showPortLabels = showPortLabels;
            window.app.canvasRenderer.showGrid = showGrid;
            window.app.canvasRenderer.render();
          }
          if (window.app.engine) {
            window.app.engine.simSpeed = simSpeed;
          }
          if (window.app.soundEngine) {
            window.app.soundEngine.enabled = soundEnabled;
          }
        }
        modal.style.display = 'none';
      };

      modal.querySelector('#btn-discord-settings-close').onclick = closeSettings;
      const escHandler = (e) => {
        if (e.key === 'Escape' && !activeListeningActionId && modal.style.display === 'flex') {
          closeSettings();
          document.removeEventListener('keydown', escHandler);
        }
      };
      document.addEventListener('keydown', escHandler);
    }

    /* ------------------------------------------------------------------------
       10. PROFILE SETTINGS MODAL (FOR REGISTERED ACCOUNTS)
       ------------------------------------------------------------------------ */
    showProfileSettingsModal() {
      if (!this.currentUser || this.currentUser.isGuest || this.currentUser.isLanMode) return;
      const u = this.currentUser;

      let modal = document.getElementById('modal-profile-settings');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-profile-settings';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      if (window.collaborationEngine && typeof window.collaborationEngine.reconnectForCurrentMode === 'function') {
        window.collaborationEngine.reconnectForCurrentMode(true);
      }

      const isCustomPhoto = u.avatar && (u.avatar.startsWith('data:image') || u.avatar.startsWith('http'));
      let selectedAv = u.avatar || 'avatar-1';

      const avatarPresetsHtml = PRESET_AVATARS.map(av => `
        <button type="button" class="avatar-preset-btn ${!isCustomPhoto && av.id === selectedAv ? 'selected' : ''}" data-avatar-id="${av.id}" title="${av.label}">
          ${av.icon}
        </button>
      `).join('');

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:540px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Editar Mi Perfil de Usuario</h3>
            <button class="suite-modal-close" id="btn-close-profile-modal">×</button>
          </div>
          <div class="suite-modal-body">
            <div style="display:flex;align-items:center;gap:18px;padding:14px;background:var(--blender-dark-850,#181818);border-radius:8px;border:1px solid var(--blender-border-light,#333)">
              <div id="profile-photo-preview-circle" style="width:68px;height:68px;border-radius:50%;border:2px solid var(--blender-orange);display:flex;align-items:center;justify-content:center;background:var(--blender-dark-700,#242424);overflow:hidden;flex-shrink:0">
                ${isCustomPhoto ? `<img src="${selectedAv}" alt="Avatar" style="width:100%;height:100%;object-fit:cover">` : (PRESET_AVATARS.find(a => a.id === selectedAv) || PRESET_AVATARS[0]).icon}
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;flex:1">
                <span style="font-size:12.5px;font-weight:700;color:var(--text-primary,#ffffff)">Foto de Perfil Personalizada</span>
                <div style="display:flex;gap:8px">
                  <input type="file" id="input-profile-photo-file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none">
                  <button type="button" class="hub-btn-open-proj" id="btn-trigger-upload-photo" style="font-size:11px;padding:6px 12px">📁 Subir Imagen</button>
                  <button type="button" class="hub-section-action-btn" id="btn-reset-avatar-photo" style="font-size:11px;color:#ef4444;border-color:#5c1d1d">✕ Quitar Foto</button>
                </div>
              </div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Avatares Predeterminados</label>
              <div class="avatar-presets-grid" style="display:flex;gap:8px;flex-wrap:wrap">${avatarPresetsHtml}</div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Nombre Completo</label>
              <input type="text" class="auth-input" id="profile-edit-name" value="${this.escapeHtml(u.fullName || '')}">
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <div class="auth-form-group">
                <label class="auth-label">Nombre de Usuario (@)</label>
                <input type="text" class="auth-input" id="profile-edit-user" value="@${this.escapeHtml(u.username || '')}">
              </div>
              <div class="auth-form-group">
                <label class="auth-label">Fecha de Nacimiento</label>
                <input type="date" class="auth-input" id="profile-edit-birthdate" value="${u.birthdate || ''}">
              </div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Rol en la Plataforma</label>
              <select class="auth-input" id="profile-edit-role">
                <option value="estudiante" ${u.role === 'estudiante' ? 'selected' : ''}>Estudiante</option>
                <option value="docente" ${u.role === 'docente' ? 'selected' : ''}>Docente / Profesor</option>
                <option value="profesional" ${u.role === 'profesional' ? 'selected' : ''}>Usuario Particular</option>
              </select>
            </div>
          </div>
          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-cancel-profile">Cancelar</button>
            <button class="hub-btn-open-proj" id="btn-save-profile">Guardar Cambios</button>
          </div>
        </div>
      `;

      const previewCircle = modal.querySelector('#profile-photo-preview-circle');
      const fileInput = modal.querySelector('#input-profile-photo-file');
      modal.querySelector('#btn-trigger-upload-photo').onclick = () => fileInput.click();

      fileInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            selectedAv = ev.target.result;
            previewCircle.innerHTML = `<img src="${selectedAv}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
            modal.querySelectorAll('.avatar-preset-btn').forEach(btn => btn.classList.remove('selected'));
          };
          reader.readAsDataURL(file);
        }
      };

      modal.querySelector('#btn-reset-avatar-photo').onclick = () => {
        selectedAv = 'avatar-1';
        previewCircle.innerHTML = PRESET_AVATARS[0].icon;
        modal.querySelectorAll('.avatar-preset-btn').forEach(btn => {
          btn.classList.toggle('selected', btn.dataset.avatarId === 'avatar-1');
        });
      };

      modal.querySelectorAll('.avatar-preset-btn').forEach(b => {
        b.onclick = () => {
          modal.querySelectorAll('.avatar-preset-btn').forEach(btn => btn.classList.remove('selected'));
          b.classList.add('selected');
          selectedAv = b.dataset.avatarId;
          const preset = PRESET_AVATARS.find(a => a.id === selectedAv) || PRESET_AVATARS[0];
          previewCircle.innerHTML = preset.icon;
        };
      });

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-profile-modal').onclick = close;
      modal.querySelector('#btn-cancel-profile').onclick = close;

      modal.querySelector('#btn-save-profile').onclick = async () => {
        const oldUsername = u.username;
        const name = modal.querySelector('#profile-edit-name').value.trim() || u.fullName;
        const cleanNewUser = modal.querySelector('#profile-edit-user').value.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '') || oldUsername;
        const birthdate = modal.querySelector('#profile-edit-birthdate').value;
        const role = modal.querySelector('#profile-edit-role').value;

        try {
          const resp = await fetch(`${this.getApiBase()}/api/auth/profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              oldUsername,
              username: cleanNewUser,
              email: u.email || '',
              fullName: name,
              birthdate,
              role,
              avatar: selectedAv,
              theme: window.themeManager?.currentThemeId || localStorage.getItem(THEME_KEY) || 'latia-dark',
              customThemeColors: window.themeManager?.customColors || null
            })
          });
          if (resp.status === 409) {
            window.app?._showToast(`El usuario @${cleanNewUser} ya está ocupado por otra cuenta.`, 'warning');
            return;
          }
        } catch (e) { }

        this.usersDb = this.loadUsersDb();
        const existingRec = this.usersDb[oldUsername] || Object.assign({}, this.currentUser);
        existingRec.fullName = name;
        existingRec.username = cleanNewUser;
        existingRec.birthdate = birthdate;
        existingRec.role = role;
        existingRec.avatar = selectedAv;
        existingRec.theme = window.themeManager?.currentThemeId || localStorage.getItem(THEME_KEY) || 'latia-dark';
        if (cleanNewUser !== oldUsername) {
          delete this.usersDb[oldUsername];
        }
        this.usersDb[cleanNewUser] = existingRec;
        this.saveUsersDb(this.usersDb);

        this.saveSession(Object.assign({}, this.currentUser, {
          fullName: name,
          username: cleanNewUser,
          birthdate,
          role,
          avatar: selectedAv,
          theme: existingRec.theme
        }));

        this.syncRoleMenuVisibility();
        this.notify('profileUpdate', this.currentUser);
        this.renderHeaderWidget();
        if (window.homeHub) window.homeHub.render();
        window.app?._showToast('Perfil actualizado correctamente.', 'success');
        close();
      };
    }

    getProgramSettings() {
      try {
        const raw = localStorage.getItem(PREFS_KEY);
        return raw ? JSON.parse(raw) : { soundEnabled: true, showPortLabels: true, showGrid: true, simSpeed: 1.0, googleClientId: '' };
      } catch (e) {
        return { soundEnabled: true, showPortLabels: true, showGrid: true, simSpeed: 1.0, googleClientId: '' };
      }
    }

    saveProgramSettings(settings) {
      try {
        const current = this.getProgramSettings();
        const updated = Object.assign({}, current, settings);
        localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
      } catch (e) { }
    }

    escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  }

  window.AuthManager = AuthManager;
  window.authManager = new AuthManager();
})(window);
