'use strict';

const MENU_EVENTS = ['fileMenu', 'folderMenu'];

const GROUPS = [
    ['comment'],                          // 1. Comment
    ['show', 'open'],                     // 2. Show / Open（檔案選單才有）
    ['reload', 'list', 'download'],       // 3. Reload、Get list、Download
    ['create-folder', 'cut', 'rename'],   // 4. Create folder、Cut、Rename
    // delete 不列入分組，最後單獨處理
];

// 各固定分組尾端的分隔線（delete 前面的線另外處理）
const SEPARATOR_AFTER = [
    'comment',
    'open',
    'download',
    'rename',
];

const LAST_ID = 'delete';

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

    // 其餘項目（含無 id 的 Create file、第三方插件項目）放中間
    for (const item of all) {
        if (!used.has(item)) ordered.push(item);
    }

    // delete 先從中間移除，稍後由 DOM 收尾壓到最底
    const last = byId(LAST_ID);
    if (last) {
        const idx = ordered.indexOf(last);
        if (idx !== -1) ordered.splice(idx, 1);
        ordered.push(last); // 陣列上先放最後，DOM 收尾會再確保一次
    }

    menu.length = 0;
    menu.push(...ordered);
}

function scheduleSeparators() {
    requestAnimationFrame(() => setTimeout(insertSeparators, 0));
}

function insertSeparators() {
    const menuEl = document.querySelector('.file-menu');
    if (!menuEl) {
        setTimeout(insertSeparators, 50);
        return;
    }

    menuEl.querySelectorAll('.menu-separator').forEach(el => el.remove());

    // 固定分組之間的分隔線
    for (const id of SEPARATOR_AFTER) {
        const item = menuEl.querySelector('#menu-entry-' + id);
        if (!item) continue;
        if (item.nextElementSibling?.classList.contains('menu-separator')) continue;
        const hr = document.createElement('hr');
        hr.className = 'menu-separator';
        item.after(hr);
    }

    // === 收尾：把 delete 物理移到 .file-menu 最底，並在它前面補一條線 ===
    const del = menuEl.querySelector('#menu-entry-' + LAST_ID);
    if (del) {
        // 先移除可能殘留的「delete 前分隔線」
        const prev = del.previousElementSibling;
        if (prev && prev.classList.contains('menu-separator')) prev.remove();

        // 把 delete 移到最後一個子節點（若它已經是最後就不動）
        if (menuEl.lastElementChild !== del) {
            menuEl.appendChild(del);
        }

        // delete 前面補一條分隔線（若前面不是分隔線）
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