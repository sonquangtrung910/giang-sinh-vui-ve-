import { ChristmasTreeScene } from './scene.js';
import { AudioEngine } from './audio.js';
import { CustomizerController } from './customizer.js';

const CATEGORY_LABELS = {
  star: 'Ngôi sao đỉnh thông',
  redBauble: 'Quả châu đỏ',
  goldBauble: 'Quả châu vàng',
  heart: 'Trái tim Giáng sinh',
  bell: 'Chuông vàng',
  snowflake: 'Bông tuyết pha lê',
};

class ChristmasTreeApp {
  constructor() {
    this.config = null;
    this.visitedIds = new Set();
    this.activeMemoryIndex = -1;
    this.typewriterTimer = null;

    // Elements
    this.canvas = document.getElementById('tree-canvas');
    this.welcomeOverlay = document.getElementById('welcome-overlay');
    this.welcomeNames = document.getElementById('welcome-names');
    this.welcomeHeadline = document.getElementById('welcome-headline');
    this.welcomeSubtitle = document.getElementById('welcome-subtitle');
    this.welcomeEnterBtn = document.getElementById('welcome-enter-btn');

    this.hud = document.getElementById('hud');
    this.hudSiteTitle = document.getElementById('hud-site-title');
    this.memoryProgressEl = document.getElementById('memory-progress');
    this.floatingQuoteEl = document.getElementById('floating-quote');
    this.signpostHudEl = document.getElementById('signpost-hud');
    this.treeHintEl = document.getElementById('tree-hint');

    this.openLetterBtn = document.getElementById('open-letter-btn');
    this.musicToggleBtn = document.getElementById('music-toggle-btn');
    this.musicBtnLabel = document.getElementById('music-btn-label');
    this.changeMusicBtn = document.getElementById('change-music-btn');
    this.resetViewBtn = document.getElementById('reset-view-btn');
    this.openCustomizerBtn = document.getElementById('open-customizer-btn');

    this.hoverTooltip = document.getElementById('hover-tooltip');
    this.hoverTooltipTitle = document.getElementById('hover-tooltip-title');
    this.hoverTooltipSubtitle = document.getElementById('hover-tooltip-subtitle');

    // Memory Modal
    this.memoryModal = document.getElementById('memory-modal');
    this.memoryCard = document.getElementById('memory-modal-card');
    this.memoryBadge = document.getElementById('memory-modal-badge');
    this.memoryDate = document.getElementById('memory-modal-date');
    this.memoryTitle = document.getElementById('memory-modal-title');
    this.memorySubtitle = document.getElementById('memory-modal-subtitle');
    this.memoryMessage = document.getElementById('memory-modal-message');
    this.memoryPrevBtn = document.getElementById('memory-modal-prev-btn');
    this.memoryNextBtn = document.getElementById('memory-modal-next-btn');
    this.memoryCloseBtn = document.getElementById('memory-modal-close-btn');

    // Letter Modal
    this.letterModal = document.getElementById('letter-modal');
    this.letterEnvelopeLabel = document.getElementById('letter-envelope-label');
    this.letterDate = document.getElementById('letter-date');
    this.letterTitle = document.getElementById('letter-title');
    this.letterSalutation = document.getElementById('letter-salutation');
    this.letterBody = document.getElementById('letter-body');
    this.letterClosing = document.getElementById('letter-closing');
    this.letterSignature = document.getElementById('letter-signature');
    this.letterSkipBtn = document.getElementById('letter-skip-btn');
    this.letterReplayBtn = document.getElementById('letter-replay-btn');
    this.letterCloseBtn = document.getElementById('letter-close-btn');

    // Engines
    this.scene = new ChristmasTreeScene(this.canvas, {
      onHoverItem: (entry, x, y) => this._handleHover(entry, x, y),
      onSelectItem: (id) => this.selectItemById(id),
    });

    this.audio = new AudioEngine(
      document.getElementById('custom-audio-player'),
      (state) => this._syncMusicButton(state)
    );

    this.customizer = new CustomizerController(
      (updatedCfg) => this.applyConfig(updatedCfg),
      () => this.scene.setModalOpen(false),
      this.audio
    );

    this._bindUI();
    this._installDebugHook();
  }

