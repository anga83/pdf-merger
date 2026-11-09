const $ = id => document.getElementById(id);
const state = { files: [], busy: false, language: 'de', previewVersion: 0, previewTimer: null };
const fileInput = $('fileInput');

const messages = {
  de: {
    languageLabel: 'Sprache', headline: 'PDFs zusammenführen', subtitle: 'Sortieren, gestalten und als ein PDF herunterladen.',
    documents: 'Dokumente hinzufügen', addPdfs: 'PDF-Dateien hinzufügen', dropFiles: 'Dateien hier ablegen', or: 'oder', choosePdfs: 'PDFs auswählen', multipleFiles: 'Mehrere Dateien · PDF bis 300 MB gesamt',
    setOrder: 'Reihenfolge festlegen', sort: 'Sortieren', manual: 'Manuell', alphabetical: 'Alphabetisch', fileDate: 'Dateidatum', pdfOrder: 'PDF-Reihenfolge', addMoreDrop: 'Weitere PDFs hinzufügen oder hier ablegen', dropToAdd: 'PDFs zum Hinzufügen hier ablegen',
    outputDesign: 'Ausgabe gestalten', pageFormat: 'Seitenformat', detecting: 'Wird erkannt', autoDetect: 'Automatisch erkennen', keepFormats: 'Originalformate beibehalten', formatEmpty: 'Füge PDFs hinzu, um die Formate zu analysieren.',
    tableOfContents: 'Inhaltsverzeichnis', clickableOverview: 'Klickbare Übersicht am Anfang', includeToc: 'Inhaltsverzeichnis einschließen', heading: 'Überschrift', optional: 'optional', noHeading: 'Keine Überschrift', footer: 'Fußzeile', footerExample: 'Zum Beispiel: Vertraulich', font: 'Schrift', lineColor: 'Linienfarbe', dividerLines: 'Trennlinien', dotLeaders: 'Punkte als Füllzeichen', livePreview: 'Live-Vorschau', previewPlaceholder: 'Füge Dokumente hinzu, um die Vorschau zu sehen.', tocPreviewAlt: 'Vorschau des Inhaltsverzeichnisses',
    bookmarks: 'Kapitelmarken', readerBookmarks: 'Sprungmarken im PDF-Reader', includeBookmarks: 'Kapitelmarken einschließen', numbering: 'Nummerierung', numberingHelp: 'Im Verzeichnis und bei aktivierten Kapitelmarken', numberEntries: 'Einträge nummerieren', outputFilename: 'Dateiname der Ausgabe', mergePdfs: 'PDFs zusammenführen', addToStart: 'Füge PDFs hinzu, um zu starten.',
    filesCount: n => `${n} ${n === 1 ? 'Datei' : 'Dateien'}`, docsReady: n => `${n} ${n === 1 ? 'Dokument' : 'Dokumente'} bereit.`,
    uploadAdded: (ok, failed) => failed ? `${ok} übernommen, ${failed} Datei(en) benötigen Aufmerksamkeit.` : `${ok} PDF(s) erfolgreich hinzugefügt.`,
    pages: n => `${n} ${n === 1 ? 'Seite' : 'Seiten'}`, ready: 'Bereit', fileFailed: 'Datei nicht verfügbar', openPassword: 'Open Password erforderlich', passwordPrompt: 'Open Password eingeben', unlock: 'Entsperren', unlocking: 'Wird entsperrt …',
    removeFile: name => `${name} entfernen`, dragToSort: 'Ziehen zum Sortieren', chapterLabel: name => `Kapitelname für ${name}`, filePreview: name => `Vorschau: ${name}`,
    noReadyFiles: 'Entsperre mindestens eine PDF-Datei, um fortzufahren.', fileDateLabel: 'Datei geändert',
    previewUpdating: 'Vorschau wird aktualisiert …', previewError: 'Vorschau konnte nicht erstellt werden.', previewPages: n => `${n} ${n === 1 ? 'Seite' : 'Seiten'}`,
    merging: 'PDF wird erstellt …', mergeComplete: n => `${n} PDF(s) zusammengeführt. Download gestartet.`, mergeWithSkipped: (ok, skipped) => `${ok} PDF(s) zusammengeführt; ${skipped.length} ausgelassen: ${skipped.join(', ')}`,
    mergeSkippedNone: 'Keine verarbeitbare PDF-Datei gefunden.', mergeFailed: 'Das PDF konnte nicht erstellt werden.', uploadFailed: 'Die Dateien konnten nicht geprüft werden.',
    err_no_files: 'Bitte mindestens eine PDF-Datei auswählen.', err_unsupported_file: 'Keine PDF-Datei.', err_invalid_pdf: 'Keine gültige PDF-Datei.', err_unreadable_pdf: 'Die PDF-Datei konnte nicht gelesen werden.', err_empty_pdf: 'Die PDF-Datei enthält keine Seiten.', err_password_required: 'Diese PDF ist verschlüsselt. Gib zum Entsperren das Open Password ein.', err_wrong_password: 'Das Passwort ist falsch. Bitte erneut versuchen.', err_preview_failed: 'Für diese Datei konnte keine Vorschau erstellt werden.', err_all_skipped: 'Alle Dateien wurden ausgelassen. Entsperre mindestens eine PDF-Datei.', err_merge_failed: 'Das PDF konnte nicht erstellt werden.', err_missing_crypto: 'Für AES-verschlüsselte PDFs fehlt cryptography. Installiere die Projektabhängigkeiten neu und starte die App erneut.', err_upload_too_large: max => `Upload zu groß. Das Limit beträgt ${max} MB.`, err_preview_api: 'Die Vorschau konnte nicht geladen werden.', err_no_preview_items: 'Füge Dokumente hinzu, um die Vorschau zu sehen.'
  },
  en: {
    languageLabel: 'Language', headline: 'Merge PDF files', subtitle: 'Reorder, customize and download as one PDF.',
    documents: 'Add documents', addPdfs: 'Add PDF files', dropFiles: 'Drop files here', or: 'or', choosePdfs: 'Choose PDFs', multipleFiles: 'Multiple files · Up to 300 MB total',
    setOrder: 'Set document order', sort: 'Sort', manual: 'Manual', alphabetical: 'Alphabetical', fileDate: 'File date', pdfOrder: 'PDF order', addMoreDrop: 'Add more PDFs or drop them here', dropToAdd: 'Drop PDFs here to add them',
    outputDesign: 'Customize output', pageFormat: 'Page size', detecting: 'Detecting', autoDetect: 'Detect automatically', keepFormats: 'Keep original page sizes', formatEmpty: 'Add PDFs to analyze their page sizes.',
    tableOfContents: 'Table of contents', clickableOverview: 'Clickable overview at the beginning', includeToc: 'Include table of contents', heading: 'Heading', optional: 'optional', noHeading: 'No heading', footer: 'Footer', footerExample: 'For example: Confidential', font: 'Font', lineColor: 'Rule color', dividerLines: 'Divider lines', dotLeaders: 'Dotted leaders', livePreview: 'Live preview', previewPlaceholder: 'Add documents to see the preview.', tocPreviewAlt: 'Table of contents preview',
    bookmarks: 'Bookmarks', readerBookmarks: 'Navigation bookmarks in PDF readers', includeBookmarks: 'Include bookmarks', numbering: 'Numbering', numberingHelp: 'In the contents and with bookmarks enabled', numberEntries: 'Number entries', outputFilename: 'Output filename', mergePdfs: 'Merge PDFs', addToStart: 'Add PDFs to get started.',
    filesCount: n => `${n} ${n === 1 ? 'file' : 'files'}`, docsReady: n => `${n} ${n === 1 ? 'document' : 'documents'} ready.`,
    uploadAdded: (ok, failed) => failed ? `${ok} added; ${failed} file(s) need attention.` : `${ok} PDF(s) added successfully.`,
    pages: n => `${n} ${n === 1 ? 'page' : 'pages'}`, ready: 'Ready', fileFailed: 'File unavailable', openPassword: 'Open password required', passwordPrompt: 'Enter open password', unlock: 'Unlock', unlocking: 'Unlocking …',
    removeFile: name => `Remove ${name}`, dragToSort: 'Drag to reorder', chapterLabel: name => `Chapter title for ${name}`, filePreview: name => `Preview: ${name}`,
    noReadyFiles: 'Unlock at least one PDF file to continue.', fileDateLabel: 'Modified',
    previewUpdating: 'Updating preview …', previewError: 'Could not create the preview.', previewPages: n => `${n} ${n === 1 ? 'page' : 'pages'}`,
    merging: 'Creating your PDF …', mergeComplete: n => `Merged ${n} PDF(s). Download started.`, mergeWithSkipped: (ok, skipped) => `Merged ${ok} PDF(s); skipped ${skipped.length}: ${skipped.join(', ')}`,
    mergeSkippedNone: 'No processable PDF files were found.', mergeFailed: 'Could not create the PDF.', uploadFailed: 'Could not inspect the files.',
    err_no_files: 'Choose at least one PDF file.', err_unsupported_file: 'This is not a PDF file.', err_invalid_pdf: 'This is not a valid PDF file.', err_unreadable_pdf: 'Could not read this PDF file.', err_empty_pdf: 'This PDF has no pages.', err_password_required: 'This PDF is encrypted. Enter its open password to unlock it.', err_wrong_password: 'That password is incorrect. Please try again.', err_preview_failed: 'Could not create a preview for this file.', err_all_skipped: 'All files were skipped. Unlock at least one PDF.', err_merge_failed: 'Could not create the PDF.', err_missing_crypto: 'AES-encrypted PDFs require cryptography. Reinstall the project dependencies and restart the app.', err_upload_too_large: max => `Upload is too large. The limit is ${max} MB.`, err_preview_api: 'Could not load the preview.', err_no_preview_items: 'Add documents to see the preview.'
  }
};

