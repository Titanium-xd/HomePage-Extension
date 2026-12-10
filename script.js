import { LiquidGlass } from './vendor/liquidglass.js';

// ==========================================
// 0. WEBGL LIQUID GLASS SETUP (REGULAR GLASS)
// ==========================================
const lgRoot = document.getElementById('lg-root');
const lgPanelsRoot = document.getElementById('lg-panels-root');
const shortcutsRoot = document.getElementById('lg-shortcuts-root');
const floatingNotesRoot = document.getElementById('lg-floating-notes-root');

const GLASS_PILL_DEFAULTS = {
    blurAmount: 0.06,
    refraction: 0.69,
    chromAberration: 0.05,
    edgeHighlight: 0.14,
    specular: 0.12,
    fresnel: 1.0,
    brightness: -0.05,
    shadowOpacity: 0.30,
    shadowSpread: 10,
    shadowOffsetY: 1,
    button: true,
    bevelMode: 0
};

const GLASS_PANEL_DEFAULTS = {
    blurAmount: 0.42,
    refraction: 0.50,
    chromAberration: 0.05,
    edgeHighlight: 0.12,
    specular: 0.08,
    fresnel: 0.95,
    cornerRadius: 18,
    zRadius: 26,
    brightness: -0.28,
    shadowOpacity: 0.36,
    shadowSpread: 12,
    shadowOffsetY: 2,
    bevelMode: 0
};

const GLASS_SHORTCUT_DEFAULTS = {
    ...GLASS_PILL_DEFAULTS,
    cornerRadius: 14,
    zRadius: 14,
    edgeHighlight: 0.16,
    brightness: -0.06
};

const MAIN_GLASS_CONFIGS = {
    'toggle-grid': { ...GLASS_PILL_DEFAULTS, cornerRadius: 14, zRadius: 14 },
    'fg-pill': { ...GLASS_PILL_DEFAULTS, cornerRadius: 14, zRadius: 14 },
    'f1-widget': { ...GLASS_PILL_DEFAULTS, cornerRadius: 20, zRadius: 18 },
    'notes-home-btn': { ...GLASS_PILL_DEFAULTS, cornerRadius: 17, zRadius: 17 },
    'f1-restore-btn': { ...GLASS_PILL_DEFAULTS, cornerRadius: 17, zRadius: 17 },
    'fg-panel': { ...GLASS_PANEL_DEFAULTS },
    'fg-popup': { ...GLASS_PANEL_DEFAULTS, blurAmount: 0.36, brightness: -0.24 },
    'notes-panel': { ...GLASS_PANEL_DEFAULTS, cornerRadius: 20, zRadius: 28 },
    'reminders-panel-right': { ...GLASS_PANEL_DEFAULTS, cornerRadius: 20, zRadius: 28 },
    'f1-details': { ...GLASS_PANEL_DEFAULTS },
    'f1-calendar-panel': { ...GLASS_PANEL_DEFAULTS },
    'add-modal-card': { ...GLASS_PANEL_DEFAULTS },
    'context-menu': { ...GLASS_PANEL_DEFAULTS, blurAmount: 0.30, cornerRadius: 12, zRadius: 16 }
};

let hudGlass = null;
let panelsGlass = null;
let shortcutsGlass = null;
let floatingNotesGlass = null;
const transitionRafs = new WeakMap();

function waitForWallpaperReady(rootEl) {
    const img = rootEl?.querySelector('img.lg-wallpaper-source');
    if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
    return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
    });
}

function syncGlassDuringTransition(glassInstance, element, durationMs = 420) {
    if (!glassInstance || !element) return;
    const prevRaf = transitionRafs.get(element);
    if (prevRaf) cancelAnimationFrame(prevRaf);

    const start = performance.now();
    const tick = (now) => {
        glassInstance.markChanged(element);
        if (now - start < durationMs) {
            transitionRafs.set(element, requestAnimationFrame(tick));
        } else {
            transitionRafs.delete(element);
        }
    };
    transitionRafs.set(element, requestAnimationFrame(tick));
}

function syncMainGlass(element, durationMs = 420) {
    if (!element) return;
    if (element.parentElement === lgRoot) {
        syncGlassDuringTransition(hudGlass, element, durationMs);
    } else if (element.parentElement === lgPanelsRoot) {
        syncGlassDuringTransition(panelsGlass, element, durationMs);
    }
}

async function initHudGlass() {
    Object.entries(MAIN_GLASS_CONFIGS).forEach(([id, cfg]) => {
        const el = document.getElementById(id);
        if (el) el.dataset.config = JSON.stringify(cfg);
    });
    await waitForWallpaperReady(lgRoot);
    const elements = Array.from(lgRoot.children).filter(el => el.classList.contains('lg-hud-glass'));
    hudGlass = await LiquidGlass.init({
        root: lgRoot,
        glassElements: elements,
        defaults: GLASS_PILL_DEFAULTS,
        skipContentCapture: true
    });
    document.body.classList.add('lg-hud-active');
}

async function initPanelsGlass() {
    if (panelsGlass) return;
    await waitForWallpaperReady(lgPanelsRoot);
    const elements = Array.from(lgPanelsRoot.children).filter(el => el.classList.contains('lg-panel-glass'));
    panelsGlass = await LiquidGlass.init({
        root: lgPanelsRoot,
        glassElements: elements,
        defaults: GLASS_PANEL_DEFAULTS,
        skipContentCapture: true
    });
    document.body.classList.add('lg-panels-active');
}

async function initShortcutsGlass() {
    if (shortcutsGlass) {
        shortcutsGlass.destroy();
        shortcutsGlass = null;
    }
    const tiles = Array.from(shortcutsRoot.children).filter(el => el.classList.contains('shortcut'));
    if (tiles.length === 0) return;
    await waitForWallpaperReady(shortcutsRoot);
    shortcutsGlass = await LiquidGlass.init({
        root: shortcutsRoot,
        glassElements: tiles,
        defaults: GLASS_SHORTCUT_DEFAULTS,
        skipContentCapture: true
    });
    document.body.classList.add('lg-shortcuts-active');
}

async function initFloatingNotesGlass() {
    if (!isFloatingNotesVisible) return;
    if (floatingNotesGlass) {
        floatingNotesGlass.destroy();
        floatingNotesGlass = null;
    }
    const cards = Array.from(floatingNotesRoot.children).filter(el => el.classList.contains('floating-note'));
    if (cards.length === 0) return;
    await waitForWallpaperReady(floatingNotesRoot);
    floatingNotesGlass = await LiquidGlass.init({
        root: floatingNotesRoot,
        glassElements: cards,
        defaults: { ...GLASS_PANEL_DEFAULTS, blurAmount: 0.34, cornerRadius: 14, zRadius: 20, brightness: -0.24 },
        skipContentCapture: true
    });
    document.body.classList.add('lg-notes-active');
    cards.forEach(el => syncGlassDuringTransition(floatingNotesGlass, el, 360));
}

// ==========================================
// 1. DOM ELEMENTS
// ==========================================
const toggleBtn = document.getElementById('toggle-grid');
const modal = document.getElementById('add-modal');
const modalCard = document.getElementById('add-modal-card');
const modalTitle = document.getElementById('modal-title');
const inputName = document.getElementById('site-name');
const inputUrl = document.getElementById('site-url');
const inputIcon = document.getElementById('site-icon'); 
const btnCancel = document.getElementById('btn-cancel');
const btnSave = document.getElementById('btn-save');
const contextMenu = document.getElementById('context-menu');
const ctxEdit = document.getElementById('ctx-edit');
const ctxRemove = document.getElementById('ctx-remove');

// ==========================================
// 2. NOTES MANAGER
// ==========================================
const notesTrigger = document.getElementById('notes-trigger');
const notesPanel = document.getElementById('notes-panel');
const listContainer = document.getElementById('notes-list-container');
const btnNewNote = document.getElementById('btn-new-note');
const btnCancelNote = document.getElementById('btn-cancel-note');
const btnSaveNote = document.getElementById('btn-save-note');
const editorTitle = document.getElementById('editor-title');
const editorBody = document.getElementById('editor-body');
const editorColor = document.getElementById('editor-color');

// Floating Home UI
const notesHomeBtn = document.getElementById('notes-home-btn');
let isFloatingNotesVisible = localStorage.getItem('floatingNotesVisible') === 'true';

if (isFloatingNotesVisible) {
    notesHomeBtn.classList.add('active');
    floatingNotesRoot.classList.add('active');
}

