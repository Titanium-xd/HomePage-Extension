// ==========================================
// 1. DOM ELEMENTS
// ==========================================
const gridContainer = document.getElementById('grid-container');
const toggleBtn = document.getElementById('toggle-grid');
const grid = document.getElementById('shortcut-grid');
const modal = document.getElementById('add-modal');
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
const floatingNotesStack = document.getElementById('floating-notes-stack');
let isFloatingNotesVisible = localStorage.getItem('floatingNotesVisible') === 'true';

if (isFloatingNotesVisible) {
    notesHomeBtn.classList.add('active');
    floatingNotesStack.classList.add('active');
}

notesHomeBtn.onclick = () => {
    isFloatingNotesVisible = !isFloatingNotesVisible;
    localStorage.setItem('floatingNotesVisible', isFloatingNotesVisible);
    notesHomeBtn.classList.toggle('active', isFloatingNotesVisible);
    floatingNotesStack.classList.toggle('active', isFloatingNotesVisible);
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
});
notesPanel.addEventListener('mouseleave', () => {
    if (!notesPanel.classList.contains('editing') && !confirmOverlay.classList.contains('active') && document.activeElement !== editorBody && document.activeElement !== editorTitle) {
        notesPanel.classList.remove('active');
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
    floatingNotesStack.innerHTML = '';
    appNotes.forEach(note => {
        const item = document.createElement('div');
        item.className = 'floating-note';
        const contentHtml = note.body.includes('<') ? note.body : `<div style="color:${note.color||'white'}; font-family:${note.font||'inherit'}; font-size:${note.size||13}px;">${note.body}</div>`;
        item.innerHTML = `
            <div class="floating-note-title">
                <span>${note.title}</span>
            </div>
            <div class="floating-note-content">${contentHtml || '<i>Empty note</i>'}</div>
        `;
        floatingNotesStack.appendChild(item);
    });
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
const remExact = document.getElementById('rem-exact-time');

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
});
remindersPanel.addEventListener('mouseleave', () => {
    if (document.activeElement !== remTitle && document.activeElement !== remDesc && document.activeElement !== remHours && document.activeElement !== remMins && document.activeElement !== remExact) {
        remindersPanel.classList.remove('active');
        remindersStack.classList.remove('shifted');
    }
});
document.addEventListener('click', (e) => {
    if (!remindersPanel.contains(e.target) && !remindersTrigger.contains(e.target)) {
        remindersPanel.classList.remove('active');
        remindersStack.classList.remove('shifted');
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
const f1Container = document.getElementById('f1-container');
const f1WidgetWrapper = document.getElementById('f1-widget-wrapper');
const f1Widget = document.getElementById('f1-widget');
const f1Details = document.getElementById('f1-details');
const f1CloseBtn = document.getElementById('f1-close-btn');
const f1RestoreBtn = document.getElementById('f1-restore-btn');

// F1 Widget Visibility State
let isF1Visible = localStorage.getItem('f1WidgetVisible') !== 'false';

if (!isF1Visible) {
    f1Container.style.display = 'none';
    f1RestoreBtn.classList.add('active');
}

f1CloseBtn.onclick = (e) => {
    e.stopPropagation(); // prevent opening details
    isF1Visible = false;
    localStorage.setItem('f1WidgetVisible', 'false');
    f1Container.style.display = 'none';
    f1RestoreBtn.classList.add('active');
    f1Details.classList.remove('active');
    document.getElementById('f1-calendar-panel').classList.remove('active');
};

f1RestoreBtn.onclick = () => {
    isF1Visible = true;
    localStorage.setItem('f1WidgetVisible', 'true');
    f1Container.style.display = 'flex'; // it's flex-direction column
    f1RestoreBtn.classList.remove('active');
};

const f1Calendar2026 = [
    { name: 'Australian GP', date: new Date('2026-03-08T09:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-03-06T07:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-03-06T10:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-03-07T07:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-03-07T10:30:00+05:30') }, { name: "Race", time: new Date('2026-03-08T09:30:00+05:30') } ] },
    { name: 'Chinese GP', date: new Date('2026-03-15T12:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-03-13T09:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-03-13T13:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-03-14T08:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-03-14T12:30:00+05:30') }, { name: "Race", time: new Date('2026-03-15T12:30:00+05:30') } ] },
    { name: 'Japanese GP', date: new Date('2026-03-29T10:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-03-27T08:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-03-27T11:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-03-28T08:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-03-28T11:30:00+05:30') }, { name: "Race", time: new Date('2026-03-29T10:30:00+05:30') } ] },
    { name: 'Bahrain GP', date: new Date('2026-04-12T20:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-04-10T18:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-04-10T21:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-04-11T18:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-04-11T21:30:00+05:30') }, { name: "Race", time: new Date('2026-04-12T20:30:00+05:30') } ] },
    { name: 'Saudi Arabian GP', date: new Date('2026-04-19T22:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-04-17T19:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-04-17T22:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-04-18T19:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-04-18T22:30:00+05:30') }, { name: "Race", time: new Date('2026-04-19T22:30:00+05:30') } ] },
    { name: 'Miami GP', date: new Date('2026-05-04T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-05-01T22:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-05-02T02:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-05-02T21:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-05-03T01:30:00+05:30') }, { name: "Race", time: new Date('2026-05-04T01:30:00+05:30') } ] },
    { name: 'Canadian GP', date: new Date('2026-05-25T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-05-22T23:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-05-23T03:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-05-23T21:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-05-24T01:30:00+05:30') }, { name: "Race", time: new Date('2026-05-25T01:30:00+05:30') } ] },
    { name: 'Monaco GP', date: new Date('2026-06-07T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-06-05T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-06-05T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-06-06T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-06-06T19:30:00+05:30') }, { name: "Race", time: new Date('2026-06-07T18:30:00+05:30') } ] },
    { name: 'Spanish GP', date: new Date('2026-06-14T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-06-12T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-06-12T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-06-13T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-06-13T19:30:00+05:30') }, { name: "Race", time: new Date('2026-06-14T18:30:00+05:30') } ] },
    { name: 'Austrian GP', date: new Date('2026-06-28T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-06-26T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-06-26T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-06-27T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-06-27T19:30:00+05:30') }, { name: "Race", time: new Date('2026-06-28T18:30:00+05:30') } ] },
    { name: 'British GP', date: new Date('2026-07-05T19:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-07-03T17:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-07-03T21:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-07-04T16:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-07-04T20:30:00+05:30') }, { name: "Race", time: new Date('2026-07-05T19:30:00+05:30') } ] },
    { name: 'Belgian GP', date: new Date('2026-07-19T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-07-17T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-07-17T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-07-18T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-07-18T19:30:00+05:30') }, { name: "Race", time: new Date('2026-07-19T18:30:00+05:30') } ] },
    { name: 'Hungarian GP', date: new Date('2026-07-26T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-07-24T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-07-24T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-07-25T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-07-25T19:30:00+05:30') }, { name: "Race", time: new Date('2026-07-26T18:30:00+05:30') } ] },
    { name: 'Dutch GP', date: new Date('2026-08-23T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-08-21T16:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-08-21T20:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-08-22T15:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-08-22T19:30:00+05:30') }, { name: "Race", time: new Date('2026-08-23T18:30:00+05:30') } ] },
    { name: 'Italian GP', date: new Date('2026-09-06T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-09-04T16:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-09-04T19:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-09-05T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-09-05T19:30:00+05:30') }, { name: "Race", time: new Date('2026-09-06T18:30:00+05:30') } ] },
    { name: 'Spanish GP (Madrid)', date: new Date('2026-09-13T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-09-11T17:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-09-11T20:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-09-12T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-09-12T19:30:00+05:30') }, { name: "Race", time: new Date('2026-09-13T18:30:00+05:30') } ] },
    { name: 'Azerbaijan GP', date: new Date('2026-09-26T16:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-09-24T14:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-09-24T17:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-09-25T14:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-09-25T17:30:00+05:30') }, { name: "Race", time: new Date('2026-09-26T16:30:00+05:30') } ] },
    { name: 'Singapore GP', date: new Date('2026-10-11T17:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-10-09T14:00:00+05:30') }, { name: "Sprint Quali", time: new Date('2026-10-09T18:00:00+05:30') }, { name: "Sprint Race", time: new Date('2026-10-10T14:30:00+05:30') }, { name: "Qualifying", time: new Date('2026-10-10T18:30:00+05:30') }, { name: "Race", time: new Date('2026-10-11T17:30:00+05:30') } ] },
    { name: 'USA GP', date: new Date('2026-10-26T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-10-23T23:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-10-24T02:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-10-24T23:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-10-25T02:30:00+05:30') }, { name: "Race", time: new Date('2026-10-26T01:30:00+05:30') } ] },
    { name: 'Mexican GP', date: new Date('2026-11-02T01:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-10-31T00:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-10-31T03:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-10-31T23:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-11-01T02:30:00+05:30') }, { name: "Race", time: new Date('2026-11-02T01:30:00+05:30') } ] },
    { name: 'Brazilian GP', date: new Date('2026-11-08T22:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-11-06T21:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-11-07T00:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-11-07T20:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-11-07T23:30:00+05:30') }, { name: "Race", time: new Date('2026-11-08T22:30:00+05:30') } ] },
    { name: 'Las Vegas GP', date: new Date('2026-11-22T09:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-11-20T06:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-11-20T09:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-11-21T06:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-11-21T09:30:00+05:30') }, { name: "Race", time: new Date('2026-11-22T09:30:00+05:30') } ] },
    { name: 'Qatar GP', date: new Date('2026-11-29T21:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-11-27T19:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-11-27T22:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-11-28T20:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-11-28T23:30:00+05:30') }, { name: "Race", time: new Date('2026-11-29T21:30:00+05:30') } ] },
    { name: 'Abu Dhabi GP', date: new Date('2026-12-06T18:30:00+05:30'), sessions: [ { name: "Practice 1", time: new Date('2026-12-04T15:00:00+05:30') }, { name: "Practice 2", time: new Date('2026-12-04T18:30:00+05:30') }, { name: "Practice 3", time: new Date('2026-12-05T16:00:00+05:30') }, { name: "Qualifying", time: new Date('2026-12-05T19:30:00+05:30') }, { name: "Race", time: new Date('2026-12-06T18:30:00+05:30') } ] }
];