function t(key, ...args) {
  const value = messages[state.language][key] ?? messages.en[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
}

function setLanguage(language, save = true) {
  state.language = language === 'de' ? 'de' : 'en';
  document.documentElement.lang = state.language;
  $('languageSelect').value = state.language;
  for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = t(element.dataset.i18n);
  for (const element of document.querySelectorAll('[data-i18n-placeholder]')) element.placeholder = t(element.dataset.i18nPlaceholder);
  for (const element of document.querySelectorAll('[data-i18n-aria]')) element.setAttribute('aria-label', t(element.dataset.i18nAria));
  for (const element of document.querySelectorAll('[data-i18n-alt]')) element.alt = t(element.dataset.i18nAlt);
  document.title = state.language === 'de' ? 'PDF Atelier – PDFs zusammenführen' : 'PDF Atelier – Merge PDFs';
  const outputName = $('outputName');
  if (!outputName.dataset.touched) outputName.value = outputName.dataset[`default${state.language === 'de' ? 'De' : 'En'}`];
  const tocTitle = $('tocTitle');
  if (!tocTitle.dataset.touched) tocTitle.value = tocTitle.dataset[`default${state.language === 'de' ? 'De' : 'En'}`];
  if (save) localStorage.setItem('pdf-atelier-language', state.language);
  updateSelection();
  updateFormatDescription();
  schedulePreview();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function errorText(code, filename = '', extra = {}) {
  const errorKey = `err_${code}`;
  const text = t(errorKey) !== errorKey ? t(errorKey) : t(code);
  const named = filename ? `${filename}: ${text}` : text;
  if (code === 'upload_too_large') return t('err_upload_too_large', extra.maxMB || 300);
  return named;
}

function setStatus(text, kind = '') {
  const box = $('status');
  box.textContent = text;
  box.className = `status${kind ? ` ${kind}` : ''}`;
  box.classList.toggle('hidden', !text);
}

function readyFiles() { return state.files.filter(file => file.status === 'ready'); }

function updateSummary() {
  const files = readyFiles();
  if (!files.length) {
    $('formatHint').textContent = t('detecting');
    $('formatDescription').textContent = state.files.length ? t('noReadyFiles') : t('formatEmpty');
    return;
  }
  const first = files[0];
  const same = files.every(file => !file.mixedPages && Math.abs(file.size[0] - first.size[0]) < 1 && Math.abs(file.size[1] - first.size[1]) < 1);
  $('formatHint').textContent = same ? first.format : (state.language === 'de' ? 'Gemischt' : 'Mixed');
  $('formatDescription').textContent = same
    ? (state.language === 'de' ? `Alle Seiten haben dasselbe Format (${first.format}); dieses wird standardmäßig beibehalten.` : `All pages use the same size (${first.format}); it will be kept by default.`)
    : (state.language === 'de' ? 'Unterschiedliche Seitenformate erkannt. DIN A4 wird empfohlen; die Auswahl kannst du ändern.' : 'Mixed page sizes detected. A4 is recommended; you can change the selection.');
}

function updateMergeStatus() {
  const ready = readyFiles().length;
  $('mergeButton').disabled = state.busy || ready === 0;
  if (state.busy) $('mergeStatus').textContent = t('merging');
  else if (!state.files.length) $('mergeStatus').textContent = t('addToStart');
  else if (!ready) $('mergeStatus').textContent = t('noReadyFiles');
  else $('mergeStatus').textContent = t('docsReady', ready);
}

function updateSelection() {
  const list = $('documentList');
  list.replaceChildren();
  $('fileCount').textContent = t('filesCount', state.files.length);
  $('dropZone').classList.toggle('hidden', state.files.length > 0);
  $('documentArea').classList.toggle('hidden', state.files.length === 0);
  state.files.forEach((record, index) => {
    const li = document.createElement('li');
    li.className = `file-card ${record.status === 'locked' ? 'file-locked' : ''} ${record.status === 'failed' ? 'file-failed' : ''}`;
    li.draggable = true;
    li.dataset.index = index;
    const thumb = record.thumbnail
      ? `<button type="button" class="thumb-button" aria-label="${escapeHtml(t('filePreview', record.name))}"><img class="thumb" alt="" src="${record.thumbnail}"><span class="thumb-zoom"><img alt="" src="${record.thumbnail}"></span></button>`
      : `<div class="thumb-placeholder" aria-hidden="true">${record.status === 'locked' ? '▣' : 'PDF'}</div>`;
    const meta = record.status === 'ready'
      ? `<div class="file-meta">${t('pages', record.pages)} · ${escapeHtml(record.format)}${$('sortSelect').value === 'date' ? ` · ${escapeHtml(t('fileDateLabel'))}: ${escapeHtml(formatDate(record.file.lastModified))}` : ''}</div><label class="sr-only" for="chapter-${index}">${escapeHtml(t('chapterLabel', record.name))}</label><input id="chapter-${index}" class="chapter-input" value="${escapeHtml(record.title)}" maxlength="180">`
      : `<div class="file-state-label">${record.status === 'locked' ? escapeHtml(t('openPassword')) : escapeHtml(t('fileFailed'))}</div>${$('sortSelect').value === 'date' ? `<div class="file-meta">${escapeHtml(t('fileDateLabel'))}: ${escapeHtml(formatDate(record.file.lastModified))}</div>` : ''}${record.status === 'locked' ? `<div class="locked-controls"><input class="password-input" type="password" autocomplete="current-password" placeholder="${escapeHtml(t('passwordPrompt'))}" aria-label="${escapeHtml(t('passwordPrompt'))}"><button class="unlock-button" type="button">${escapeHtml(t('unlock'))}</button></div>` : `<div class="file-error-detail">${escapeHtml(errorText(record.error))}</div>`}<div class="item-error" aria-live="polite"></div>`;
    li.innerHTML = `<span class="drag-handle" title="${escapeHtml(t('dragToSort'))}" aria-label="${escapeHtml(t('dragToSort'))}">⠿</span>${thumb}<div class="file-main"><div class="file-name" title="${escapeHtml(record.name)}">${escapeHtml(record.name)}</div>${meta}</div><button class="remove-file" type="button" aria-label="${escapeHtml(t('removeFile', record.name))}">×</button>`;
    const chapter = li.querySelector('.chapter-input');
    if (chapter) chapter.addEventListener('input', event => { record.title = event.target.value; schedulePreview(); });
    const remove = li.querySelector('.remove-file');
    remove.addEventListener('click', () => { state.files.splice(index, 1); updateSelection(); });
    const unlockButton = li.querySelector('.unlock-button');
    if (unlockButton) unlockButton.addEventListener('click', () => unlockFile(record, li));
    const passwordInput = li.querySelector('.password-input');
    if (passwordInput) passwordInput.addEventListener('keydown', event => { if (event.key === 'Enter') unlockFile(record, li); });
    const thumbButton = li.querySelector('.thumb-button');
    if (thumbButton) thumbButton.addEventListener('click', () => showLargePreview(record));
    li.addEventListener('dragstart', event => { event.dataTransfer.setData('text/plain', String(index)); event.dataTransfer.effectAllowed = 'move'; li.classList.add('dragging'); });
    li.addEventListener('dragend', () => li.classList.remove('dragging'));
    li.addEventListener('dragover', event => { event.preventDefault(); li.classList.add('drop-target'); });
    li.addEventListener('dragleave', () => li.classList.remove('drop-target'));
    li.addEventListener('drop', event => {
      if (event.dataTransfer.files.length) return;
      event.preventDefault(); li.classList.remove('drop-target');
      const from = Number(event.dataTransfer.getData('text/plain'));
      if (Number.isNaN(from) || from === index) return;
      const [moved] = state.files.splice(from, 1); state.files.splice(index, 0, moved);
      $('sortSelect').value = 'manual'; updateSelection();
    });
    list.append(li);
  });
  updateSummary();
  updateMergeStatus();
  schedulePreview();
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat(state.language === 'de' ? 'de-DE' : 'en-US', { dateStyle: 'medium' }).format(new Date(timestamp));
}

async function addFiles(fileList) {
  const pdfs = [...fileList].filter(file => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));
  if (!pdfs.length) { setStatus(errorText('unsupported_file')); return; }
  $('mergeStatus').textContent = state.language === 'de' ? 'Dateien werden geprüft …' : 'Checking files …';
  const form = new FormData();
  pdfs.forEach(file => form.append('files', file, file.name));
  try {
    const response = await fetch('/api/inspect', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), result);
    const existing = new Set(state.files.map(file => `${file.file.name}:${file.file.size}:${file.file.lastModified}`));
    let added = 0;
    let failed = 0;
    for (const [index, info] of result.files.entries()) {
      const file = pdfs[index];
      if (!file || existing.has(`${file.name}:${file.size}:${file.lastModified}`)) continue;
      state.files.push({ ...info, file, password: '' });
      existing.add(`${file.name}:${file.size}:${file.lastModified}`);
      added++;
      if (info.status !== 'ready') failed++;
    }
    updateSelection();
    setStatus(t('uploadAdded', added, failed), failed ? '' : 'success');
  } catch (error) {
    setStatus(errorText(error.error || 'uploadFailed', error.filename || '', error));
    $('mergeStatus').textContent = t('uploadFailed');
  } finally {
    fileInput.value = '';
  }
}