notesHomeBtn.onclick = () => {
    isFloatingNotesVisible = !isFloatingNotesVisible;
    localStorage.setItem('floatingNotesVisible', isFloatingNotesVisible);
    notesHomeBtn.classList.toggle('active', isFloatingNotesVisible);
    floatingNotesRoot.classList.toggle('active', isFloatingNotesVisible);
    if (isFloatingNotesVisible) {
        if (!floatingNotesGlass) {
            initFloatingNotesGlass();
        } else {
            floatingNotesRoot.querySelectorAll('.floating-note').forEach(el => {
                syncGlassDuringTransition(floatingNotesGlass, el, 380);
            });
        }
    }
};

let appNotes = JSON.parse(localStorage.getItem('myAppNotes')) || [];
let currentEditingId = null;

// Custom Confirmation Modal
const confirmOverlay = document.getElementById('note-confirm-overlay');
const btnConfirmCancel = document.getElementById('btn-confirm-cancel');
const btnConfirmDelete = document.getElementById('btn-confirm-delete');
let noteToDelete = null;

btnConfirmCancel.onclick = () => {
    confirmOverlay.classList.remove('active');
    noteToDelete = null;
};

btnConfirmDelete.onclick = () => {
    if (noteToDelete) {
        appNotes = appNotes.filter(n => n.id !== noteToDelete);
        localStorage.setItem('myAppNotes', JSON.stringify(appNotes));
        renderNotesList();
        renderFloatingNotes();
    }
    confirmOverlay.classList.remove('active');
    noteToDelete = null;
};

notesTrigger.addEventListener('mouseenter', () => {
    notesPanel.classList.add('active');
    syncMainGlass(notesPanel);
});
notesPanel.addEventListener('mouseleave', () => {
    if (!notesPanel.classList.contains('editing') && !confirmOverlay.classList.contains('active') && document.activeElement !== editorBody && document.activeElement !== editorTitle) {
        notesPanel.classList.remove('active');
        syncMainGlass(notesPanel);
        document.querySelectorAll('.note-item').forEach(el => el.classList.remove('expanded'));
    }
});

// Custom Dropdowns Logic
function setupDropdown(dropdownId, selectedId, optionsId, command) {
    const dropdown = document.getElementById(dropdownId);
    const selected = document.getElementById(selectedId);
    const options = document.getElementById(optionsId);

    selected.onclick = (e) => {
        document.querySelectorAll('.custom-dropdown').forEach(d => {
            if (d !== dropdown) d.classList.remove('active');
        });
        dropdown.classList.toggle('active');
    };

    options.querySelectorAll('.dropdown-item').forEach(item => {
        item.onclick = (e) => {
            selected.textContent = item.textContent;
            dropdown.classList.remove('active');
            if (command) {
                document.execCommand(command, false, item.dataset.val);
                editorBody.focus();
            }
        };
    });
}
setupDropdown('font-dropdown', 'font-selected', 'font-options', 'fontName');
setupDropdown('size-dropdown', 'size-selected', 'size-options', 'fontSize');

document.addEventListener('click', (e) => {
    if (!e.target.closest('.custom-dropdown')) {
        document.querySelectorAll('.custom-dropdown').forEach(d => d.classList.remove('active'));
    }
});

// RTE Buttons
document.querySelectorAll('.rte-btn').forEach(btn => {
    btn.onclick = (e) => {
        e.preventDefault();
        const command = btn.dataset.command;
        document.execCommand(command, false, null);
        editorBody.focus();
    };
});

editorColor.addEventListener('input', (e) => {
    document.execCommand('foreColor', false, e.target.value);
    editorBody.focus();
});

function openEditor(noteId = null) {
    notesPanel.classList.add('editing');
    if (noteId) {
        const note = appNotes.find(n => n.id === noteId);
        currentEditingId = note.id;
        editorTitle.value = note.title;
        editorBody.innerHTML = note.body;
    } else {
        currentEditingId = null;
        editorTitle.value = '';
        editorBody.innerHTML = '';
    }
    editorTitle.focus();
}

function closeEditor() {
    notesPanel.classList.remove('editing');
    currentEditingId = null;
    if (!notesPanel.matches(':hover')) {
        notesPanel.classList.remove('active');
        syncMainGlass(notesPanel);
    }
}

btnNewNote.onclick = () => openEditor(null);
btnCancelNote.onclick = closeEditor;

btnSaveNote.onclick = () => {
    const title = editorTitle.value.trim() || 'Untitled Note';
    const body = editorBody.innerHTML;

    if (currentEditingId) {
        const index = appNotes.findIndex(n => n.id === currentEditingId);
        appNotes[index] = { ...appNotes[index], title, body, date: Date.now() };
    } else {
        appNotes.push({ id: Date.now().toString(), title, body, date: Date.now() });
    }
    
    appNotes.sort((a, b) => b.date - a.date);
    localStorage.setItem('myAppNotes', JSON.stringify(appNotes));
    renderNotesList();
    renderFloatingNotes();
    closeEditor();
};

function deleteNoteRequest(id) {
    noteToDelete = id;
    confirmOverlay.classList.add('active');
}

function renderNotesList() {
    listContainer.innerHTML = '';
    if (appNotes.length === 0) {
        listContainer.innerHTML = '<div style="text-align:center; color:#888; margin-top:20px; font-size:12px;">No notes yet. Click + to create one.</div>';
        return;
    }

    appNotes.forEach(note => {
        const item = document.createElement('div');
        item.className = 'note-item';
        
        // Backwards compatibility for old notes format
        const contentHtml = note.body.includes('<') ? note.body : `<div style="color:${note.color||'white'}; font-family:${note.font||'inherit'}; font-size:${note.size||13}px;">${note.body}</div>`;

        item.innerHTML = `
            <div class="note-title-bar">
                <span>${note.title}</span>
                <span style="font-size:10px; color:#aaa;">▼</span>
            </div>
            <div class="note-dropdown">
                <div class="note-preview-text">${contentHtml || '<i>Empty note</i>'}</div>
                <div class="note-item-actions">
                    <button class="btn-edit">Edit</button>
                    <button class="btn-del">Delete</button>
                </div>
            </div>
        `;

        item.querySelector('.note-title-bar').onclick = () => {
            const isExpanded = item.classList.contains('expanded');
            document.querySelectorAll('.note-item').forEach(el => el.classList.remove('expanded'));
            if (!isExpanded) item.classList.add('expanded');
        };
        item.querySelector('.btn-edit').onclick = () => openEditor(note.id);
        item.querySelector('.btn-del').onclick = () => deleteNoteRequest(note.id);
        listContainer.appendChild(item);
    });
}

function renderFloatingNotes() {
    floatingNotesRoot.querySelectorAll('.floating-note').forEach(el => el.remove());
    appNotes.forEach(note => {
        const item = document.createElement('div');
        item.className = 'floating-note lg-glass';
        const contentHtml = note.body.includes('<') ? note.body : `<div style="color:${note.color||'white'}; font-family:${note.font||'inherit'}; font-size:${note.size||13}px;">${note.body}</div>`;
        item.innerHTML = `
            <div class="floating-note-inner">
                <div class="floating-note-title">
                    <span>${note.title}</span>
                </div>
                <div class="floating-note-content">${contentHtml || '<i>Empty note</i>'}</div>
            </div>
        `;
        item.addEventListener('mouseenter', () => syncGlassDuringTransition(floatingNotesGlass, item, 380));
        item.addEventListener('mouseleave', () => syncGlassDuringTransition(floatingNotesGlass, item, 380));
        floatingNotesRoot.appendChild(item);
    });
    initFloatingNotesGlass();
}

renderNotesList();
renderFloatingNotes();

// ==========================================
// 3. REMINDERS MANAGER (RIGHT SIDE)
// ==========================================
const remindersTrigger = document.getElementById('reminders-trigger-right');
const remindersPanel = document.getElementById('reminders-panel-right');
const remindersStack = document.getElementById('reminders-stack');

const btnModeDuration = document.getElementById('btn-mode-duration');
const btnModeExact = document.getElementById('btn-mode-exact');
const sectionDuration = document.getElementById('section-duration');
const sectionExact = document.getElementById('section-exact');

const remTitle = document.getElementById('reminder-title');
const remDesc = document.getElementById('reminder-desc');
const remHours = document.getElementById('rem-hours');
const remMins = document.getElementById('rem-mins');

let activeMode = 'duration';
let myReminders = JSON.parse(localStorage.getItem('myReminders')) || [];
const circumference = 2 * Math.PI * 19; 