function updateF1Countdown() {
    const now = new Date();
    const nextRace = f1Calendar2026.find(race => race.date > now);
    
    if (nextRace) {
        const nowDate = now.toDateString();
        const raceDate = nextRace.date.toDateString();
        
        if (nowDate === raceDate) {
            f1Widget.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${nextRace.name}</b> is Today!`;
        } else {
            const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            const raceMidnight = new Date(nextRace.date.getFullYear(), nextRace.date.getMonth(), nextRace.date.getDate()).getTime();
            const daysLeft = Math.round((raceMidnight - nowMidnight) / (1000 * 60 * 60 * 24));
            
            if (daysLeft === 1) f1Widget.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${nextRace.name}</b> is Tomorrow!`;
            else f1Widget.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> <b>${daysLeft} days</b> until ${nextRace.name}`;
        }

        f1Details.innerHTML = `
            <div class="f1-title">
                <button class="f1-calendar-btn" id="f1-cal-btn" title="View Full Calendar">
                    <img src="https://cdn.simpleicons.org/Wolfram/white" style="width: 14px; height: 14px; pointer-events: none;" alt="Cal">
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
    } else {
        f1Widget.innerHTML = `<img src="meteor.svg" style="width:14px; height:14px; filter:invert(1); vertical-align: middle; margin-right: 4px;" alt="F1"> Season finished...`;
        f1Details.innerHTML = `<div class="f1-title">No upcoming sessions</div>`;
    }

    const calendarList = document.getElementById('f1-calendar-list');
    if (calendarList) {
        calendarList.innerHTML = '';
        f1Calendar2026.forEach(race => {
            const isPast = now > race.date;
            const statusClass = isPast ? 'cal-race-past' : 'cal-race-future';
            const dateStr = race.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
            
            // Clean names
            const cleanName = race.name.replace(' GP', '').replace(' (Barcelona)', '').replace(' (Madrid)', '').replace(' (Netherlands)', '').replace(' (Monza)', '').replace(' (Austin)', '');
            
            calendarList.innerHTML += `
                <div class="cal-race-row ${statusClass}">
                    <span style="font-weight: 500; text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${cleanName}</span>
                    <span class="cal-race-date" style="text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${dateStr}</span>
                </div>
            `;
        });
    }
}
updateF1Countdown();

document.addEventListener('click', (e) => {
    if (e.target.id === 'f1-cal-btn' || e.target.closest('#f1-cal-btn')) {
        e.stopPropagation();
        document.getElementById('f1-calendar-panel').classList.toggle('active');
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
    if(!f1Details.classList.contains('active')) document.getElementById('f1-calendar-panel').classList.remove('active');
});
document.addEventListener('click', (e) => { 
    if (!f1Container.contains(e.target)) {
        f1Details.classList.remove('active'); 
        document.getElementById('f1-calendar-panel').classList.remove('active');
    }
});

// ==========================================
// 5. SHORTCUT GRID LOGIC
// ==========================================
let activeShortcutIndex = null; 
let isGridVisible = localStorage.getItem('gridVisible') === null ? true : localStorage.getItem('gridVisible') === 'true';

if (!isGridVisible) {
    gridContainer.style.transition = 'none';
    gridContainer.classList.add('hidden');
    toggleBtn.style.opacity = '1';
    setTimeout(() => { gridContainer.style.transition = 'all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)'; }, 50);
} else { toggleBtn.style.opacity = '0.5'; }

toggleBtn.onclick = () => {
    isGridVisible = !isGridVisible;
    localStorage.setItem('gridVisible', isGridVisible);
    if (isGridVisible) { gridContainer.classList.remove('hidden'); toggleBtn.style.opacity = '0.5'; } 
    else { gridContainer.classList.add('hidden'); toggleBtn.style.opacity = '1'; }
};

let shortcuts = JSON.parse(localStorage.getItem('myShortcuts')) || [
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'YouTube', url: 'https://youtube.com' },
    { name: 'ChatGPT', url: 'https://chatgpt.com' },
    { name: 'Gemini', url: 'https://gemini.google.com' }
];

function renderGrid() {
    grid.innerHTML = ''; 
    shortcuts.forEach((site, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'shortcut-wrapper';
        const a = document.createElement('a');
        a.href = site.url;
        a.className = 'shortcut';
        a.addEventListener('contextmenu', (e) => {
            e.preventDefault(); 
            activeShortcutIndex = index;
            contextMenu.style.left = `${e.clientX}px`;
            contextMenu.style.top = `${e.clientY}px`;
            contextMenu.classList.add('active');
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
        wrapper.appendChild(a);
        wrapper.appendChild(label);
        grid.appendChild(wrapper);
    });

    const addWrapper = document.createElement('div');
    addWrapper.className = 'shortcut-wrapper';
    const addBtn = document.createElement('div');
    addBtn.className = 'shortcut';
    addBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;
    addBtn.onclick = () => openGridModal(false); 
    const addLabel = document.createElement('span');
    addLabel.className = 'shortcut-label';
    addLabel.textContent = 'Add';
    addWrapper.appendChild(addBtn);
    addWrapper.appendChild(addLabel);
    grid.appendChild(addWrapper);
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
    inputName.focus();
}

function closeGridModal() { modal.classList.remove('active'); setTimeout(() => { activeShortcutIndex = null; }, 200); }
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