exports.repo = "hugo529100/hfs-Menu-Reorder"
exports.version = 1.6
exports.apiRequired = 8.87
exports.description = "Reorder file/folder menu, add visual separators, and collapse unchecked items into a storage row"

exports.frontend_js = "main.js"
exports.frontend_css = "style.css"

exports.configDialog = { sx: { maxWidth: '34em' } }

exports.config = {
    // Admin panel: master switch
    collapse: {
        type: 'boolean',
        label: 'Enable menu storage',
        helperText: 'Checked items are shown directly; unchecked items collapse into a row at the bottom of the menu. Refresh the frontend page after saving.',
        defaultValue: true,
        frontend: true,
    },
    // Items that stay visible; the rest are collapsed
    shownItems: {
        type: 'multiselect',
        label: 'Menu items shown directly',
        helperText: 'Unchecked items are collapsed. Delete stays pinned to the bottom when checked, and is collapsed when unchecked.',
        options: {
            'Comment': 'comment',
            'Show': 'show',
            'Open': 'open',
            'Download': 'download',
            'Reload': 'reload',
            'Get list': 'list',
            'Create folder': 'create-folder',
            'Create file': 'create-file',
            'Cut': 'cut',
            'Copy': 'copy',
            'Rename': 'rename',
            'Freeze List': 'lc-frolist',
            'Delete': 'delete',
        },
        defaultValue: ['cut', 'comment', 'delete', 'lc-frolist'],
        frontend: true,
        showIf: values => values.collapse !== false,
    },
    // Title of the collapsed row
    collapseLabel: {
        type: 'string',
        label: 'Collapsed row title',
        helperText: 'Text displayed on the collapsed row. Default: More.',
        defaultValue: 'More',
        frontend: true,
        showIf: values => values.collapse !== false,
    },
    // How to treat items added by other plugins
    keepUnlisted: {
        type: 'boolean',
        label: 'Show unlisted items (e.g. from other plugins) directly',
        helperText: 'Off by default, so unlisted items are collapsed too. When on, items not listed above are always shown.',
        defaultValue: false,
        frontend: true,
        showIf: values => values.collapse !== false,
    },
}