// Custom Time Picker Logic
const timePickerInitDate = new Date();
let selHr = timePickerInitDate.getHours() % 12 || 12;
let selMin = timePickerInitDate.getMinutes();
let selAmPm = timePickerInitDate.getHours() >= 12 ? 'PM' : 'AM';

const dispHr = document.getElementById('disp-hr');
const dispMin = document.getElementById('disp-min');
const dispAmPm = document.getElementById('disp-ampm');
const timeDropdownTrigger = document.getElementById('time-dropdown-trigger');
const customTimeDropdown = document.getElementById('custom-time-dropdown');
const colHr = document.getElementById('col-hr');
const colMin = document.getElementById('col-min');

function padZero(num) { return num < 10 ? '0'+num : num; }

function updateTimeDisplay() {
    dispHr.value = padZero(selHr);
    dispMin.value = padZero(selMin);
    dispAmPm.innerText = selAmPm;
    
    document.querySelectorAll('#col-hr .time-option').forEach(el => {
        el.classList.toggle('active', parseInt(el.dataset.val) === selHr);
    });
    document.querySelectorAll('#col-min .time-option').forEach(el => {
        el.classList.toggle('active', parseInt(el.dataset.val) === selMin);
    });
    document.querySelectorAll('.ampm-opt').forEach(el => {
        el.classList.toggle('active', el.dataset.val === selAmPm);
    });
}

// Spacers for scroll
const hrTopSpacer = document.createElement('div'); hrTopSpacer.className = 'col-spacer'; colHr.appendChild(hrTopSpacer);
const minTopSpacer = document.createElement('div'); minTopSpacer.className = 'col-spacer'; colMin.appendChild(minTopSpacer);

for (let i = 1; i <= 12; i++) {
    const opt = document.createElement('div');
    opt.className = 'time-option';
    opt.dataset.val = i;
    opt.innerText = padZero(i);
    opt.onclick = (e) => { e.stopPropagation(); selHr = i; updateTimeDisplay(); };
    colHr.appendChild(opt);
}
for (let i = 0; i < 60; i++) {
    const opt = document.createElement('div');
    opt.className = 'time-option';
    opt.dataset.val = i;
    opt.innerText = padZero(i);
    opt.onclick = (e) => { e.stopPropagation(); selMin = i; updateTimeDisplay(); };
    colMin.appendChild(opt);
}

const hrBotSpacer = document.createElement('div'); hrBotSpacer.className = 'col-spacer'; colHr.appendChild(hrBotSpacer);
const minBotSpacer = document.createElement('div'); minBotSpacer.className = 'col-spacer'; colMin.appendChild(minBotSpacer);

document.querySelectorAll('.ampm-opt').forEach(el => {
    el.onclick = (e) => { e.stopPropagation(); selAmPm = el.dataset.val; updateTimeDisplay(); };
});

timeDropdownTrigger.onclick = (e) => {
    e.stopPropagation();
    customTimeDropdown.classList.toggle('active');
};

document.addEventListener('click', (e) => {
    if (!timeDropdownTrigger.contains(e.target) && !customTimeDropdown.contains(e.target)) {
        customTimeDropdown.classList.remove('active');
    }
});

// Manual Input Handling
dispHr.onclick = (e) => { e.stopPropagation(); dispHr.select(); };
dispMin.onclick = (e) => { e.stopPropagation(); dispMin.select(); };

dispHr.onchange = () => {
    let val = parseInt(dispHr.value) || 12;
    if (val < 1) val = 12;
    if (val > 12) val = 12;
    selHr = val;
    updateTimeDisplay();
};

dispMin.onchange = () => {
    let val = parseInt(dispMin.value) || 0;
    if (val < 0) val = 0;
    if (val > 59) val = 59;
    selMin = val;
    updateTimeDisplay();
};

dispAmPm.onclick = (e) => {
    e.stopPropagation();
    selAmPm = selAmPm === 'AM' ? 'PM' : 'AM';
    updateTimeDisplay();
};

updateTimeDisplay();
// Calendar Logic
const calMonthYear = document.getElementById('cal-month-year');
const calDaysGrid = document.getElementById('cal-days-grid');
const calPrev = document.getElementById('cal-prev');
const calNext = document.getElementById('cal-next');

let calCurrentDate = new Date();
let calActiveMonth = calCurrentDate.getMonth();
let calActiveYear = calCurrentDate.getFullYear();
let selectedCalDate = new Date(calCurrentDate);

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function renderCalendar() {
    calDaysGrid.innerHTML = '';
    calMonthYear.innerText = `${monthNames[calActiveMonth]} ${calActiveYear}`;
    
    const firstDay = new Date(calActiveYear, calActiveMonth, 1).getDay();
    const daysInMonth = new Date(calActiveYear, calActiveMonth + 1, 0).getDate();
    
    // Adjust first day (Monday = 0, Sunday = 6)
    const startDay = firstDay === 0 ? 6 : firstDay - 1;
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    for (let i = 0; i < startDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-day empty';
        calDaysGrid.appendChild(empty);
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'cal-day';
        dayDiv.innerText = i;
        
        const cellDate = new Date(calActiveYear, calActiveMonth, i);
        
        if (cellDate < today) {
            dayDiv.classList.add('disabled');
        } else {
            dayDiv.onclick = (e) => {
                e.stopPropagation(); // Prevents panel from closing
                selectedCalDate = new Date(calActiveYear, calActiveMonth, i);
                renderCalendar();
            };
        }
        
        if (selectedCalDate.getDate() === i && selectedCalDate.getMonth() === calActiveMonth && selectedCalDate.getFullYear() === calActiveYear) {
            dayDiv.classList.add('selected');
        }
        
        calDaysGrid.appendChild(dayDiv);
    }
}

calPrev.onclick = () => {
    calActiveMonth--;
    if (calActiveMonth < 0) { calActiveMonth = 11; calActiveYear--; }
    renderCalendar();
};

calNext.onclick = () => {
    calActiveMonth++;
    if (calActiveMonth > 11) { calActiveMonth = 0; calActiveYear++; }
    renderCalendar();
};

renderCalendar();

remindersTrigger.addEventListener('mouseenter', () => {
    remindersPanel.classList.add('active');
    remindersStack.classList.add('shifted'); 
    syncMainGlass(remindersPanel);
});
remindersPanel.addEventListener('mouseleave', () => {
    if (document.activeElement !== remTitle && document.activeElement !== remDesc && document.activeElement !== remHours && document.activeElement !== remMins) {
        remindersPanel.classList.remove('active');
        remindersStack.classList.remove('shifted');
        syncMainGlass(remindersPanel);
    }
});
document.addEventListener('click', (e) => {
    if (!remindersPanel.contains(e.target) && !remindersTrigger.contains(e.target)) {
        if (remindersPanel.classList.contains('active')) {
            remindersPanel.classList.remove('active');
            remindersStack.classList.remove('shifted');
            syncMainGlass(remindersPanel);
        }
    }
});

btnModeDuration.onclick = () => {
    activeMode = 'duration';
    btnModeDuration.classList.add('active'); btnModeExact.classList.remove('active');
    sectionDuration.classList.add('active'); sectionExact.classList.remove('active');
};
btnModeExact.onclick = () => {
    activeMode = 'exact';
    btnModeExact.classList.add('active'); btnModeDuration.classList.remove('active');
    sectionExact.classList.add('active'); sectionDuration.classList.remove('active');
};

document.getElementById('btn-cancel-reminder').onclick = () => {
    remTitle.value = ''; remDesc.value = ''; remHours.value = '0'; remMins.value = '15';
};

document.getElementById('btn-save-reminder').onclick = () => {
    const title = remTitle.value.trim() || 'Reminder';
    const desc = remDesc.value.trim();
    let targetMs = 0;
    
    if (activeMode === 'duration') {
        const h = parseInt(remHours.value) || 0;
        const m = parseInt(remMins.value) || 0;
        if (h === 0 && m === 0) return; 
        targetMs = Date.now() + (h * 3600000) + (m * 60000);
    } else {
        let hours = selHr;
        if (selAmPm === 'PM' && hours !== 12) hours += 12;
        if (selAmPm === 'AM' && hours === 12) hours = 0;
        const mins = selMin;

        const targetDate = new Date(selectedCalDate);
        targetDate.setHours(hours, mins, 0, 0);
        
        if (targetDate.getTime() <= Date.now()) {
            const today = new Date();
            if (targetDate.getDate() === today.getDate() && targetDate.getMonth() === today.getMonth() && targetDate.getFullYear() === today.getFullYear()) {
                targetDate.setDate(targetDate.getDate() + 1);
            } else {
                return; // cannot set for a past time on a future/past date
            }
        }
        targetMs = targetDate.getTime();
    }

    myReminders.push({
        id: Date.now().toString(),
        title,
        desc,
        targetTime: targetMs,
        totalDuration: targetMs - Date.now()
    });

    saveReminders();
    renderReminders();
    
    remindersPanel.classList.remove('active');
    remindersStack.classList.remove('shifted');
    syncMainGlass(remindersPanel);
    remTitle.value = ''; remDesc.value = '';
};

