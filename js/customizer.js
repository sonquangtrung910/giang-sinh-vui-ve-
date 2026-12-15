// Customization Drawer UI: form binding, media upload, PUT /api/config & POST /api/config/reset
import { BUILTIN_TRACKS } from './audio.js';

const DEFAULT_BUILTIN_TITLES = new Set(Object.values(BUILTIN_TRACKS).map((t) => t.title));

function el(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  return node;
}

function makeField(labelText, control) {
  const wrapper = el('label', 'form-field');
  const span = el('span');
  span.textContent = labelText;
  wrapper.append(span, control);
  return wrapper;
}

function makeSelect(options, value, fieldName) {
  const select = el('select', '', { 'data-field': fieldName });
  for (const [optVal, optLabel] of options) {
    const opt = el('option', '', { value: optVal });
    opt.textContent = optLabel;
    select.appendChild(opt);
  }
  select.value = value;
  return select;
}

export class CustomizerController {
  constructor(onConfigUpdated, onClose, audioEngine = null) {
    this.onConfigUpdated = onConfigUpdated;
    this.onClose = onClose;
    this.audioEngine = audioEngine;

    this.drawer = document.getElementById('customizer-drawer');
    this.drawerBody = this.drawer.querySelector('.drawer-body');
    this.closeBtn = document.getElementById('close-customizer-btn');
    this.saveBtn = document.getElementById('save-config-btn');
    this.resetBtn = document.getElementById('reset-config-btn');
    this.toastEl = document.getElementById('drawer-toast');

    this.tabButtons = Array.from(this.drawer.querySelectorAll('.drawer-tab'));
    this.tabPanels = {
      general: document.getElementById('panel-general'),
      tree: document.getElementById('panel-tree'),
      'gifts-letter': document.getElementById('panel-gifts-letter'),
      music: document.getElementById('panel-music'),
    };

    // General inputs
    this.inputSiteTitle = document.getElementById('input-site-title');
    this.inputRecipientName = document.getElementById('input-recipient-name');
    this.inputSenderName = document.getElementById('input-sender-name');
    this.inputWelcomeHeadline = document.getElementById('input-welcome-headline');
    this.inputWelcomeSubtitle = document.getElementById('input-welcome-subtitle');
    this.inputWelcomeButtonText = document.getElementById('input-welcome-button-text');
    this.inputTreeHint = document.getElementById('input-tree-hint');
    this.inputSignpostText = document.getElementById('input-signpost-text');
    this.inputFloatingQuote = document.getElementById('input-floating-quote');
    this.inputBgPreset = document.getElementById('input-background-preset');
    this.inputCustomBgUrl = document.getElementById('input-custom-bg-url');
    this.inputBgFile = document.getElementById('input-bg-file');
    this.clearBgBtn = document.getElementById('clear-bg-btn');
    this.bgUploadStatus = document.getElementById('bg-upload-status');

    // Star & ornaments
    this.inputStarTitle = document.getElementById('input-star-title');
    this.inputStarSubtitle = document.getElementById('input-star-subtitle');
    this.inputStarDate = document.getElementById('input-star-date');
    this.inputStarTheme = document.getElementById('input-star-theme');
    this.inputStarMessage = document.getElementById('input-star-message');
    this.ornamentListEl = document.getElementById('ornament-editor-list');
    this.ornamentCountLabel = document.getElementById('ornament-count-label');
    this.addOrnamentBtn = document.getElementById('add-ornament-btn');

    // Gifts & letter
    this.giftListEl = document.getElementById('gift-editor-list');
    this.giftCountLabel = document.getElementById('gift-count-label');
    this.addGiftBtn = document.getElementById('add-gift-btn');
    this.inputLetterEnvLabel = document.getElementById('input-letter-envelope-label');
    this.inputLetterDate = document.getElementById('input-letter-date');
    this.inputLetterTitle = document.getElementById('input-letter-title');
    this.inputLetterSalutation = document.getElementById('input-letter-salutation');
    this.inputLetterParagraphs = document.getElementById('input-letter-paragraphs');
    this.inputLetterClosing = document.getElementById('input-letter-closing');
    this.inputLetterSignature = document.getElementById('input-letter-signature');
    this.inputLetterSpeed = document.getElementById('input-letter-speed');

    // Music
    this.inputBuiltInTrack = document.getElementById('input-builtin-track');
    this.inputTrackTitle = document.getElementById('input-track-title');
    this.inputMusicEnabled = document.getElementById('input-music-enabled');
    this.inputCustomAudioUrl = document.getElementById('input-custom-audio-url');
    this.inputAudioFile = document.getElementById('input-audio-file');
    this.clearAudioBtn = document.getElementById('clear-audio-btn');
    this.audioUploadStatus = document.getElementById('audio-upload-status');
    this.musicPreviewName = document.getElementById('music-preview-name');
    this.previewMusicBtn = document.getElementById('preview-music-btn');
    this.inputMusicVolume = document.getElementById('input-music-volume');
    this.musicVolumeValue = document.getElementById('music-volume-value');

    this.currentConfig = null;
    this.pendingUploads = new Set();
    this.toastTimer = null;

    this._bindEvents();
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());

