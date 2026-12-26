// Local, scalable line icons. All icon names and path data are constants.
const paths={
    cube:'M12 1.6 21.2 7V17L12 22.4 2.8 17V7ZM3 7l4.6 2.7M21 7l-4.6 2.7M12 17v5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 10.7v2.6M10.7 12h2.6',
    paper:'M3 4h17v16H4q-2 0-2-2V5q0-1 1-1ZM6 8h5v3H6zM14 8h3m-3 3h3M6 14h11M6 17h7M22 7v11q0 2-2 2',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C6 5 6 19 12 22 18 19 18 5 12 2Z',
    group:'M15 7.6a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 0 1 8.6 0M2.5 20.5v-1.3a7.7 6.3 0 0 1 15.4 0v1.3ZM17.3 4.2a4 4 0 0 1 .4 7.2M19 14a6 6 0 0 1 3 6h-1.5',
    mountain:'M1.5 19.5 8.2 7l3.5 6L16 4.5l6.5 15H1.5ZM9 19.5l3-6.8m1.3-2.1 2.5 1.5 2.7-2',
    coin:'M8 6a7 3 0 1 0 14 0A7 3 0 1 0 8 6m0 0v5m14-5v9q0 2.5-5 3M22 10q0 2.5-5 3M2 14a6.5 2.8 0 1 0 13 0 6.5 2.8 0 1 0-13 0m0 0v4a6.5 2.8 0 0 0 13 0v-4',
    book:'M2 4q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 5v15',
    fun:'M3 5q4 2 10 0v7c0 5-3 7-5 8-4-2-6-5-6-8zM5 10q1-1.3 2 0m2 0q1-1.3 2 0m-5 4q2 2 4 0M14 4l7-1 1 6a9 9 0 0 1-4 9l-3-1m2-9 2-1m-3 6 3-1',
    eye:'M1.5 12q10.5-16 21 0-10.5 16-21 0M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
    talk:'M21.5 11.5c0 5-5 9-12 8.2L4 22l1.3-4.7C-1 12 2 3 12 3c5 0 9.5 3.5 9.5 8.5ZM7 12h.4m4.3 0h.4m4.4 0h.4',
    shop:'M4.5 3h15l3 6c0 4-5 4-5 0 0 4-5.5 4-5.5 0 0 4-5.5 4-5.5 0 0 4-5 4-5 0l3-6ZM4 12v9h16v-9M9 21v-6h6v6M6.5 9 8 3m9.5 6L16 3m-4 6V3',
    case:'M3 7h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM8 7V4q0-1 1-1h6q1 0 1 1v3M2 11q10 5 20 0m-10 1v3',
    tea:'M3 9h15v4q0 7-7 7h-1q-7 0-7-7zM18 10q5-1 4 3-1 3-5 3M7 2q-2 2 0 4m5-4q-2 2 0 4M2 22h18',
    special:'M10 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9Zm9-2v6m-3-3h6m-3 13v5m-2.5-2.5h5',
    ink:'M4 3h15a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2ZM3 14l9-3V3m0 8 9-3m-9 3 3 10M6.5 7.5h2m7.5 7 1.5 1.5',
    rise:'M3 17l6-6 4 4 8-9m-6 0h6v6',
    humor:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M6.5 10q1.7-2.8 3.4 0M14.1 10q1.7-2.8 3.4 0M7.5 14q4.5 6 9 0',
    emotion:'M12 21C9.2 18.5 2 13.7 2 8.5 2 3 8.5 1.5 12 6.4 15.5 1.5 22 3 22 8.5 22 13.7 14.8 18.5 12 21ZM6.3 11.8h3L11 9l2 5.5 1.7-2.7h3',
    tide:'M2 8q3-4 7 0t7 0q3-3.5 6-.6M2 13q3-4 7 0t7 0q3-3.5 6-.6M2 18q3-4 7 0t7 0q3-3.5 6-.6',
    close:'M5 5l14 14M19 5 5 19',refresh:'M19.5 9A8 8 0 1 0 20 15M20 4v5h-5',
    left:'M15 4l-8 8 8 8',right:'M9 4l8 8-8 8',down:'M5 9l7 7 7-7',check:'M4 13l5 5L20 6',
    time:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0m-10-6v6l4 2',
    flip:'M11.5 2.5 18 5l3 6-4 10a1.2 1.2 0 0 1-1.6.7l-10-4a1 1 0 0 1-.6-1.4l5.1-13a1.2 1.2 0 0 1 1.6-.8ZM18 5l-1.7 4.2L21 11M2 11q-1-6 5-7M4 2.8 7.4 4 6 7.2',
    gear:'M10 2h4l.7 2.5 2 .9 2.4-1.2 2.4 3.3-1.7 2 .4 2 2.4 1-.9 4-2.6.1-1.3 1.7.4 2.4-3.7 1.7-1.6-2h-2l-1.5 2-3.6-1.7.4-2.5L5 16.6l-2.6-.2-.9-4 2.4-1 .4-2.1-1.8-2L5 4.2l2.3 1.2 2-.9L10 2Zm5.6 10a3.6 3.6 0 1 0-7.2 0 3.6 3.6 0 1 0 7.2 0',
    pen:'M4 15l12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M4 15l5 5',
    pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    leaf:'M20 3C17 6 7 2 4 10c-3 8 7 13 13 7 4-4 3-10 3-14ZM2 22l13-12M8 16h5',
    quote:'M9 5Q2 7 2 15v4h7v-7H6q0-3 3-4zm12 0q-7 2-7 10v4h7v-7h-3q0-3 3-4z',
};
export const rail=['paper','globe','group','mountain','coin','book','fun','eye','talk','shop','case','tea','special','ink'];
export function icon(name,size=20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${name==='quote'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.leaf}"/></svg>`;
}
export function landscape(theme) {
    const hills=`<path fill="url(#hwshade)" d="M0 52Q12 50 29 39L37 38 45 32 50 33 63 26 68 26 71 22 76 23 82 20 87 22 92 21 98 24 104 28 108 26 116 31 127 29 143 39 178 32V59H0Z"/>
        <path fill="url(#hwshade)" opacity=".8" d="M15 60 34 51 46 50 58 45 65 44 74 36 84 34 91 30 98 31 102 33 113 27 120 19 123 20 127 16 131 16 137 22 141 23 150 32 170 39 181 36V62H15Z"/>`;
    const water=`<path d="M30 61h53m5 0h50M57 67h22m23-2h40m-80 9h28m7 0h63m-85 3h48m-28 3h15m4 0h16" stroke="#79896c" stroke-width=".6" opacity=".52"/>`;
    const skiff=`<g transform="translate(86 68)" fill="#667562" stroke="#667562" stroke-width=".7"><path d="M-5 1Q7 4 35 0l-5 4H1z"/><path d="M9 1Q10-8 20-5L25 0Z" fill="#abae91"/><path d="M18-23V1m-13-8-9 10m9-9 1 7"/><circle cx="5" cy="-8" r="1.3"/><path d="M19-20v14l6-2Z" fill="#d4ccac"/></g>`;
    const city=`<path fill="url(#hwshade)" d="M28 60V47h8v-8h10v9h5V29h8v12h10v-5h9V20h5v-6h2v6h5v29h4V30h10v9h6V15h8v20h8V22h6v10h8V45h21V63z"/>
        <path d="M33 59q26-2 43-20 26 19 59 0v21M76 39v20M44 57h120" fill="none" stroke="#7e9288" stroke-width="1"/>`;
    const tower=`<g fill="#849582" opacity=".8"><path d="M92 45v-9h7V23l-3 1 7-15 6 15-3-1v9h7V17l-3 1 7-17 6 17-3-1v13h6v-8l5-10 5 11-2-1v21z"/></g>`;
    const pagoda=`<path transform="translate(118 9)" fill="#738675" d="M0-7 1-2 8 1 4 1v3l6 2-6 1v2l9 3-8 1v7h-10v-7l-8-1 9-3V7l-6-1 6-2V1h-4l7-3Z"/>`;
    const orbits=`<g transform="translate(101 35) rotate(-22)"><circle r="21" fill="#c7d3c8"/><path d="M-19-9C-88 0 51 16 52 2Q52-2 20-6M-19-6C-64 1 54 10 49 1" fill="none" stroke="#899f9b" stroke-width="1.4"/></g><path d="m61 19 2 4 4 1-4 1-2 4-1-4-4-1 4-1zM147 50v10m-5-5h10" stroke="#cdb78d" fill="#cdb78d"/>`;
    const dunes=`<path fill="url(#hwshade)" d="M2 70Q66 21 110 46T186 42V80H2Z"/><path fill="#d4c6ae" opacity=".5" d="M60 76Q122 47 180 49v22Z"/><path d="M109 62V47h4v15m-4-7-6-3v-5m10 5 5-3v-7" stroke="#909786" stroke-width="2" fill="none"/>`;
    return `<svg class="banner" viewBox="0 0 180 84" aria-hidden="true"><defs>
        <linearGradient id="hwshade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9aac99"/><stop offset="1" stop-color="#e4e9dc" stop-opacity=".23"/></linearGradient>
        <radialGradient id="hwsun"><stop stop-color="#f6e8bf"/><stop offset="1" stop-color="#efdfb4"/></radialGradient></defs>
        <circle fill="url(#hwsun)" cx="65" cy="15" r="8"/>
        ${theme==='stars'?orbits:theme==='dunes'?dunes:theme==='city'?city+water:
        (theme==='realm'?tower:theme==='peaks'?pagoda:'')+hills+water+(theme==='peaks'?'':skiff)}
        </svg>`;
}