function saveReminders() { localStorage.setItem('myReminders', JSON.stringify(myReminders)); }

function removeReminder(id) {
    myReminders = myReminders.filter(r => r.id !== id);
    saveReminders();
    renderReminders();
}

function formatTimeLeft(ms) {
    if (ms <= 0) return "Finished";
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

function renderReminders() {
    remindersStack.innerHTML = '';
    myReminders.forEach(rem => {
        const row = document.createElement('div');
        row.className = 'reminder-row';
        row.id = `rem-row-${rem.id}`;
        
        const endTimeStr = new Date(rem.targetTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const clockSvg = `<svg class="rem-icon-svg" id="icon-${rem.id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`;

        row.innerHTML = `
            <div class="reminder-detail-panel">
                <div class="rem-detail-title">${rem.title}</div>
                ${rem.desc ? `<div class="rem-detail-desc">${rem.desc}</div>` : ''}
                <div class="rem-detail-row-data">
                    <span class="rem-detail-label">End Time</span>
                    <span class="rem-detail-value">${endTimeStr}</span>
                </div>
                <div class="rem-detail-row-data">
                    <span class="rem-detail-label">Time Left</span>
                    <span class="rem-detail-value" id="detail-text-${rem.id}">Calculating...</span>
                </div>
                <div class="rem-detail-actions">
                    <button class="rem-btn-close">Close</button>
                    <button class="rem-btn-delete">Delete</button>
                </div>
            </div>
            
            <div class="reminder-circle-wrapper" id="ring-wrap-${rem.id}">
                <svg class="reminder-ring" viewBox="0 0 44 44">
                    <circle class="ring-bg" cx="22" cy="22" r="19" fill="none"></circle>
                    <circle class="ring-progress" cx="22" cy="22" r="19" fill="none" id="progress-${rem.id}"></circle>
                </svg>
                <div class="reminder-inner-icon" id="icon-container-${rem.id}">
                    ${clockSvg}
                </div>
                <div class="reminder-tooltip">
                    <span class="tooltip-title">${rem.title}</span>
                    <span class="tooltip-time" id="text-${rem.id}">Calculating...</span>
                    <span style="color:#aaa; font-size:10px; margin-top:2px;">Click to view</span>
                </div>
            </div>
        `;

        row.querySelector(`#ring-wrap-${rem.id}`).onclick = () => row.classList.toggle('open');
        row.querySelector('.rem-btn-close').onclick = () => row.classList.remove('open');
        row.querySelector('.rem-btn-delete').onclick = () => removeReminder(rem.id);

        remindersStack.appendChild(row);
    });
    updateRemindersTick();
}

function updateRemindersTick() {
    myReminders.forEach(rem => {
        const remainingMs = rem.targetTime - Date.now();
        const progressCircle = document.getElementById(`progress-${rem.id}`);
        const textLabel = document.getElementById(`text-${rem.id}`);
        const detailTextLabel = document.getElementById(`detail-text-${rem.id}`);
        const rowContainer = document.getElementById(`rem-row-${rem.id}`);
        const iconContainer = document.getElementById(`icon-container-${rem.id}`);
        
        if (!progressCircle || !textLabel || !rowContainer) return;

        if (remainingMs <= 0) {
            progressCircle.style.strokeDashoffset = circumference;
            textLabel.textContent = "Time's up!";
            if (detailTextLabel) detailTextLabel.textContent = "00:00:00";

            if (!rowContainer.classList.contains('finished')) {
                rowContainer.classList.add('finished');
                iconContainer.innerHTML = `<svg class="rem-icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M18 16v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-5 4c0 1.1-.9 2-2 2s-2-.9-2-2h4z"/></svg>`;
            }
        } else {
            const fractionLeft = remainingMs / rem.totalDuration;
            const offset = circumference - (fractionLeft * circumference);
            progressCircle.style.strokeDashoffset = offset;
            
            const formattedTime = formatTimeLeft(remainingMs);
            textLabel.textContent = formattedTime;
            if (detailTextLabel) detailTextLabel.textContent = formattedTime;
        }
    });
}

setInterval(updateRemindersTick, 1000);
renderReminders(); 

// ==========================================
// 4. F1 CALENDAR & COUNTDOWNS
// ==========================================
const f1Widget = document.getElementById('f1-widget');
const f1WidgetText = document.getElementById('f1-widget-text');
const f1Details = document.getElementById('f1-details');
const f1CalendarPanel = document.getElementById('f1-calendar-panel');
const f1CloseBtn = document.getElementById('f1-close-btn');
const f1RestoreBtn = document.getElementById('f1-restore-btn');

// F1 Widget Visibility State
let isF1Visible = localStorage.getItem('f1WidgetVisible') !== 'false';

if (!isF1Visible) {
    f1Widget.classList.add('hidden');
    f1RestoreBtn.classList.add('active');
}

f1CloseBtn.onclick = (e) => {
    e.stopPropagation(); // prevent opening details
    isF1Visible = false;
    localStorage.setItem('f1WidgetVisible', 'false');
    f1Widget.classList.add('hidden');
    f1RestoreBtn.classList.add('active');
    f1Details.classList.remove('active');
    f1CalendarPanel.classList.remove('active');
    syncMainGlass(f1Widget, 300);
    syncMainGlass(f1RestoreBtn, 300);
    syncMainGlass(f1Details, 300);
    syncMainGlass(f1CalendarPanel, 350);
};

f1RestoreBtn.onclick = () => {
    isF1Visible = true;
    localStorage.setItem('f1WidgetVisible', 'true');
    f1Widget.classList.remove('hidden');
    f1RestoreBtn.classList.remove('active');
    syncMainGlass(f1Widget, 300);
    syncMainGlass(f1RestoreBtn, 300);
};

// Verified 2027 FIA F1 Calendar converted to IST (+05:30).
// Session start times are provisional (TBC) until FIA confirms each round and auto-sync via sportstimes/f1.
const f1Calendar2027Default = [
    { name: 'Bahrain GP', tbc: true, date: new Date('2027-03-14T20:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-03-12T17:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-03-12T20:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-03-13T16:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-03-13T21:30:00+05:30') }, { name: "Race", time: new Date('2027-03-14T20:30:00+05:30') } ] },
    { name: 'Saudi Arabian GP', tbc: true, date: new Date('2027-03-21T22:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-03-19T19:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-03-19T22:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-03-20T19:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-03-20T22:30:00+05:30') }, { name: "Race", time: new Date('2027-03-21T22:30:00+05:30') } ] },
    { name: 'Australian GP', tbc: true, date: new Date('2027-04-04T09:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-04-02T07:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-04-02T10:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-04-03T05:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-04-03T10:30:00+05:30') }, { name: "Race", time: new Date('2027-04-04T09:30:00+05:30') } ] },
    { name: 'Japanese GP', tbc: true, date: new Date('2027-04-11T10:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-04-09T08:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-04-09T11:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-04-10T06:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-04-10T11:30:00+05:30') }, { name: "Race", time: new Date('2027-04-11T10:30:00+05:30') } ] },
    { name: 'Chinese GP', tbc: true, date: new Date('2027-04-18T12:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-04-16T09:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-04-16T13:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-04-17T10:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-04-17T12:30:00+05:30') }, { name: "Race", time: new Date('2027-04-18T12:30:00+05:30') } ] },
    { name: 'Miami GP', tbc: true, date: new Date('2027-05-02T22:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-04-30T21:30:00+05:30') }, { name: "Practice 2", time: new Date('2027-05-01T02:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-05-01T23:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-05-02T01:30:00+05:30') }, { name: "Race", time: new Date('2027-05-02T22:30:00+05:30') } ] },
    { name: 'Canadian GP', tbc: true, date: new Date('2027-05-24T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-05-21T22:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-05-22T02:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-05-22T21:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-05-23T01:30:00+05:30') }, { name: "Race", time: new Date('2027-05-24T01:30:00+05:30') } ] },
    { name: 'Monaco GP', tbc: true, date: new Date('2027-06-06T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-06-04T17:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-06-04T20:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-06-05T14:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-06-05T19:30:00+05:30') }, { name: "Race", time: new Date('2027-06-06T18:30:00+05:30') } ] },
    { name: 'Portuguese GP', tbc: true, date: new Date('2027-06-20T19:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-06-18T16:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-06-18T19:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-06-19T16:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-06-19T19:30:00+05:30') }, { name: "Race", time: new Date('2027-06-20T19:30:00+05:30') } ] },
    { name: 'British GP', tbc: true, date: new Date('2027-07-04T19:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-07-02T17:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-07-02T21:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-07-03T16:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-07-03T20:30:00+05:30') }, { name: "Race", time: new Date('2027-07-04T19:30:00+05:30') } ] },
    { name: 'Austrian GP', tbc: true, date: new Date('2027-07-11T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-07-09T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-07-09T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-07-10T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-07-10T19:30:00+05:30') }, { name: "Race", time: new Date('2027-07-11T18:30:00+05:30') } ] },
    { name: 'Belgian GP', tbc: true, date: new Date('2027-07-25T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-07-23T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-07-23T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-07-24T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-07-24T19:30:00+05:30') }, { name: "Race", time: new Date('2027-07-25T18:30:00+05:30') } ] },
    { name: 'Hungarian GP', tbc: true, date: new Date('2027-08-01T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-07-30T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-07-30T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-07-31T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-07-31T19:30:00+05:30') }, { name: "Race", time: new Date('2027-08-01T18:30:00+05:30') } ] },
    { name: 'Italian GP', tbc: true, date: new Date('2027-09-05T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-09-03T16:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-09-03T19:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-09-04T14:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-09-04T19:30:00+05:30') }, { name: "Race", time: new Date('2027-09-05T18:30:00+05:30') } ] },
    { name: 'Spanish GP (Madrid)', tbc: true, date: new Date('2027-09-12T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-09-10T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-09-10T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-09-11T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-09-11T19:30:00+05:30') }, { name: "Race", time: new Date('2027-09-12T18:30:00+05:30') } ] },
    { name: 'Azerbaijan GP', tbc: true, date: new Date('2027-09-26T16:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-09-24T14:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-09-24T17:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-09-25T14:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-09-25T17:30:00+05:30') }, { name: "Race", time: new Date('2027-09-26T16:30:00+05:30') } ] },
    { name: 'Turkish GP', tbc: true, date: new Date('2027-10-03T17:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-10-01T14:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-10-01T17:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-10-02T14:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-10-02T17:30:00+05:30') }, { name: "Race", time: new Date('2027-10-03T17:30:00+05:30') } ] },
    { name: 'Singapore GP', tbc: true, date: new Date('2027-10-10T17:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-10-08T14:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-10-08T18:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-10-09T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-10-09T18:30:00+05:30') }, { name: "Race", time: new Date('2027-10-10T17:30:00+05:30') } ] },
    { name: 'USA GP', tbc: true, date: new Date('2027-10-25T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-10-22T23:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-10-23T02:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-10-23T23:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-10-24T02:30:00+05:30') }, { name: "Race", time: new Date('2027-10-25T01:30:00+05:30') } ] },
    { name: 'Mexican GP', tbc: true, date: new Date('2027-11-01T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-10-30T00:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-10-30T03:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-10-30T23:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-10-31T02:30:00+05:30') }, { name: "Race", time: new Date('2027-11-01T01:30:00+05:30') } ] },
    { name: 'Brazilian GP', tbc: true, date: new Date('2027-11-07T22:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-11-05T21:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-11-06T00:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-11-06T18:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-11-06T23:30:00+05:30') }, { name: "Race", time: new Date('2027-11-07T22:30:00+05:30') } ] },
    { name: 'Las Vegas GP', tbc: true, date: new Date('2027-11-21T09:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-11-19T06:00:00+05:30') }, { name: "Practice 2", time: new Date('2027-11-19T09:30:00+05:30') }, { name: "Practice 3", time: new Date('2027-11-20T06:00:00+05:30') }, { name: "Qualifying", time: new Date('2027-11-20T09:30:00+05:30') }, { name: "Race", time: new Date('2027-11-21T09:30:00+05:30') } ] },
    { name: 'Qatar GP', tbc: true, date: new Date('2027-12-05T21:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-12-03T19:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-12-03T22:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-12-04T18:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-12-04T23:30:00+05:30') }, { name: "Race", time: new Date('2027-12-05T21:30:00+05:30') } ] },
    { name: 'Abu Dhabi GP', tbc: true, date: new Date('2027-12-12T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2027-12-10T15:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2027-12-10T18:00:00+05:30') }, { name: "Sprint Race", time: new Date('2027-12-11T14:30:00+05:30') }, { name: "Qualifying", time: new Date('2027-12-11T19:30:00+05:30') }, { name: "Race", time: new Date('2027-12-12T18:30:00+05:30') } ] }
];