  _normalizeStaticUrls(cfg) {
    if (!cfg || typeof cfg !== 'object') return cfg;
    const fixUrl = (u) => (typeof u === 'string' && u.startsWith('/uploads/') ? `.${u}` : u);
    if (cfg.customBackgroundUrl) {
      cfg.customBackgroundUrl = fixUrl(cfg.customBackgroundUrl);
    }
    if (cfg.music && cfg.music.customAudioUrl) {
      cfg.music.customAudioUrl = fixUrl(cfg.music.customAudioUrl);
    }
    return cfg;
  }

  async init() {
    try {
      let cfg = null;
      try {
        const savedRaw = window.localStorage.getItem('our_christmas_tree_config_v1');
        if (savedRaw) cfg = JSON.parse(savedRaw);
      } catch {
        cfg = null;
      }

      if (!cfg) {
        let res = await fetch('./data/config.json', { cache: 'no-store' });
        if (!res.ok) {
          res = await fetch('./data/default_config.json', { cache: 'no-store' });
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        cfg = await res.json();
      }

      cfg = this._normalizeStaticUrls(cfg);
      this.applyConfig(cfg);
      this.customizer.populate(cfg);
    } catch {
      this.welcomeSubtitle.textContent = 'Đang tải cấu hình món quà...';
    }
  }

  applyConfig(cfg) {
    this.config = cfg;
    document.title = cfg.siteTitle || 'Our Christmas Tree ♡';

    // Welcome gate text
    const sender = cfg.senderName || 'Anh';
    const recipient = cfg.recipientName || 'Em yêu';
    this.welcomeNames.textContent = `${sender}  ♡  ${recipient}`;
    this.welcomeHeadline.textContent = cfg.welcomeHeadline || 'Merry Christmas';
    this.welcomeSubtitle.textContent = cfg.welcomeSubtitle || '';
    this.welcomeEnterBtn.textContent = cfg.welcomeButtonText || 'Mở món quà của anh';

    // HUD text
    this.hudSiteTitle.textContent = cfg.siteTitle || 'Our Christmas Tree ♡';
    this.floatingQuoteEl.textContent = cfg.floatingQuote || '';
    this.signpostHudEl.textContent = cfg.signpostText || '';
    this.treeHintEl.textContent = cfg.treeSectionHint || '';

    const activeIds = new Set(this._getOrderedMemoryItems().map((entry) => entry.item.id));
    for (const id of this.visitedIds) {
      if (!activeIds.has(id)) {
        this.visitedIds.delete(id);
      }
    }
    this._updateProgressText();

    // Update 3D Scene & Audio
    this.scene.applyConfig(cfg);
    this.audio.applyConfig(cfg.music);
  }

  _bindUI() {
    this.welcomeEnterBtn.addEventListener('click', () => {
      this.audio.unlockAndMaybeStart();
      this.scene.transitionToPrimary(1100);

      this.hud.hidden = false;
      this.hud.setAttribute('aria-hidden', 'false');

      this.welcomeOverlay.classList.add('is-fading');
      window.setTimeout(() => {
        this.welcomeOverlay.hidden = true;
        this.welcomeOverlay.style.display = 'none';
        this.welcomeOverlay.setAttribute('aria-hidden', 'true');
      }, 700);
    });

    this.openLetterBtn.addEventListener('click', () => this.openLetterModal());
    this.musicToggleBtn.addEventListener('click', () => this.audio.toggle());
    if (this.changeMusicBtn) {
      this.changeMusicBtn.addEventListener('click', () => {
        this.customizer.populate(this.config);
        this.customizer.open('music');
        this.scene.setModalOpen(true);
      });
    }
    this.resetViewBtn.addEventListener('click', () => this.scene.resetCamera(750));
    this.openCustomizerBtn.addEventListener('click', () => {
      this.customizer.populate(this.config);
      this.customizer.open();
      this.scene.setModalOpen(true);
    });

    // Memory modal events
    this.memoryCloseBtn.addEventListener('click', () => this.closeMemoryModal());
    this.memoryModal.addEventListener('click', (e) => {
      if (e.target === this.memoryModal) this.closeMemoryModal();
    });
    this.memoryPrevBtn.addEventListener('click', () => this._stepMemory(-1));
    this.memoryNextBtn.addEventListener('click', () => this._stepMemory(1));

    // Letter modal events
    this.letterCloseBtn.addEventListener('click', () => this.closeLetterModal());
    this.letterModal.addEventListener('click', (e) => {
      if (e.target === this.letterModal) this.closeLetterModal();
    });
    this.letterSkipBtn.addEventListener('click', () => this._skipTypewriter());
    this.letterReplayBtn.addEventListener('click', () => this._startTypewriter());

    // Escape closes active modal/drawer
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!this.memoryModal.hidden) this.closeMemoryModal();
      else if (!this.letterModal.hidden) this.closeLetterModal();
      else if (!this.customizer.drawer.hidden) this.customizer.close();
    });
  }

  _syncMusicButton(state) {
    this.musicToggleBtn.setAttribute('data-music-playing', String(Boolean(state.playing)));
    this.musicToggleBtn.setAttribute('data-music-mode', state.mode || 'builtin');
    this.musicBtnLabel.textContent = state.trackTitle || 'Silent Night';
  }

  _handleHover(entry, clientX, clientY) {
    if (!entry || !this.memoryModal.hidden || !this.letterModal.hidden || !this.welcomeOverlay.hidden) {
      this.hoverTooltip.hidden = true;
      return;
    }

    if (entry.type === 'letter') {
      this.hoverTooltipTitle.textContent = entry.data?.envelopeLabel || 'Thư Giáng sinh';
      this.hoverTooltipSubtitle.textContent = entry.data?.title || 'Nhấn để mở thư';
    } else if (entry.type === 'gift') {
      this.hoverTooltipTitle.textContent = entry.data?.title || entry.data?.label || 'Hộp quà';
      this.hoverTooltipSubtitle.textContent = entry.data?.memoryTag || entry.data?.label || '';
    } else {
      this.hoverTooltipTitle.textContent = entry.data?.title || '';
      this.hoverTooltipSubtitle.textContent = entry.data?.subtitle || '';
    }

    const left = Math.min(window.innerWidth - 270, Math.max(12, clientX + 12));
    const top = Math.min(window.innerHeight - 60, Math.max(40, clientY));
    this.hoverTooltip.style.left = `${left}px`;
    this.hoverTooltip.style.top = `${top}px`;
    this.hoverTooltip.hidden = false;
  }

  _getOrderedMemoryItems() {
    if (!this.config) return [];
    const items = [];
    if (this.config.star) items.push({ kind: 'star', item: this.config.star });
    for (const orn of this.config.ornaments || []) {
      items.push({ kind: 'ornament', item: orn });
    }
    for (const gift of this.config.gifts || []) {
      items.push({ kind: 'gift', item: gift });
    }
    return items;
  }

  selectItemById(id) {
    if (!this.config) return;
    if (id === '__love_letter__' || id === 'love-letter') {
      this.openLetterModal();
      return;
    }

    const items = this._getOrderedMemoryItems();
    const idx = items.findIndex((entry) => entry.item.id === id);
    if (idx >= 0) {
      this._openMemoryAtIndex(idx);
    }
  }

  _openMemoryAtIndex(index) {
    const items = this._getOrderedMemoryItems();
    if (!items.length) return;
    const safeIdx = ((index % items.length) + items.length) % items.length;
    this.activeMemoryIndex = safeIdx;

    const { kind, item } = items[safeIdx];
    this.visitedIds.add(item.id);
    this._updateProgressText();

    this.hoverTooltip.hidden = true;
    this.scene.triggerSelectionVisual(item.id);
    this.scene.setModalOpen(true);

    const theme = kind === 'gift' ? (item.boxTheme || 'wine') : (item.theme || 'cream');
    this.memoryCard.className = `memory-card theme-${theme}`;

    if (kind === 'gift') {
      this.memoryBadge.textContent = item.label || 'Hộp quà';
      this.memorySubtitle.textContent = item.memoryTag || '';
    } else {
      this.memoryBadge.textContent = CATEGORY_LABELS[item.category] || 'Kỷ niệm';
      this.memorySubtitle.textContent = item.subtitle || '';
    }

    this.memoryTitle.textContent = item.title || '';
    this.memoryMessage.textContent = item.message || '';

    const dateStr = (item.dateLabel || '').trim();
    if (dateStr) {
      this.memoryDate.textContent = dateStr;
      this.memoryDate.hidden = false;
    } else {
      this.memoryDate.textContent = '';
      this.memoryDate.hidden = true;
    }

    this.memoryModal.hidden = false;
    this.memoryModal.setAttribute('aria-hidden', 'false');
  }

  _stepMemory(delta) {
    if (this.activeMemoryIndex < 0) return;
    this._openMemoryAtIndex(this.activeMemoryIndex + delta);
  }

  closeMemoryModal() {
    this.memoryModal.hidden = true;
    this.memoryModal.setAttribute('aria-hidden', 'true');
    this.scene.setModalOpen(false);
  }

  openLetterModal() {
    if (!this.config?.loveLetter) return;
    const letter = this.config.loveLetter;

    this.hoverTooltip.hidden = true;
    this.scene.setModalOpen(true);

    this.letterEnvelopeLabel.textContent = letter.envelopeLabel || 'For you ♡';
    this.letterTitle.textContent = letter.title || '';
    this.letterSalutation.textContent = letter.salutation || '';
    this.letterClosing.textContent = letter.closing || '';
    this.letterSignature.textContent = letter.signature || '';

    const dateStr = (letter.dateLabel || '').trim();
    if (dateStr) {
      this.letterDate.textContent = dateStr;
      this.letterDate.hidden = false;
    } else {
      this.letterDate.textContent = '';
      this.letterDate.hidden = true;
    }

    this.letterModal.hidden = false;
    this.letterModal.setAttribute('aria-hidden', 'false');
    this._startTypewriter();
  }

  _clearTypewriter() {
    if (this.typewriterTimer !== null) {
      window.clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
  }

  _startTypewriter() {
    this._clearTypewriter();
    const paragraphs = this.config?.loveLetter?.paragraphs || [];
    const speedMs = Math.min(200, Math.max(5, Number(this.config?.loveLetter?.typewriterSpeedMs ?? 22)));

    this.letterBody.textContent = '';
    if (!paragraphs.length) return;

    let pIdx = 0;
    let cIdx = 0;
    let activeP = document.createElement('p');
    this.letterBody.appendChild(activeP);

    this.typewriterTimer = window.setInterval(() => {
      if (pIdx >= paragraphs.length) {
        this._clearTypewriter();
        return;
      }

      const targetText = paragraphs[pIdx];
      if (cIdx < targetText.length) {
        cIdx += 1;
        activeP.textContent = targetText.slice(0, cIdx);
      } else {
        pIdx += 1;
        cIdx = 0;
        if (pIdx < paragraphs.length) {
          activeP = document.createElement('p');
          this.letterBody.appendChild(activeP);
        } else {
          this._clearTypewriter();
        }
      }
    }, speedMs);
  }

  _skipTypewriter() {
    this._clearTypewriter();
    const paragraphs = this.config?.loveLetter?.paragraphs || [];
    this.letterBody.textContent = '';
    for (const text of paragraphs) {
      const p = document.createElement('p');
      p.textContent = text;
      this.letterBody.appendChild(p);
    }
  }

  closeLetterModal() {
    this._clearTypewriter();
    this.letterModal.hidden = true;
    this.letterModal.setAttribute('aria-hidden', 'true');
    this.scene.setModalOpen(false);
  }

  _updateProgressText() {
    const total = this._getOrderedMemoryItems().length;
    this.memoryProgressEl.textContent = `Đã mở ${this.visitedIds.size}/${total} kỷ niệm`;
  }

  _installDebugHook() {
    window.__christmasTreeDebug = {
      getState: () => this.scene.getDebugState(),
      getScreenPosition: (id) => this.scene.getScreenPosition(id),
      setAutoOrbit: (enabled) => this.scene.setAutoOrbit(enabled),
      resetCameraInstant: () => this.scene.resetCameraInstant(),
      selectItemById: (id) => this.selectItemById(id),
    };
  }
}

const app = new ChristmasTreeApp();
app.init();
