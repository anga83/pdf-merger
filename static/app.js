const $ = (id) => document.getElementById(id);
const state = { files: [], busy: false };
const fileInput = $('fileInput');

function setStatus(message, kind = '') {
  const box = $('status');
  box.textContent = message;
  box.className = `status${kind ? ` ${kind}` : ''}`;
  box.classList.toggle('hidden', !message);
}

function updateSummary(summary) {
  if (!summary) return;
  $('formatHint').textContent = summary.sameFormat ? summary.detected : 'Gemischt';
  $('formatDescription').textContent = summary.sameFormat
    ? `Alle Seiten haben dasselbe Format (${summary.detected}); dieses wird standardmäßig beibehalten.`
    : 'Unterschiedliche Seitenformate erkannt. DIN A4 wird empfohlen; die Auswahl kannst du ändern.';
  if ($('pageFormat').value === 'auto') $('pageFormat').dataset.recommendation = summary.recommendation;
}

function updateSelectionSummary() {
  if (!state.files.length) {
    $('formatHint').textContent = 'Wird erkannt';
    $('formatDescription').textContent = 'Füge PDFs hinzu, um die Formate zu analysieren.';
    return;
  }
  const first = state.files[0];
  const same = state.files.every(file => !file.mixedPages && Math.abs(file.size[0] - first.size[0]) < 1 && Math.abs(file.size[1] - first.size[1]) < 1);
  updateSummary({ sameFormat: same, detected: same ? first.format : 'Gemischte Seitenformate', recommendation: same ? 'keep' : 'A4' });
}

async function addFiles(fileList) {
  const pdfs = [...fileList].filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
  if (!pdfs.length) return setStatus('Bitte PDF-Dateien auswählen.', '');
  $('mergeStatus').textContent = 'Dateien werden geprüft und Vorschauen erstellt …';
  const form = new FormData();
  pdfs.forEach(f => form.append('files', f, f.name));
  try {
    const response = await fetch('/api/inspect', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Die Dateien konnten nicht gelesen werden.');
    const existing = new Set(state.files.map(x => `${x.file.name}:${x.file.size}:${x.file.lastModified}`));
    const newRecords = result.files.map((info, i) => ({ ...info, file: pdfs[i] })).filter(x => !existing.has(`${x.file.name}:${x.file.size}:${x.file.lastModified}`));
    state.files.push(...newRecords);
    updateSelectionSummary();
    render();
    setStatus(`${newRecords.length} PDF${newRecords.length === 1 ? '' : 's'} erfolgreich hinzugefügt.`, 'success');
    $('mergeStatus').textContent = `${state.files.length} Dokument${state.files.length === 1 ? '' : 'e'} bereit.`;
  } catch (error) {
    setStatus(error.message);
    $('mergeStatus').textContent = 'Bitte Eingaben prüfen.';
  }
  fileInput.value = '';
}

function render() {
  const list = $('documentList');
  list.replaceChildren();
  $('fileCount').textContent = `${state.files.length} ${state.files.length === 1 ? 'Datei' : 'Dateien'}`;
  $('dropZone').classList.toggle('hidden', state.files.length > 0);
  $('emptyHint').classList.toggle('hidden', state.files.length > 0);
  $('documentArea').classList.toggle('hidden', state.files.length === 0);
  $('mergeButton').disabled = state.files.length === 0 || state.busy;
  state.files.forEach((record, index) => {
    const li = document.createElement('li');
    li.className = 'file-card';
    li.draggable = true;
    li.dataset.index = index;
    li.innerHTML = `<span class="drag-handle" aria-label="Ziehen zum Sortieren">⠿</span><img class="thumb" alt="Vorschau: ${escapeHtml(record.name)}" src="${record.thumbnail}"><div class="file-main"><div class="file-name" title="${escapeHtml(record.name)}">${escapeHtml(record.name)}</div><div class="file-meta">${record.pages} ${record.pages === 1 ? 'Seite' : 'Seiten'} · ${escapeHtml(record.format)}</div><input class="chapter-input" aria-label="Kapitelname für ${escapeHtml(record.name)}" value="${escapeHtml(record.title)}" maxlength="180"></div><button class="remove-file" type="button" aria-label="${escapeHtml(record.name)} entfernen">×</button>`;
    li.querySelector('.chapter-input').addEventListener('input', e => { record.title = e.target.value; });
    li.querySelector('.remove-file').addEventListener('click', () => { state.files.splice(index, 1); updateSelectionSummary(); render(); });
    li.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', String(index)); e.dataTransfer.effectAllowed = 'move'; li.classList.add('dragging'); });
    li.addEventListener('dragend', () => li.classList.remove('dragging'));
    li.addEventListener('dragover', e => { e.preventDefault(); li.classList.add('drop-target'); });
    li.addEventListener('dragleave', () => li.classList.remove('drop-target'));
    li.addEventListener('drop', e => {
      if (e.dataTransfer.files.length) return;
      e.preventDefault(); li.classList.remove('drop-target');
      const from = Number(e.dataTransfer.getData('text/plain'));
      if (Number.isNaN(from) || from === index) return;
      const [moved] = state.files.splice(from, 1); state.files.splice(index, 0, moved);
      $('sortSelect').value = 'manual'; render();
    });
    list.append(li);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function sortFiles(mode) {
  if (mode === 'name') state.files.sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true, sensitivity: 'base' }));
  if (mode === 'date') state.files.sort((a, b) => a.file.lastModified - b.file.lastModified || a.name.localeCompare(b.name, 'de'));
  render();
}

function updateTocVisibility() {
  $('tocOptions').classList.toggle('is-disabled', !$('includeToc').checked);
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
    titles: state.files.map((record, i) => $('documentList').children[i]?.querySelector('.chapter-input').value ?? record.title)
  };
}