const F1_2027_SYNC_URL = 'https://raw.githubusercontent.com/sportstimes/f1/main/_db/f1/2027.json';
const F1_CACHE_KEY = 'f1Calendar2027Cache';
const F1_CACHE_TTL = 24 * 60 * 60 * 1000;

let f1Calendar2027 = f1Calendar2027Default;

function parseRemoteF1Calendar(rawData) {
    if (!rawData || !Array.isArray(rawData.races) || rawData.races.length === 0) return null;
    const sessionLabels = {
        fp1: 'Practice 1',
        fp2: 'Practice 2',
        fp3: 'Practice 3',
        sprintQualifying: 'Sprint Quali',
        sprint: 'Sprint Race',
        qualifying: 'Qualifying',
        gp: 'Race'
    };
    const nameOverrides = { 'United States': 'USA GP', 'Spanish': 'Spanish GP (Madrid)' };

    return rawData.races.map(race => {
        const sessions = Object.entries(race.sessions || {})
            .filter(([key, val]) => sessionLabels[key] && val)
            .map(([key, val]) => ({ name: sessionLabels[key], time: new Date(val) }))
            .sort((a, b) => a.time - b.time);
        const gpSession = sessions.find(s => s.name === 'Race');
        return {
            name: nameOverrides[race.name] || `${race.name} GP`,
            tbc: Boolean(race.tbc),
            date: gpSession ? gpSession.time : new Date(race.sessions.gp),
            sessions
        };
    });
}

function loadCachedF1Calendar() {
    try {
        const cached = JSON.parse(localStorage.getItem(F1_CACHE_KEY));
        if (cached && cached.data) {
            const parsed = parseRemoteF1Calendar(cached.data);
            if (parsed) f1Calendar2027 = parsed;
            return cached.fetchedAt || 0;
        }
    } catch (e) { /* ignore corrupt cache */ }
    return 0;
}

async function syncF1Calendar2027() {
    const lastFetched = loadCachedF1Calendar();
    if (Date.now() - lastFetched < F1_CACHE_TTL) return;
    try {
        const res = await fetch(F1_2027_SYNC_URL);
        if (!res.ok) return;
        const data = await res.json();
        const parsed = parseRemoteF1Calendar(data);
        if (parsed) {
            f1Calendar2027 = parsed;
            localStorage.setItem(F1_CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }));
            updateF1Countdown();
        }
    } catch (e) { /* keep bundled 2027 schedule offline */ }
}

