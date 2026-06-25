'use strict';{

HFS.onEvent('fileMenu', ({ menu }) => {

    const all = [...menu]

    const byId = id =>
        all.find(x => x?.id === id)

    const noIdItems =
        all.filter(x => !x?.id)

    const ordered = [

        byId('comment'),
        byId('show'),
        
        byId('reload'),
        byId('list'),
        byId('open'),
        byId('download'),
        

        byId('cut'),
        byId('rename'),
        byId('delete'),

        byId('create-folder'),

        ...noIdItems, // Create file

    ].filter(Boolean)

    menu.length = 0

    for (const item of ordered)
        menu.push(item)

    const used = new Set(ordered)

    for (const item of all) {
        if (!used.has(item))
            menu.push(item)
    }

})

}