    for (const tabBtn of this.tabButtons) {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.getAttribute('data-tab');
        this.switchTab(target);
      });
    }

    this.clearBgBtn.addEventListener('click', () => {
      this.inputCustomBgUrl.value = '';
      this.bgUploadStatus.textContent = '';
    });

    this.clearAudioBtn.addEventListener('click', () => {
      this.inputCustomAudioUrl.value = '';
      this.audioUploadStatus.textContent = '';
      const trackKey = this.inputBuiltInTrack?.value || 'silent-night';
      const defaultTitle = BUILTIN_TRACKS[trackKey]?.title || 'Silent Night (Hộp nhạc Giáng sinh)';
      this.inputTrackTitle.value = defaultTitle;
      this._refreshMusicPreviewName();
    });

    if (this.inputBuiltInTrack) {
      this.inputBuiltInTrack.addEventListener('change', () => {
        const trackKey = this.inputBuiltInTrack.value;
        const trackInfo = BUILTIN_TRACKS[trackKey];
        // Switching built-in track clears custom URL so the selected built-in melody plays
        this.inputCustomAudioUrl.value = '';
        this.audioUploadStatus.textContent = '';
        if (trackInfo) {
          const curTitle = this.inputTrackTitle.value.trim();
          if (!curTitle || DEFAULT_BUILTIN_TITLES.has(curTitle)) {
            this.inputTrackTitle.value = trackInfo.title;
          }
        }
        this._refreshMusicPreviewName();
      });
    }

    if (this.inputTrackTitle) {
      this.inputTrackTitle.addEventListener('input', () => this._refreshMusicPreviewName());
    }

    if (this.inputCustomAudioUrl) {
      this.inputCustomAudioUrl.addEventListener('input', () => this._refreshMusicPreviewName());
    }

    if (this.previewMusicBtn) {
      this.previewMusicBtn.addEventListener('click', () => {
        if (!this.audioEngine) return;
        const previewCfg = {
          enabledByDefault: this.inputMusicEnabled.checked,
          builtInTrack: this.inputBuiltInTrack?.value || 'silent-night',
          customAudioUrl: this.inputCustomAudioUrl.value.trim(),
          trackTitle: this.inputTrackTitle.value.trim() || 'Silent Night (Hộp nhạc Giáng sinh)',
        };
        this.audioEngine.applyConfig(previewCfg);
        this.audioEngine.play();
        this._showToast(`Đang phát thử: ${previewCfg.trackTitle}`, false);
      });
    }

    if (this.inputMusicVolume) {
      this.inputMusicVolume.addEventListener('input', () => {
        const pct = Number(this.inputMusicVolume.value || 75);
        if (this.musicVolumeValue) this.musicVolumeValue.textContent = `${pct}%`;
        if (this.audioEngine) this.audioEngine.setVolume(pct / 100);
      });
    }

    this.inputBgFile.addEventListener('change', () => {
      const file = this.inputBgFile.files?.[0];
      if (file) {
        this._trackUpload(this._uploadMedia(file, 'background'));
      }
    });

    this.inputAudioFile.addEventListener('change', () => {
      const file = this.inputAudioFile.files?.[0];
      if (file) {
        this._trackUpload(this._uploadMedia(file, 'audio'));
      }
    });

    this.addOrnamentBtn.addEventListener('click', () => {
      const existingIds = new Set(this._collectExistingIds());
      let n = this.ornamentListEl.children.length + 1;
      while (existingIds.has(`ornament-${n}`)) n += 1;
      const newOrn = {
        id: `ornament-${n}`,
        category: 'redBauble',
        title: `Lời chúc mới ${n}`,
        subtitle: 'Kỷ niệm mới',
        message: 'Chúc em một mùa Giáng sinh thật ấm áp và hạnh phúc!',
        dateLabel: '',
        x: 50,
        y: 50,
        theme: 'cream',
      };
      this.ornamentListEl.appendChild(this._renderOrnamentCard(newOrn));
      this._updateCounts();
    });

    this.addGiftBtn.addEventListener('click', () => {
      const existingIds = new Set(this._collectExistingIds());
      let n = this.giftListEl.children.length + 1;
      while (existingIds.has(`gift-${n}`)) n += 1;
      const newGift = {
        id: `gift-${n}`,
        label: `Hộp quà 0${n}`,
        title: `Món quà bí mật ${n}`,
        memoryTag: 'Ghi chú đặc biệt',
        message: 'Một điều bất ngờ nhỏ anh dành riêng cho em!',
        boxTheme: 'wine',
      };
      this.giftListEl.appendChild(this._renderGiftCard(newGift));
      this._updateCounts();
    });

    this.saveBtn.addEventListener('click', () => this.save());
    this.resetBtn.addEventListener('click', () => this.reset());
  }

  _trackUpload(promise) {
    this.pendingUploads.add(promise);
    promise.finally(() => this.pendingUploads.delete(promise));
    return promise;
  }

  async _uploadMedia(file, kind) {
    const statusEl = kind === 'background' ? this.bgUploadStatus : this.audioUploadStatus;
    const urlInput = kind === 'background' ? this.inputCustomBgUrl : this.inputCustomAudioUrl;

    try {
      const objectUrl = URL.createObjectURL(file);
      urlInput.value = objectUrl;
      statusEl.textContent = `Đã chọn tệp cục bộ: ${file.name}`;
      if (kind === 'audio') {
        const rawName = (file.name || '').replace(/\.[^/.]+$/, '').trim();
        const curTitle = this.inputTrackTitle.value.trim();
        if (rawName && (!curTitle || DEFAULT_BUILTIN_TITLES.has(curTitle))) {
          this.inputTrackTitle.value = rawName;
        }
        this._refreshMusicPreviewName();
      }
    } catch (err) {
      statusEl.textContent = err.message || 'Không thể đọc tệp đã chọn.';
      this._showToast(statusEl.textContent, true);
    }
  }

  switchTab(tabKey) {
    for (const btn of this.tabButtons) {
      const isMatch = btn.getAttribute('data-tab') === tabKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    }
    for (const [key, panel] of Object.entries(this.tabPanels)) {
      const active = key === tabKey;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    }
    if (this.drawerBody) {
      this.drawerBody.scrollTop = 0;
    }
  }

  open(initialTab = null) {
    if (initialTab && this.tabPanels[initialTab]) {
      this.switchTab(initialTab);
    }
    this.drawer.hidden = false;
    this.drawer.setAttribute('aria-hidden', 'false');
    if (this.toastEl) this.toastEl.hidden = true;
  }

  close() {
    this.drawer.hidden = true;
    this.drawer.setAttribute('aria-hidden', 'true');
    if (typeof this.onClose === 'function') this.onClose();
  }

  populate(config) {
    this.currentConfig = structuredClone(config);

    // Tab 1: General
    this.inputSiteTitle.value = config.siteTitle || '';
    this.inputRecipientName.value = config.recipientName || '';
    this.inputSenderName.value = config.senderName || '';
    this.inputWelcomeHeadline.value = config.welcomeHeadline || '';
    this.inputWelcomeSubtitle.value = config.welcomeSubtitle || '';
    this.inputWelcomeButtonText.value = config.welcomeButtonText || '';
    this.inputTreeHint.value = config.treeSectionHint || '';
    this.inputSignpostText.value = config.signpostText || '';
    this.inputFloatingQuote.value = config.floatingQuote || '';
    this.inputBgPreset.value = config.backgroundPreset || 'midnight-emerald';
    this.inputCustomBgUrl.value = config.customBackgroundUrl || '';
    this.bgUploadStatus.textContent = '';

    // Tab 2: Star & Ornaments
    const star = config.star || {};
    this.inputStarTitle.value = star.title || '';
    this.inputStarSubtitle.value = star.subtitle || '';
    this.inputStarDate.value = star.dateLabel || '';
    this.inputStarTheme.value = star.theme || 'cream';
    this.inputStarMessage.value = star.message || '';

    this.ornamentListEl.textContent = '';
    for (const orn of config.ornaments || []) {
      this.ornamentListEl.appendChild(this._renderOrnamentCard(orn));
    }

    // Tab 3: Gifts & Love Letter
    this.giftListEl.textContent = '';
    for (const gift of config.gifts || []) {
      this.giftListEl.appendChild(this._renderGiftCard(gift));
    }

    const letter = config.loveLetter || {};
    this.inputLetterEnvLabel.value = letter.envelopeLabel || '';
    this.inputLetterDate.value = letter.dateLabel || '';
    this.inputLetterTitle.value = letter.title || '';
    this.inputLetterSalutation.value = letter.salutation || '';
    this.inputLetterParagraphs.value = (letter.paragraphs || []).join('\n\n');
    this.inputLetterClosing.value = letter.closing || '';
    this.inputLetterSignature.value = letter.signature || '';
    this.inputLetterSpeed.value = String(letter.typewriterSpeedMs ?? 22);

    // Tab 4: Music
    const music = config.music || {};
    if (this.inputBuiltInTrack) {
      const trackKey = music.builtInTrack || 'silent-night';
      this.inputBuiltInTrack.value = BUILTIN_TRACKS[trackKey] ? trackKey : 'silent-night';
    }
    this.inputTrackTitle.value = music.trackTitle || '';
    this.inputMusicEnabled.checked = music.enabledByDefault !== false;
    this.inputCustomAudioUrl.value = music.customAudioUrl || '';
    this.audioUploadStatus.textContent = '';
    this._refreshMusicPreviewName();

    this._updateCounts();
  }

  _refreshMusicPreviewName() {
    if (!this.musicPreviewName) return;
    const customUrl = this.inputCustomAudioUrl?.value.trim();
    const title = this.inputTrackTitle?.value.trim();
    const trackKey = this.inputBuiltInTrack?.value || 'silent-night';
    const fallback = BUILTIN_TRACKS[trackKey]?.title || 'Silent Night (Hộp nhạc Giáng sinh)';
    this.musicPreviewName.textContent = customUrl
      ? `${title || 'Nhạc tùy chỉnh'} (Tệp/URL riêng)`
      : title || fallback;
  }

  _renderOrnamentCard(orn) {
    const card = el('div', 'editor-card', { 'data-ornament-id': orn.id });

    const top = el('div', 'editor-card-top');
    const idBadge = el('span', 'editor-card-id');
    idBadge.textContent = `#${orn.id}`;
    const delBtn = el('button', 'btn-danger-small', {
      type: 'button',
      'data-action': 'delete-ornament',
    });
    delBtn.textContent = 'Xóa';
    delBtn.addEventListener('click', () => {
      card.remove();
      this._updateCounts();
    });
    top.append(idBadge, delBtn);

    const grid = el('div', 'form-grid');

    const row1 = el('div', 'form-row-2');
    const categorySel = makeSelect(
      [
        ['redBauble', 'Quả châu đỏ'],
        ['goldBauble', 'Quả châu vàng'],
        ['heart', 'Trái tim'],
        ['bell', 'Chuông vàng'],
        ['snowflake', 'Bông tuyết'],
      ],
      orn.category || 'redBauble',
      'category'
    );
    const themeSel = makeSelect(
      [
        ['cream', 'Cream'],
        ['emerald', 'Emerald'],
      ],
      orn.theme || 'cream',
      'theme'
    );
    row1.append(makeField('Loại đồ trang trí', categorySel), makeField('Giao diện thẻ', themeSel));

    const titleInp = el('input', '', { type: 'text', 'data-field': 'title' });
    titleInp.value = orn.title || '';

    const subInp = el('input', '', { type: 'text', 'data-field': 'subtitle' });
    subInp.value = orn.subtitle || '';

    const dateInp = el('input', '', { type: 'text', 'data-field': 'dateLabel' });
    dateInp.value = orn.dateLabel || '';

    const rowCoords = el('div', 'form-row-2');
    const xInp = el('input', '', { type: 'number', min: '0', max: '100', step: '0.5', 'data-field': 'x' });
    xInp.value = String(orn.x ?? 50);
    const yInp = el('input', '', { type: 'number', min: '0', max: '100', step: '0.5', 'data-field': 'y' });
    yInp.value = String(orn.y ?? 50);
    rowCoords.append(makeField('Vị trí X (0–100)', xInp), makeField('Vị trí Y (0–100)', yInp));

    const msgTa = el('textarea', '', { rows: '3', 'data-field': 'message' });
    msgTa.value = orn.message || '';

    grid.append(
      row1,
      makeField('Tiêu đề', titleInp),
      makeField('Phụ đề', subInp),
      makeField('Nhãn ngày (tùy chọn)', dateInp),
      rowCoords,
      makeField('Lời nhắn', msgTa)
    );

    card.append(top, grid);
    return card;
  }

  _renderGiftCard(gift) {
    const card = el('div', 'editor-card', { 'data-gift-id': gift.id });

    const top = el('div', 'editor-card-top');
    const idBadge = el('span', 'editor-card-id');
    idBadge.textContent = `#${gift.id}`;
    const delBtn = el('button', 'btn-danger-small', {
      type: 'button',
      'data-action': 'delete-gift',
    });
    delBtn.textContent = 'Xóa';
    delBtn.addEventListener('click', () => {
      card.remove();
      this._updateCounts();
    });
    top.append(idBadge, delBtn);

    const grid = el('div', 'form-grid');
    const row1 = el('div', 'form-row-2');
    const labelInp = el('input', '', { type: 'text', 'data-field': 'label' });
    labelInp.value = gift.label || '';
    const themeSel = makeSelect(
      [
        ['wine', 'Wine (Đỏ rượu)'],
        ['emerald', 'Emerald (Lục bảo)'],
        ['gold', 'Gold (Vàng ánh kim)'],
        ['cream', 'Cream (Kem ngọc)'],
      ],
      gift.boxTheme || 'wine',
      'boxTheme'
    );
    row1.append(makeField('Nhãn hộp quà', labelInp), makeField('Màu hộp quà', themeSel));

    const titleInp = el('input', '', { type: 'text', 'data-field': 'title' });
    titleInp.value = gift.title || '';

    const tagInp = el('input', '', { type: 'text', 'data-field': 'memoryTag' });
    tagInp.value = gift.memoryTag || '';

    const msgTa = el('textarea', '', { rows: '3', 'data-field': 'message' });
    msgTa.value = gift.message || '';

    grid.append(
      row1,
      makeField('Tiêu đề', titleInp),
      makeField('Thẻ kỷ niệm', tagInp),
      makeField('Nội dung món quà', msgTa)
    );

    card.append(top, grid);
    return card;
  }

  _updateCounts() {
    this.ornamentCountLabel.textContent = String(this.ornamentListEl.children.length);
    this.giftCountLabel.textContent = String(this.giftListEl.children.length);
  }

  _collectExistingIds() {
    const ids = [this.currentConfig?.star?.id || 'star-wish'];
    for (const node of this.ornamentListEl.querySelectorAll('[data-ornament-id]')) {
      ids.push(node.getAttribute('data-ornament-id'));
    }
    for (const node of this.giftListEl.querySelectorAll('[data-gift-id]')) {
      ids.push(node.getAttribute('data-gift-id'));
    }
    return ids;
  }

  _buildPayload() {
    const baseStar = this.currentConfig?.star || { id: 'star-wish', category: 'star', x: 50, y: 7.5 };
    const starDate = this.inputStarDate.value.trim();
    const star = {
      id: baseStar.id || 'star-wish',
      category: 'star',
      title: this.inputStarTitle.value.trim(),
      subtitle: this.inputStarSubtitle.value.trim(),
      message: this.inputStarMessage.value.trim(),
      ...(starDate ? { dateLabel: starDate } : {}),
      x: Number(baseStar.x ?? 50),
      y: Number(baseStar.y ?? 7.5),
      theme: this.inputStarTheme.value || 'cream',
    };

    const ornaments = [];
    for (const card of this.ornamentListEl.querySelectorAll('[data-ornament-id]')) {
      const id = card.getAttribute('data-ornament-id');
      const getVal = (field) => card.querySelector(`[data-field="${field}"]`)?.value ?? '';
      const dateVal = getVal('dateLabel').trim();
      ornaments.push({
        id,
        category: getVal('category'),
        title: getVal('title').trim(),
        subtitle: getVal('subtitle').trim(),
        message: getVal('message').trim(),
        ...(dateVal ? { dateLabel: dateVal } : {}),
        x: Number(getVal('x')),
        y: Number(getVal('y')),
        theme: getVal('theme'),
      });
    }

    const gifts = [];
    for (const card of this.giftListEl.querySelectorAll('[data-gift-id]')) {
      const id = card.getAttribute('data-gift-id');
      const getVal = (field) => card.querySelector(`[data-field="${field}"]`)?.value ?? '';
      gifts.push({
        id,
        label: getVal('label').trim(),
        title: getVal('title').trim(),
        memoryTag: getVal('memoryTag').trim(),
        message: getVal('message').trim(),
        boxTheme: getVal('boxTheme'),
      });
    }

    const rawParagraphs = this.inputLetterParagraphs.value
      .split(/\n\s*\n|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const letterDate = this.inputLetterDate.value.trim();

    return {
      version: 1,
      siteTitle: this.inputSiteTitle.value.trim(),
      recipientName: this.inputRecipientName.value.trim(),
      senderName: this.inputSenderName.value.trim(),
      welcomeHeadline: this.inputWelcomeHeadline.value.trim(),
      welcomeSubtitle: this.inputWelcomeSubtitle.value.trim(),
      welcomeButtonText: this.inputWelcomeButtonText.value.trim(),
      treeSectionHint: this.inputTreeHint.value.trim(),
      signpostText: this.inputSignpostText.value.trim(),
      floatingQuote: this.inputFloatingQuote.value.trim(),
      backgroundPreset: this.inputBgPreset.value,
      customBackgroundUrl: this.inputCustomBgUrl.value.trim(),
      star,
      ornaments,
      gifts,
      loveLetter: {
        envelopeLabel: this.inputLetterEnvLabel.value.trim(),
        title: this.inputLetterTitle.value.trim(),
        salutation: this.inputLetterSalutation.value.trim(),
        paragraphs: rawParagraphs.length ? rawParagraphs : ['Chúc em Giáng sinh an lành!'],
        closing: this.inputLetterClosing.value.trim(),
        signature: this.inputLetterSignature.value.trim(),
        ...(letterDate ? { dateLabel: letterDate } : {}),
        typewriterSpeedMs: Math.min(200, Math.max(5, Number(this.inputLetterSpeed.value || 22))),
      },
      music: {
        enabledByDefault: this.inputMusicEnabled.checked,
        builtInTrack: this.inputBuiltInTrack?.value || 'silent-night',
        customAudioUrl: this.inputCustomAudioUrl.value.trim(),
        trackTitle:
          this.inputTrackTitle.value.trim() ||
          BUILTIN_TRACKS[this.inputBuiltInTrack?.value || 'silent-night']?.title ||
          'Silent Night (Hộp nhạc Giáng sinh)',
      },
    };
  }

  async save() {
    if (this.pendingUploads.size > 0) {
      await Promise.allSettled(Array.from(this.pendingUploads));
    }

    const payload = this._buildPayload();
    this.saveBtn.disabled = true;

    try {
      try {
        window.localStorage.setItem('our_christmas_tree_config_v1', JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
      this.populate(payload);
      if (typeof this.onConfigUpdated === 'function') {
        this.onConfigUpdated(payload);
      }
      this._showToast('Đã lưu thay đổi trên trình duyệt này!', false);
    } catch (err) {
      this._showToast(err.message || 'Không thể lưu cấu hình.', true);
    } finally {
      this.saveBtn.disabled = false;
    }
  }

  async reset() {
    this.resetBtn.disabled = true;
    try {
      try {
        window.localStorage.removeItem('our_christmas_tree_config_v1');
      } catch {
        // Ignore
      }
      let res = await fetch('./data/config.json', { cache: 'no-store' });
      if (!res.ok) {
        res = await fetch('./data/default_config.json', { cache: 'no-store' });
      }
      if (!res.ok) {
        throw new Error(`Không thể khôi phục mặc định (${res.status})`);
      }
      const restored = await res.json();
      this.populate(restored);
      if (typeof this.onConfigUpdated === 'function') {
        this.onConfigUpdated(restored);
      }
      this._showToast('Đã khôi phục cấu hình mặc định!', false);
    } catch (err) {
      this._showToast(err.message || 'Lỗi khôi phục mặc định.', true);
    } finally {
      this.resetBtn.disabled = false;
    }
  }

  _showToast(message, isError) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.toggle('is-error', Boolean(isError));
    this.toastEl.hidden = false;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.hidden = true;
    }, 3500);
  }
}