async function unlockFile(record, card) {
  const input = card.querySelector('.password-input');
  const password = input?.value || '';
  const button = card.querySelector('.unlock-button');
  const message = card.querySelector('.item-error');
  if (!password) { message.textContent = errorText('password_required'); input?.focus(); return; }
  button.disabled = true;
  button.textContent = t('unlocking');
  message.textContent = '';
  const form = new FormData();
  form.append('file', record.file, record.file.name);
  form.append('password', password);
  try {
    const response = await fetch('/api/unlock', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), result);
    const file = record.file;
    Object.assign(record, result, { file, password, status: 'ready' });
    setStatus(state.language === 'de' ? `„${record.name}“ entsperrt.` : `“${record.name}” unlocked.`, 'success');
    updateSelection();
  } catch (error) {
    message.textContent = errorText(error.error || 'unreadable_pdf', record.name, error);
    button.disabled = false;
    button.textContent = t('unlock');
    input.focus();
  }
}

function showLargePreview(record) {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-dialog';
  dialog.innerHTML = `<form method="dialog"><button class="dialog-close" aria-label="${state.language === 'de' ? 'Schließen' : 'Close'}">×</button></form><img src="${record.thumbnail}" alt="${escapeHtml(t('filePreview', record.name))}"><p>${escapeHtml(record.name)}</p>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.showModal();
}

function sortFiles(mode) {
  if (mode === 'name') state.files.sort((a, b) => a.name.localeCompare(b.name, state.language === 'de' ? 'de' : 'en', { numeric: true, sensitivity: 'base' }));
  if (mode === 'date') state.files.sort((a, b) => a.file.lastModified - b.file.lastModified || a.name.localeCompare(b.name));
  updateSelection();
}

function updateTocVisibility() {
  const disabled = !$('includeToc').checked;
  $('tocOptions').classList.toggle('is-disabled', disabled);
  $('tocOptions').setAttribute('aria-disabled', String(disabled));
  for (const control of $('tocOptions').querySelectorAll('input, select, button')) control.disabled = disabled;
  $('previewPageCount').textContent = '';
  schedulePreview();
}

function readSettings() {
  return {
    pageFormat: $('pageFormat').value,
    includeToc: $('includeToc').checked,
    includeBookmarks: $('includeBookmarks').checked,
    numbered: $('numbered').checked,
    tocTitle: $('tocTitle').value,
    tocFooter: $('tocFooter').value,
    font: $('font').value,
    lineColor: $('lineColor').value,
    showLines: $('showLines').checked,
    useDots: $('useDots').checked,
    outputName: $('outputName').value,
    titles: state.files.map(record => record.title),
    passwords: state.files.map(record => record.status === 'ready' ? record.password || '' : '')
  };
}

function schedulePreview() {
  clearTimeout(state.previewTimer);
  state.previewVersion++;
  if (!$('includeToc')?.checked) return;
  state.previewTimer = setTimeout(loadPreview, 220);
}

async function loadPreview() {
  const files = readyFiles();
  const version = ++state.previewVersion;
  if (!files.length) {
    $('tocPreview').classList.add('hidden');
    $('previewPlaceholder').textContent = t('previewPlaceholder');
    $('previewPlaceholder').classList.remove('hidden');
    $('previewPageCount').textContent = '';
    return;
  }
  $('previewPlaceholder').textContent = t('previewUpdating');
  $('previewPlaceholder').classList.remove('hidden');
  const sameFormat = files.every(file => !file.mixedPages && Math.abs(file.size[0] - files[0].size[0]) < 1 && Math.abs(file.size[1] - files[0].size[1]) < 1);
  try {
    const settings = readSettings();
    delete settings.passwords;
    const response = await fetch('/api/preview', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings, items: files.map(file => ({ title: file.title, pages: file.pages })), sameFormat, firstSize: files[0].size })
    });
    const result = await response.json();
    if (version !== state.previewVersion) return;
    if (!response.ok) throw new Error(result.error || 'preview_failed');
    $('tocPreview').src = result.image;
    $('tocPreview').classList.remove('hidden');
    $('previewPlaceholder').classList.add('hidden');
    $('previewPageCount').textContent = t('previewPages', result.pages);
  } catch {
    if (version !== state.previewVersion) return;
    $('tocPreview').classList.add('hidden');
    $('previewPlaceholder').textContent = t('previewError');
    $('previewPlaceholder').classList.remove('hidden');
  }
}

function decodeSkipped(header) {
  if (!header) return [];
  try {
    const bytes = Uint8Array.from(atob(header), char => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return []; }
}

async function merge() {
  const files = state.files;
  if (!readyFiles().length || state.busy) return;
  state.busy = true;
  updateMergeStatus();
  $('mergeButton').classList.add('loading');
  $('mergeStatus').textContent = t('merging');
  try {
    const form = new FormData();
    files.forEach(record => form.append('files', record.file, record.file.name));
    form.append('settings', JSON.stringify(readSettings()));
    const response = await fetch('/api/merge', { method: 'POST', body: form });
    if (!response.ok) {
      const result = await response.json();
      const skipped = result.skipped || [];
      $('mergeStatus').textContent = skipped.length ? t('mergeWithSkipped', 0, skipped.map(item => item.name)) : errorText(result.error || 'merge_failed');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const outputName = $('outputName').value.trim() || (state.language === 'de' ? 'Zusammengefügt' : 'Merged');
    const link = document.createElement('a');
    link.href = url;
    link.download = outputName.toLowerCase().endsWith('.pdf') ? outputName : `${outputName}.pdf`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const skipped = decodeSkipped(response.headers.get('X-PDF-Atelier-Skipped'));
    const included = Math.max(0, files.length - skipped.length);
    $('mergeStatus').textContent = skipped.length ? t('mergeWithSkipped', included, skipped.map(item => item.name)) : t('mergeComplete', included);
    if (skipped.length) setStatus(t('mergeWithSkipped', included, skipped.map(item => item.name)));
  } catch (error) {
    $('mergeStatus').textContent = errorText(error.error || 'mergeFailed');
  } finally {
    state.busy = false;
    $('mergeButton').classList.remove('loading');
    $('mergeButton').disabled = readyFiles().length === 0;
  }
}

$('browseButton').addEventListener('click', event => { event.stopPropagation(); fileInput.click(); });
$('dropZone').addEventListener('click', () => fileInput.click());
$('dropZone').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); } });
$('addMore').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => addFiles(fileInput.files));
$('dropZone').addEventListener('dragover', event => { event.preventDefault(); $('dropZone').classList.add('dragover'); });
$('dropZone').addEventListener('dragleave', () => $('dropZone').classList.remove('dragover'));
$('dropZone').addEventListener('drop', event => { event.preventDefault(); $('dropZone').classList.remove('dragover'); addFiles(event.dataTransfer.files); });
$('documentArea').addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); $('documentArea').classList.add('file-dragover'); } });
$('documentArea').addEventListener('dragleave', event => { if (!$('documentArea').contains(event.relatedTarget)) $('documentArea').classList.remove('file-dragover'); });
$('documentArea').addEventListener('drop', event => { $('documentArea').classList.remove('file-dragover'); if (event.dataTransfer.files.length) { event.preventDefault(); addFiles(event.dataTransfer.files); } });
$('sortSelect').addEventListener('change', event => sortFiles(event.target.value));
$('includeToc').addEventListener('change', updateTocVisibility);
$('pageFormat').addEventListener('change', () => { updateFormatDescription(); schedulePreview(); });
$('mergeButton').addEventListener('click', merge);
$('languageSelect').addEventListener('change', event => setLanguage(event.target.value));
$('outputName').addEventListener('input', () => { $('outputName').dataset.touched = 'true'; });
$('tocTitle').addEventListener('input', () => { $('tocTitle').dataset.touched = 'true'; schedulePreview(); });
$('tocOptions').addEventListener('input', schedulePreview);
$('tocOptions').addEventListener('change', schedulePreview);
$('numbered').addEventListener('change', schedulePreview);

function updateFormatDescription() {
  const value = $('pageFormat').value;
  const de = state.language === 'de';
  $('formatDescription').textContent = value === 'auto'
    ? (de ? 'Das passende Format wird beim Zusammenführen gewählt.' : 'The best matching page size will be chosen when merging.')
    : value === 'keep'
      ? (de ? 'Jede Seite behält ihre ursprüngliche Größe.' : 'Each page keeps its original size.')
      : (de ? `Alle Seiten werden proportional in ${value === 'A4' ? 'DIN A4' : 'Letter'} eingepasst.` : `All pages are scaled proportionally to ${value}.`);
}

const storedLanguage = localStorage.getItem('pdf-atelier-language');
const systemLanguage = (navigator.languages?.[0] || navigator.language || '').toLowerCase();
setLanguage(storedLanguage || (systemLanguage.startsWith('de') ? 'de' : 'en'), false);
updateTocVisibility();