function updateF1Countdown() {
    const now = new Date();
    const nextRace = f1Calendar2027.find(race => race.date.getTime() + 2 * 3600000 > now.getTime());
    
    if (nextRace) {
        const nowDate = now.toDateString();
        const raceDate = nextRace.date.toDateString();
        
        if (nowDate === raceDate) {
            f1WidgetText.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${nextRace.name}</b> is Today!`;
        } else {
            const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            const raceMidnight = new Date(nextRace.date.getFullYear(), nextRace.date.getMonth(), nextRace.date.getDate()).getTime();
            const daysLeft = Math.round((raceMidnight - nowMidnight) / (1000 * 60 * 60 * 24));
            
            if (daysLeft === 1) f1WidgetText.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${nextRace.name}</b> is Tomorrow!`;
            else f1WidgetText.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${daysLeft} days</b> until ${nextRace.name}`;
        }

        f1Details.innerHTML = `
            <div class="f1-title">
                <button class="f1-calendar-btn" id="f1-cal-btn" title="View Full Calendar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </button>
                ${nextRace.name} (IST)
            </div>
        `;
        
        nextRace.sessions.forEach(session => {
            const isPast = now > session.time;
            const statusClass = isPast ? 'past-session' : 'future-session';
            const timeString = session.time.toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: true
            });
            
            f1Details.innerHTML += `
                <div class="session-row ${statusClass}">
                    <span class="session-name">${session.name}</span>
                    <span class="session-time f1-time-toggle" data-time="${session.time.getTime()}" data-mode="absolute" data-absolute="${timeString}" style="cursor: pointer; transition: color 0.2s;" title="Click to toggle countdown">${timeString}</span>
                </div>
            `;
        });

        if (nextRace.tbc) {
            f1Details.innerHTML += `<div class="f1-tbc-note">Provisional IST times (FIA TBC)</div>`;
        }
    } else {
        f1WidgetText.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> Season finished...`;
        f1Details.innerHTML = `<div class="f1-title">No upcoming sessions</div>`;
    }

    const calendarList = document.getElementById('f1-calendar-list');
    if (calendarList) {
        calendarList.innerHTML = '';
        f1Calendar2027.forEach(race => {
            const isPast = now > race.date;
            const statusClass = isPast ? 'cal-race-past' : 'cal-race-future';
            const dateStr = race.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short' });
            const isSprint = race.sessions.some(s => s.name === 'Sprint Race');
            const cleanName = race.name.replace(' GP', '').replace(' (Madrid)', '');
            const sprintIcon = isSprint
                ? `<svg class="cal-sprint-icon" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-label="Sprint Weekend"><title>Sprint Weekend</title><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`
                : '';
            
            calendarList.innerHTML += `
                <div class="cal-race-row ${statusClass}">
                    <span class="cal-race-name-wrap">${cleanName}${sprintIcon}</span>
                    <span class="cal-race-date">${dateStr}</span>
                </div>
            `;
        });
    }
    syncMainGlass(f1Widget, 100);
}
loadCachedF1Calendar();
updateF1Countdown();
syncF1Calendar2027();

document.addEventListener('click', (e) => {
    if (e.target.id === 'f1-cal-btn' || e.target.closest('#f1-cal-btn')) {
        e.stopPropagation();
        f1CalendarPanel.classList.toggle('active');
        syncMainGlass(f1CalendarPanel, 380);
    }
    if (e.target.classList.contains('f1-time-toggle')) {
        e.stopPropagation();
        const currentMode = e.target.getAttribute('data-mode');
        e.target.setAttribute('data-mode', currentMode === 'absolute' ? 'countdown' : 'absolute');
        updateF1LiveCountdowns();
    }
});

function updateF1LiveCountdowns() {
    document.querySelectorAll('.f1-time-toggle').forEach(el => {
        if (el.getAttribute('data-mode') === 'countdown') {
            const diff = Number(el.getAttribute('data-time')) - Date.now();
            if (diff <= 0) { el.textContent = "Finished"; } 
            else {
                const d = Math.floor(diff / (1000 * 60 * 60 * 24));
                const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const s = Math.floor((diff % (1000 * 60)) / 1000);
                if (d > 0) el.textContent = `in ${d}d ${h}h`;
                else if (h > 0) el.textContent = `in ${h}h ${m}m`;
                else el.textContent = `in ${m}m ${s}s`; 
            }
        } else { el.textContent = el.getAttribute('data-absolute'); }
    });
}
setInterval(updateF1LiveCountdowns, 1000);

f1Widget.addEventListener('click', (e) => { 
    e.stopPropagation(); 
    f1Details.classList.toggle('active');
    syncMainGlass(f1Details, 350);
    if (!f1Details.classList.contains('active') && f1CalendarPanel.classList.contains('active')) {
        f1CalendarPanel.classList.remove('active');
        syncMainGlass(f1CalendarPanel, 350);
    }
});
document.addEventListener('click', (e) => { 
    if (!f1Widget.contains(e.target) && !f1Details.contains(e.target) && !f1CalendarPanel.contains(e.target)) {
        if (f1Details.classList.contains('active')) {
            f1Details.classList.remove('active');
            syncMainGlass(f1Details, 350);
        }
        if (f1CalendarPanel.classList.contains('active')) {
            f1CalendarPanel.classList.remove('active');
            syncMainGlass(f1CalendarPanel, 350);
        }
    }
});

// ==========================================
// 5. SHORTCUT GRID LOGIC
// ==========================================
let activeShortcutIndex = null; 
let isGridVisible = localStorage.getItem('gridVisible') === null ? true : localStorage.getItem('gridVisible') === 'true';

if (!isGridVisible) {
    shortcutsRoot.style.transition = 'none';
    shortcutsRoot.classList.add('hidden');
    toggleBtn.style.opacity = '1';
    setTimeout(() => { shortcutsRoot.style.transition = ''; }, 50);
} else { toggleBtn.style.opacity = '0.65'; }

toggleBtn.onclick = () => {
    isGridVisible = !isGridVisible;
    localStorage.setItem('gridVisible', isGridVisible);
    if (isGridVisible) {
        shortcutsRoot.classList.remove('hidden');
        toggleBtn.style.opacity = '0.65';
        shortcutsRoot.querySelectorAll('.shortcut').forEach(el => syncGlassDuringTransition(shortcutsGlass, el, 460));
    } else {
        shortcutsRoot.classList.add('hidden');
        toggleBtn.style.opacity = '1';
    }
};

let shortcuts = JSON.parse(localStorage.getItem('myShortcuts')) || [
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'YouTube', url: 'https://youtube.com' },
    { name: 'ChatGPT', url: 'https://chatgpt.com' },
    { name: 'Gemini', url: 'https://gemini.google.com' }
];

function renderGrid() {
    shortcutsRoot.querySelectorAll('.shortcut').forEach(el => el.remove());
    shortcuts.forEach((site, index) => {
        const a = document.createElement('a');
        a.href = site.url;
        a.className = 'shortcut lg-glass';
        a.addEventListener('contextmenu', (e) => {
            e.preventDefault(); 
            activeShortcutIndex = index;
            contextMenu.style.left = `${e.clientX}px`;
            contextMenu.style.top = `${e.clientY}px`;
            contextMenu.classList.add('active');
            syncMainGlass(contextMenu, 180);
        });
        let domain = '';
        try { domain = new URL(site.url).hostname; } catch(e) { domain = site.url; }
        const img = document.createElement('img');
        if (site.iconUrl && site.iconUrl.trim() !== "") { img.src = site.iconUrl; } 
        else { img.src = `https://icons.duckduckgo.com/ip3/${domain}.ico`; }
        a.appendChild(img);
        const label = document.createElement('span');
        label.className = 'shortcut-label';
        label.textContent = site.name || domain.replace('www.', '');
        a.appendChild(label);
        shortcutsRoot.appendChild(a);
    });

    const addBtn = document.createElement('div');
    addBtn.className = 'shortcut lg-glass';
    addBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;
    addBtn.onclick = () => openGridModal(false); 
    const addLabel = document.createElement('span');
    addLabel.className = 'shortcut-label';
    addLabel.textContent = 'Add';
    addBtn.appendChild(addLabel);
    shortcutsRoot.appendChild(addBtn);

    initShortcutsGlass();
}

ctxRemove.onclick = () => { if (activeShortcutIndex !== null) { shortcuts.splice(activeShortcutIndex, 1); saveGridData(); renderGrid(); contextMenu.classList.remove('active'); } };
ctxEdit.onclick = () => { if (activeShortcutIndex !== null) { openGridModal(true); contextMenu.classList.remove('active'); } };

document.addEventListener('click', (e) => { if (!e.target.closest('.shortcut') && !e.target.closest('#toggle-grid')) { contextMenu.classList.remove('active'); } });

function openGridModal(isEditing) {
    if (isEditing) {
        const site = shortcuts[activeShortcutIndex];
        modalTitle.textContent = 'Edit Shortcut';
        inputName.value = site.name || '';
        inputUrl.value = site.url;
        inputIcon.value = site.iconUrl || ''; 
    } else {
        activeShortcutIndex = null;
        modalTitle.textContent = 'Add New Shortcut';
        inputName.value = '';
        inputUrl.value = '';
        inputIcon.value = '';
    }
    modal.classList.add('active');
    modalCard.classList.add('active');
    syncMainGlass(modalCard, 280);
    inputName.focus();
}

