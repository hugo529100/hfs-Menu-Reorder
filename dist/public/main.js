'use strict';

const MENU_EVENTS = ['fileMenu', 'folderMenu'];

const GROUPS = [
    ['comment'],                          // 1. Comment
    ['show', 'open', 'download'],         // 2. Show / Open / Download (Download right below Open)
    ['reload', 'list'],                   // 3. Reload, Get list
    ['create-folder', 'cut', 'copy', 'rename'],   // 4. Create folder, Cut, Copy, Rename (Copy must stay below Cut)
    // delete is not part of a group; it is handled separately at the end
];

const LAST_ID = 'delete';

// Items that can be checked as "shown directly" in the admin panel
// (must match the shownItems options in plugin.js). Unchecked items are collapsed.
// When delete is checked, the finalize logic still pins it to the bottom.
const COLLAPSIBLE_ITEMS = [
    'comment', 'show', 'open', 'download', 'reload', 'list',
    'create-folder', 'create-file', 'cut', 'copy', 'rename',
    'lc-frolist', 'delete',
];

// Read the admin panel settings (HFS injects frontend:true config values into HFS.plugins).
// getPluginConfig must be called synchronously while the script is loading;
// later config changes require a page refresh.
const SETTINGS = (() => {
    let raw = {};
    try {
        raw = HFS.getPluginConfig() || {};
    }
    catch (e) {
        raw = {};
    }

    const shown = Array.isArray(raw.shownItems) ? raw.shownItems : COLLAPSIBLE_ITEMS;
    return {
        enabled: raw.collapse !== false,
        shown: new Set(shown),
        label: typeof raw.collapseLabel === 'string' && raw.collapseLabel.trim()
            ? raw.collapseLabel.trim()
            : 'More',
        keepUnlisted: raw.keepUnlisted !== false,
    };
})();

function reorder(menu) {
    const all = [...menu];
    const byId = id => all.find(x => x?.id === id);
    const used = new Set();
    const ordered = [];

    for (const group of GROUPS) {
        for (const id of group) {
            const item = byId(id);
            if (item) {
                ordered.push(item);
                used.add(item);
            }
        }
    }

    // Remaining items (including Create file without an id, and third-party plugin items) go in the middle
    for (const item of all) {
        if (!used.has(item)) ordered.push(item);
    }

    // Pull delete out of the middle; the DOM finalize step pins it to the bottom
    const last = byId(LAST_ID);
    if (last) {
        const idx = ordered.indexOf(last);
        if (idx !== -1) ordered.splice(idx, 1);
        ordered.push(last); // last in the array too; the DOM finalize step enforces it again
    }

    menu.length = 0;
    menu.push(...ordered);
}

function scheduleSeparators() {
    requestAnimationFrame(() => setTimeout(insertSeparators, 0));
}

function childItem(menuEl, id) {
    return [...menuEl.children].find(el => el.tagName === 'A' && el.id === 'menu-entry-' + id);
}

function menuItemId(el) {
    const m = /^menu-entry-(.+)$/.exec(el.id || '');
    return m ? m[1] : '';
}

// Decide whether a menu item should be collapsed
function shouldCollapse(el) {
    if (!SETTINGS.enabled) return false;
    const id = menuItemId(el);
    if (!COLLAPSIBLE_ITEMS.includes(id)) return !SETTINGS.keepUnlisted; // unlisted items
    return !SETTINGS.shown.has(id);
}

// Move unchecked items into the collapsed row
function applyCollapse(menuEl) {
    if (!SETTINGS.enabled) return;

    const items = [...menuEl.children].filter(el => el.tagName === 'A');
    const hidden = items.filter(shouldCollapse);
    if (!hidden.length) return;

    const box = document.createElement('div');
    box.className = 'menu-collapse';

    // Use an <a> with the same structure as the native menu entries, so HFS
    // styling (layout, hover highlight, label typography) applies unchanged.
    const toggle = document.createElement('a');
    toggle.className = 'menu-collapse-toggle';
    toggle.href = '#';
    toggle.setAttribute('aria-expanded', 'false');

    const arrow = document.createElement('span');
    arrow.className = 'menu-collapse-arrow';
    arrow.setAttribute('aria-hidden', 'true');

    const text = document.createElement('label');
    const title = document.createElement('div');
    title.textContent = SETTINGS.label;
    text.append(title);

    toggle.append(arrow, text);

    const body = document.createElement('div');
    body.className = 'menu-collapse-body';
    hidden.forEach(el => body.append(el));

    box.append(toggle, body);

    const del = childItem(menuEl, LAST_ID);
    if (del) del.before(box);
    else menuEl.append(box);

    toggle.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleCollapse();
    });
    toggle.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            toggleCollapse();
        }
    });

    function toggleCollapse() {
        const open = box.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
    }
}

function insertSeparators() {
    const menuEl = document.querySelector('.file-dialog .file-menu') || document.querySelector('.file-menu');
    if (!menuEl) {
        if (!insertSeparators.tries) insertSeparators.tries = 0;
        if (++insertSeparators.tries <= 20) setTimeout(insertSeparators, 50);
        return;
    }
    insertSeparators.tries = 0;

    // Process each menu only once (keeps the Copy fix and the delete pinning)
    if (menuEl.dataset.menuReorderDone) return;
    menuEl.dataset.menuReorderDone = '1';

    menuEl.querySelectorAll('.menu-separator').forEach(el => el.remove());

    // copy-files returns its Copy entry from the fileMenu handler; HFS appends
    // returned entries after the menu array is reordered. Enforce the visual
    // order here so Copy sits directly below Cut even when copy is appended last.
    const copyItem = childItem(menuEl, 'copy');
    const cutItem = childItem(menuEl, 'cut');
    if (copyItem && cutItem && cutItem.nextElementSibling !== copyItem) {
        cutItem.after(copyItem);
    }

    // Collapse first, then draw separators, so separators only consider visible items
    applyCollapse(menuEl);

    // Separators between fixed groups: one line after the last existing item of each group
    for (const group of GROUPS) {
        let last = null;
        for (const id of group) {
            const item = childItem(menuEl, id);
            if (!item) continue;
            if (!last || (last.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING)) {
                last = item;
            }
        }
        if (!last) continue;
        const hr = document.createElement('hr');
        hr.className = 'menu-separator';
        last.after(hr);
    }

    // === Finalize: physically move delete to the bottom of .file-menu and add a line before it ===
    const del = childItem(menuEl, LAST_ID);
    if (del) {
        // Remove a leftover "separator before delete"
        const prev = del.previousElementSibling;
        if (prev && prev.classList.contains('menu-separator')) prev.remove();

        // Move delete to the last child node (no-op if it is already last)
        if (menuEl.lastElementChild !== del) {
            menuEl.appendChild(del);
        }

        // Add a separator before delete (unless one is already there)
        const before = del.previousElementSibling;
        if (before && !before.classList.contains('menu-separator')) {
            const hr = document.createElement('hr');
            hr.className = 'menu-separator';
            del.before(hr);
        }
    }
}

for (const evt of MENU_EVENTS) {
    HFS.onEvent(evt, ({ menu }) => {
        reorder(menu);
        scheduleSeparators();
    });
}