async function merge() {
  if (!state.files.length || state.busy) return;
  state.busy = true; render();
  $('mergeButton').classList.add('loading');
  $('mergeStatus').textContent = 'PDF wird erstellt …';
  try {
    const form = new FormData();
    state.files.forEach(record => form.append('files', record.file, record.file.name));
    form.append('settings', JSON.stringify(readSettings()));
    const response = await fetch('/api/merge', { method: 'POST', body: form });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'Das PDF konnte nicht erstellt werden.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const outputName = $('outputName').value.trim() || 'Zusammengefügt';
    const a = document.createElement('a'); a.href = url; a.download = outputName.toLowerCase().endsWith('.pdf') ? outputName : `${outputName}.pdf`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    $('mergeStatus').textContent = 'Fertig – dein Download wurde gestartet.';
  } catch (error) {
    $('mergeStatus').textContent = error.message;
  } finally {
    state.busy = false; $('mergeButton').classList.remove('loading'); render();
  }
}

$('browseButton').addEventListener('click', e => { e.stopPropagation(); fileInput.click(); });
$('dropZone').addEventListener('click', () => fileInput.click());
$('dropZone').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
$('addMore').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => addFiles(fileInput.files));
$('dropZone').addEventListener('dragover', e => { e.preventDefault(); $('dropZone').classList.add('dragover'); });
$('dropZone').addEventListener('dragleave', () => $('dropZone').classList.remove('dragover'));
$('dropZone').addEventListener('drop', e => { e.preventDefault(); $('dropZone').classList.remove('dragover'); addFiles(e.dataTransfer.files); });
$('documentArea').addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
$('documentArea').addEventListener('drop', e => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
$('sortSelect').addEventListener('change', e => sortFiles(e.target.value));
$('includeToc').addEventListener('change', updateTocVisibility);
$('pageFormat').addEventListener('change', () => {
  const value = $('pageFormat').value;
  $('formatDescription').textContent = value === 'auto' ? 'Das passende Format wird beim Zusammenführen gewählt.' : value === 'keep' ? 'Jede Seite behält ihre ursprüngliche Größe.' : `Alle Seiten werden proportional in ${value === 'A4' ? 'DIN A4' : 'Letter'} eingepasst.`;
});
$('mergeButton').addEventListener('click', merge);
updateTocVisibility();