function closeGridModal() {
    modal.classList.remove('active');
    modalCard.classList.remove('active');
    setTimeout(() => { activeShortcutIndex = null; }, 200);
}
btnCancel.onclick = closeGridModal;
btnSave.onclick = () => {
    let name = inputName.value.trim();
    let url = inputUrl.value.trim();
    let iconUrl = inputIcon.value.trim(); 
    if (url) {
        if (!url.startsWith('http://') && !url.startsWith('https://')) { url = 'https://' + url; }
        if (!name) { name = url.replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0]; }
        if (activeShortcutIndex !== null) { shortcuts[activeShortcutIndex] = { name, url, iconUrl }; }
        else { shortcuts.push({ name, url, iconUrl }); }
        saveGridData(); renderGrid(); closeGridModal();
    }
};
modal.addEventListener('click', (e) => { if (e.target === modal) closeGridModal(); });
inputIcon.addEventListener('keypress', (e) => { if (e.key === 'Enter') btnSave.click(); });
inputUrl.addEventListener('keypress', (e) => { if (e.key === 'Enter') inputIcon.focus(); });
inputName.addEventListener('keypress', (e) => { if (e.key === 'Enter') inputUrl.focus(); });
function saveGridData() { localStorage.setItem('myShortcuts', JSON.stringify(shortcuts)); }

renderGrid();

// ==========================================
// 6. FREE GAMES NOTIFIER (STEAM & EPIC)
// ==========================================
const fgPill = document.getElementById('fg-pill');
const fgPanel = document.getElementById('fg-panel');
const fgRefreshBtn = document.getElementById('fg-refresh-btn');
const fgFilterBar = document.getElementById('fg-filter-bar');
const fgFilterIndicator = document.getElementById('fg-filter-indicator');
const fgList = document.getElementById('fg-list');
const fgLastChecked = document.getElementById('fg-last-checked');
const fgActiveSummary = document.getElementById('fg-active-summary');

const fgPopup = document.getElementById('fg-popup');
const fgPopupImg = document.getElementById('fg-popup-img');
const fgPopupBadge = document.getElementById('fg-popup-badge');
const fgPopupClose = document.getElementById('fg-popup-close');
const fgPopupTitle = document.getElementById('fg-popup-title');
const fgPopupStore = document.getElementById('fg-popup-store');
const fgPopupDesc = document.getElementById('fg-popup-desc');
const fgPopupPrice = document.getElementById('fg-popup-price');
const fgPopupNext = document.getElementById('fg-popup-next');
const fgPopupClaim = document.getElementById('fg-popup-claim');

const FG_SOURCE_KEY = 'freeGamesSource'; // 'both' | 'epic' | 'steam' | 'off'
const FG_SEEN_KEY = 'seenFreeGameIds';
const FG_CACHE_KEY = 'freeGamesCache';
const FG_CACHE_TTL = 30 * 60 * 1000;

let fgSource = localStorage.getItem(FG_SOURCE_KEY) || 'both';
if (!['both', 'epic', 'steam', 'off'].includes(fgSource)) fgSource = 'both';

let seenFreeGameIds = [];
try {
    const parsedSeen = JSON.parse(localStorage.getItem(FG_SEEN_KEY));
    if (Array.isArray(parsedSeen)) seenFreeGameIds = parsedSeen;
} catch (e) { seenFreeGameIds = []; }

let currentFreeGames = [];
let popupQueue = [];
let popupIndex = 0;

function safeUrl(url, fallback) {
    return typeof url === 'string' && /^https:\/\//i.test(url) ? url : fallback;
}

function getFilteredGames(games) {
    if (fgSource === 'off') return [];
    if (fgSource === 'both') return games;
    return games.filter(g => g.store === fgSource);
}

function markGamesAsSeen(ids) {
    if (!ids || ids.length === 0) return;
    const set = new Set(seenFreeGameIds);
    ids.forEach(id => set.add(id));
    seenFreeGameIds = Array.from(set).slice(-100);
    localStorage.setItem(FG_SEEN_KEY, JSON.stringify(seenFreeGameIds));
}

function formatEndDateIST(isoDate) {
    if (!isoDate) return 'Limited time';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return 'Limited time';
    return 'Ends ' + d.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    }) + ' IST';
}

function updateFilterButtonsUI() {
    let activeBtn = null;
    fgFilterBar.querySelectorAll('.fg-filter-btn').forEach(btn => {
        const isActive = btn.dataset.source === fgSource;
        btn.classList.toggle('active', isActive);
        if (isActive) activeBtn = btn;
    });
    if (fgFilterIndicator && activeBtn) {
        fgFilterIndicator.style.width = `${activeBtn.offsetWidth}px`;
        fgFilterIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
    }
    fgPill.classList.toggle('disabled', fgSource === 'off');
}

function renderPopupSlide() {
    const game = popupQueue[popupIndex];
    if (!game) {
        fgPopup.classList.remove('active');
        return;
    }
    fgPopupImg.src = safeUrl(game.thumbnail, '');
    fgPopupImg.style.display = game.thumbnail ? 'block' : 'none';
    fgPopupTitle.textContent = game.title;
    fgPopupDesc.textContent = game.description || '';
    fgPopupStore.textContent = game.store === 'epic' ? 'Epic Games' : 'Steam';
    fgPopupStore.className = `fg-popup-store-text ${game.store === 'epic' ? 'epic' : 'steam'}`;
    fgPopupBadge.textContent = popupQueue.length > 1
        ? `FREE TO CLAIM (${popupIndex + 1}/${popupQueue.length})`
        : 'FREE TO CLAIM';

    fgPopupPrice.innerHTML = '';
    if (game.originalPrice) {
        const strike = document.createElement('s');
        strike.textContent = game.originalPrice;
        fgPopupPrice.appendChild(strike);
    }
    const freeStrong = document.createElement('strong');
    freeStrong.textContent = 'FREE';
    fgPopupPrice.appendChild(freeStrong);
    if (game.endDate) {
        const endSpan = document.createElement('span');
        endSpan.textContent = ` · ${formatEndDateIST(game.endDate)}`;
        fgPopupPrice.appendChild(endSpan);
    }

    fgPopupClaim.href = safeUrl(game.url, game.store === 'epic' ? 'https://store.epicgames.com/en-US/free-games' : 'https://store.steampowered.com/');
    if (popupQueue.length > 1) {
        fgPopupNext.style.display = 'inline-block';
        fgPopupNext.textContent = popupIndex < popupQueue.length - 1 ? 'Next' : 'First';
    } else {
        fgPopupNext.style.display = 'none';
    }
}

function maybeShowOneTimePopup(games) {
    if (fgSource === 'off' || fgPanel.classList.contains('active')) return;
    const filtered = getFilteredGames(games);
    const unseen = filtered.filter(g => !seenFreeGameIds.includes(g.id));
    if (unseen.length === 0) return;

    popupQueue = unseen;
    popupIndex = 0;
    // Mark unseen items as seen on first popup so opening another tab does not repeat the popup.
    markGamesAsSeen(unseen.map(g => g.id));
    renderPopupSlide();
    fgPopup.classList.add('active');
    syncMainGlass(fgPopup, 360);
}

function renderFreeGamesList() {
    const filtered = getFilteredGames(currentFreeGames);
    if (fgSource === 'off' || filtered.length === 0) {
        fgActiveSummary.textContent = fgSource === 'off' ? 'Alerts paused' : 'Steam & Epic Store';
    } else {
        fgActiveSummary.textContent = `${filtered.length} active · Steam & Epic`;
    }

    fgList.innerHTML = '';
    if (fgSource === 'off') {
        const msg = document.createElement('div');
        msg.className = 'fg-empty';
        msg.textContent = 'Free game alerts are disabled. Choose Epic, Steam, or Both above to enable notifications.';
        fgList.appendChild(msg);
        return;
    }

    if (filtered.length === 0) {
        const msg = document.createElement('div');
        msg.className = 'fg-empty';
        msg.textContent = 'No limited-time free games active right now for your selected store.';
        fgList.appendChild(msg);
        return;
    }

    filtered.forEach(game => {
        const row = document.createElement('a');
        row.className = 'fg-item';
        row.href = safeUrl(game.url, '#');
        row.target = '_blank';
        row.rel = 'noopener noreferrer';
        row.title = `Open ${game.title} to claim`;

        const thumb = document.createElement('img');
        thumb.className = 'fg-item-thumb';
        thumb.alt = game.title;
        thumb.src = safeUrl(game.thumbnail, '');
        thumb.onerror = () => { thumb.style.display = 'none'; };

        const info = document.createElement('div');
        info.className = 'fg-item-info';

        const title = document.createElement('div');
        title.className = 'fg-item-title';
        title.textContent = game.title;

        const meta = document.createElement('div');
        meta.className = 'fg-item-meta';

        const storeDot = document.createElement('span');
        storeDot.className = `fg-store-dot ${game.store === 'epic' ? 'epic' : 'steam'}`;
        meta.appendChild(storeDot);

        const storeLabel = document.createElement('span');
        storeLabel.className = 'fg-store-label';
        storeLabel.textContent = game.store === 'epic' ? 'Epic' : 'Steam';
        meta.appendChild(storeLabel);

        if (game.originalPrice) {
            const orig = document.createElement('span');
            orig.textContent = `· ${game.originalPrice} → Free`;
            meta.appendChild(orig);
        } else {
            const freeLbl = document.createElement('span');
            freeLbl.textContent = '· Free to keep';
            meta.appendChild(freeLbl);
        }

        const endLine = document.createElement('div');
        endLine.className = 'fg-item-meta';
        endLine.textContent = formatEndDateIST(game.endDate);

        info.appendChild(title);
        info.appendChild(meta);
        info.appendChild(endLine);

        const arrow = document.createElement('span');
        arrow.className = 'fg-item-arrow';
        arrow.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>`;

        row.appendChild(thumb);
        row.appendChild(info);
        row.appendChild(arrow);
        fgList.appendChild(row);
    });
    syncMainGlass(fgPanel, 120);
}

async function fetchEpicFreeGames() {
    const res = await fetch('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=IN&allowCountries=IN');
    if (!res.ok) throw new Error('Epic API failed');
    const json = await res.json();
    const elements = json?.data?.Catalog?.searchStore?.elements || [];
    const now = Date.now();
    const games = [];

    elements.forEach(el => {
        if (el.status !== 'ACTIVE' || /^mystery game\b/i.test(el.title || '')) return;
        const totalPrice = el.price?.totalPrice;
        if (!totalPrice || totalPrice.discountPrice !== 0) return;

        const offerGroups = el.promotions?.promotionalOffers || [];
        let activeOffer = null;
        for (const group of offerGroups) {
            for (const offer of (group.promotionalOffers || [])) {
                const start = new Date(offer.startDate).getTime();
                const end = new Date(offer.endDate).getTime();
                if (now >= start && now < end && offer.discountSetting?.discountPercentage === 0) {
                    activeOffer = offer;
                    break;
                }
            }
            if (activeOffer) break;
        }
        if (!activeOffer) return;

        const keyImages = el.keyImages || [];
        const imgObj = keyImages.find(k => k.type === 'OfferImageWide')
            || keyImages.find(k => k.type === 'DieselStoreFrontWide')
            || keyImages.find(k => k.type === 'Thumbnail')
            || keyImages.find(k => k.type === 'OfferImageTall');
        const slug = el.catalogNs?.mappings?.[0]?.pageSlug
            || el.offerMappings?.[0]?.pageSlug
            || el.productSlug
            || el.urlSlug;
        const storeUrl = slug
            ? `https://store.epicgames.com/en-US/p/${slug.replace(/\/home$/, '')}`
            : 'https://store.epicgames.com/en-US/free-games';

        games.push({
            id: `epic:${el.id}:${activeOffer.endDate}`,
            store: 'epic',
            title: el.title,
            description: el.description || 'Limited-time free game on Epic Games Store.',
            originalPrice: totalPrice.originalPrice > 0 ? (totalPrice.fmtPrice?.originalPrice || '') : '',
            endDate: activeOffer.endDate,
            thumbnail: imgObj ? imgObj.url : '',
            url: storeUrl
        });
    });

    return games;
}

async function fetchSteamFreeGames() {
    const res = await fetch('https://store.steampowered.com/search/results/?query=&maxprice=free&specials=1&category1=998&json=1');
    if (!res.ok) throw new Error('Steam search failed');
    const json = await res.json();
    const items = (json?.items || []).slice(0, 8);
    const yearMonth = new Date().toISOString().slice(0, 7);

    const resolved = await Promise.all(items.map(async (item) => {
        const match = typeof item.logo === 'string' && item.logo.match(/\/apps\/(\d+)\//);
        if (!match) return null;
        const appId = match[1];
        let details = null;
        try {
            const detRes = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=in&l=english`);
            if (detRes.ok) {
                const detJson = await detRes.json();
                if (detJson?.[appId]?.success) details = detJson[appId].data;
            }
        } catch (e) { /* fallback to search metadata */ }

        if (details && details.price_overview?.discount_percent !== 100) {
            return null;
        }

        return {
            id: `steam:${appId}:${yearMonth}`,
            store: 'steam',
            title: details?.name || item.name,
            description: details?.short_description || 'Limited-time 100% discount on Steam — claim to keep forever.',
            originalPrice: details?.price_overview?.initial_formatted || '',
            endDate: null,
            thumbnail: details?.header_image || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
            url: `https://store.steampowered.com/app/${appId}`
        };
    }));

    return resolved.filter(Boolean);
}

function updateLastCheckedLabel(ts) {
    if (!ts) {
        fgLastChecked.textContent = 'Not checked yet';
        return;
    }
    const timeStr = new Date(ts).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true
    });
    fgLastChecked.textContent = `Checked ${timeStr}`;
}

async function checkFreeGames(forceRefresh = false) {
    updateFilterButtonsUI();
    if (fgSource === 'off') {
        renderFreeGamesList();
        return;
    }

    const wantedStores = fgSource === 'both' ? ['epic', 'steam'] : [fgSource];
    let storeCache = { epic: { fetchedAt: 0, items: [] }, steam: { fetchedAt: 0, items: [] } };
    try {
        const raw = JSON.parse(localStorage.getItem(FG_CACHE_KEY));
        if (raw && raw.epic && raw.steam) storeCache = raw;
    } catch (e) { /* ignore corrupt cache */ }

    const now = Date.now();
    const staleStores = wantedStores.filter(s => forceRefresh || (now - (storeCache[s]?.fetchedAt || 0) >= FG_CACHE_TTL));

    if (staleStores.length === 0) {
        currentFreeGames = [...(storeCache.epic.items || []), ...(storeCache.steam.items || [])];
        const latestCheck = Math.max(...wantedStores.map(s => storeCache[s]?.fetchedAt || 0));
        updateLastCheckedLabel(latestCheck);
        renderFreeGamesList();
        maybeShowOneTimePopup(currentFreeGames);
        return;
    }

    fgRefreshBtn.classList.add('spinning');
    try {
        const nowTs = Date.now();
        await Promise.all(staleStores.map(async (store) => {
            try {
                const items = store === 'epic' ? await fetchEpicFreeGames() : await fetchSteamFreeGames();
                storeCache[store] = { fetchedAt: nowTs, items };
            } catch (e) {
                storeCache[store] = { fetchedAt: nowTs, items: storeCache[store]?.items || [] };
            }
        }));

        localStorage.setItem(FG_CACHE_KEY, JSON.stringify(storeCache));
        currentFreeGames = [...(storeCache.epic.items || []), ...(storeCache.steam.items || [])];
        updateLastCheckedLabel(nowTs);
        renderFreeGamesList();
        maybeShowOneTimePopup(currentFreeGames);
    } finally {
        fgRefreshBtn.classList.remove('spinning');
    }
}

fgPill.addEventListener('click', (e) => {
    e.stopPropagation();
    fgPopup.classList.remove('active');
    fgPanel.classList.toggle('active');
    if (fgPanel.classList.contains('active')) {
        updateFilterButtonsUI();
    }
    syncMainGlass(fgPanel, 300);
});

fgRefreshBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    checkFreeGames(true);
});

fgFilterBar.querySelectorAll('.fg-filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        fgSource = btn.dataset.source;
        localStorage.setItem(FG_SOURCE_KEY, fgSource);
        updateFilterButtonsUI();
        if (fgSource === 'off') {
            fgPopup.classList.remove('active');
            renderFreeGamesList();
        } else {
            checkFreeGames(false);
        }
    });
});

fgPopupClose.addEventListener('click', (e) => {
    e.stopPropagation();
    fgPopup.classList.remove('active');
});

fgPopupNext.addEventListener('click', (e) => {
    e.stopPropagation();
    if (popupQueue.length <= 1) return;
    popupIndex = (popupIndex + 1) % popupQueue.length;
    renderPopupSlide();
});

document.addEventListener('click', (e) => {
    if (!fgPill.contains(e.target) && !fgPanel.contains(e.target)) {
        if (fgPanel.classList.contains('active')) {
            fgPanel.classList.remove('active');
            syncMainGlass(fgPanel, 280);
        }
    }
});

Promise.all([initHudGlass(), initShortcutsGlass(), initPanelsGlass()]);
checkFreeGames(false);