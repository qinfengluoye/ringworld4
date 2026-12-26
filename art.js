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

/* One decorative inlay is shared by all tabs. Only the outline uses this
   48 × 60 drawing grid. The real icon, label and hit target never move. */
export function railInlay(theme) {
    const paint = 'url(#hwRailPaint)', metal = 'url(#hwRailMetal)';
    const gold = ['#9b6928','#f3d797','#b68442','#ffefbc','#916122'];
    const silver = ['#8c97af','#f9fcff','#8490aa','#dbe2f2','#728099'];
    const gradient=(id,colors)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0.65" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const draw=(colors,body,trim=gold)=>`<svg aria-hidden="true" focusable="false" width="48" height="60" viewBox="0 0 48 60" preserveAspectRatio="none" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs>${gradient('hwRailPaint',colors)}${gradient('hwRailMetal',trim)}</defs>${body}</svg>`;
    const path=(d,fill='none',stroke='none',width=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
    const line=(d,c,w=1)=>path(d,'none',c,w);
    const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const glint=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0-5Q.4-.6 4 0 .4.5 0 5-.4.5-4 0-.4-.6 0-5Z"/>`;
    const corners=piece=>[0,1,2,3].map(n=>`<g transform="translate(${n&1?48:0} ${n&2?60:0}) scale(${n&1?-1:1} ${n&2?-1:1})">${piece}</g>`).join('');
    switch(theme){
    case 'future':
        return draw(['#dbe2f4','#ffffff','#d9deec','#b3bfdc'],
            path('M10 2H38L46 10V50L38 58H10L2 50V10Z',paint,metal,1.3)+
            corners(line('M4.5 18V11L11 4.5H17','#7587af',.9)+dot(17,4.5,1.2,'#6a78a5'))+
            line('M3 25V35M45 25V35','#536593',2)+line('M3 28V32M45 28V32','#fff',.8),silver);
    case 'night':
        return draw(['#242b58','#465488','#292e58'],
            path('M2 22C2-5 46-5 46 22V42Q46 57 24 58Q2 57 2 42Z',paint,'#8086ad',.9)+
            line('M5 19Q7 10 15 7M43 19Q41 10 33 7M13 53Q24 57 35 53','#fbe1ba',.65)+
            glint(24,5,.83,'#ffdf9c')+dot(7,30,1,'#fff1ce')+dot(41,30,1,'#fff1ce'));
    case 'detective':
        return draw(['#d4ad7d','#fff1d4','#e8c699'],
            path('M6 2H36L46 12V54Q46 58 42 58H6Q2 58 2 54V6Q2 2 6 2Z',paint,'#ad7948')+
            '<path d="M6 9V54H42V12L35 6H11" stroke="#9a6542" stroke-dasharray="1.6 2" stroke-width=".8"/>'+
            path('M36 2V12H46Z','#bb8f5d','#916134',.6)+[7,53].map(y=>dot(6,y,2.6,'#694225')+dot(6,y,2,metal)+dot(5.5,y-.6,.6,'#fffbc8')).join(''));
    case 'letter':
        return draw(['#fdfaff','#e6dff6','#d0c6e8'],
            '<rect x="2" y="2" width="44" height="56" rx="5" fill="url(#hwRailPaint)" stroke="#ab9bc8"/>'+
            '<rect x="5" y="5" width="38" height="50" rx="3" stroke="#a391bc" stroke-width=".9" stroke-dasharray="2 2"/>'+
            line('M2 45L12 51M46 45L36 51','#ab99c9',.8)+
            path('M24 58C11 51 24 49 24 54C24 49 37 51 24 58Z','#ac8aaa','#fcf9ff',.65));
    case 'buzz':
        return draw(['#ffe1e6','#f7a0b5','#ec86a1'],
            path('M4 10Q5 5 9 5L38 3Q45 2 45 10L46 46Q46 52 40 52H16L8 58L9 52Q3 52 3 46Z',paint,'#442131',1.6)+
            line('M7 17V12Q7 9 11 9L18 8','#fff7f8',1.6)+glint(40,7,1.28,'#43232e')+glint(40,7,.93,'#ffe199')+
            dot(38,48,1.5,'#fffce8')+dot(34,48,1,'#fffce8'));
    case 'xianxia':
        return draw(['#618c74','#2a6952','#2d5642'],
            path('M24 2Q31 2 35 8Q46 9 44 22Q50 30 44 38Q46 51 35 52Q31 58 24 58Q17 58 13 52Q2 51 4 38Q-2 30 4 22Q2 9 13 8Q17 2 24 2Z',paint,metal,1.6)+
            corners(line('M6.5 21Q5 10 15 10Q18 5.5 22 5.5','#eee6b0',.65))+
            path('M20 3L24 0L28 3L24 7ZM20 57L24 53L28 57L24 60Z',metal));
    case 'crystal':
        return draw(['#fffefb','#faf6f0','#d8d2cb'],
            path('M24 1L46 12V48L24 59L2 48V12Z',paint,metal,1.4)+
            path('M24 2L7 16L3 13ZM45 13V47L40 47ZM24 58L7 47L3 47Z','#b0a699')+
            path('M24 2L41 16L45 13ZM3 13V47L8 47ZM24 58L41 47L45 47Z','#fff')+
            line('M7 16L24 7L41 16V47L24 56L7 47Z','#bba581',.7));
    case 'magazine':
        return draw(['#2e425a','#566b7d','#384c62','#21344a'],
            path('M2 2H46V58H2Z',paint)+line('M5 47V5H25M23 55H43V13','#f5d5a2',.8)+
            path('M2 58L16 54H46V58Z','#fcf8f080')+dot(40,7,3.2,metal)+dot(39.4,6,1.4,'#fffcf3'));
    case 'novel':
        return draw(['#ffe6b8','#ffcc94','#f2ae75'],
            path('M3 8Q3 2 9 2H39Q45 2 45 8V59L24 54L3 59Z',paint,'#c47742',1)+
            '<path d="M6 10V55L24 51L42 55V10" stroke="#fff9e3" stroke-width="1.2" stroke-dasharray="2 2"/>'+
            path('M3 13V8Q3 2 9 2H39Q45 2 45 8V13L42 7H6Z','#cb7e4a')+line('M8 5H40','#ffdaaa',1));
    case 'wuxia':
        return draw(['#191919','#38332d','#1c1817'],
            path('M2 12L10 8L6 6L32 2L27 5L44 4L41 9L46 8L44 20L47 18L45 41L47 40L43 50L46 51L16 56L21 53L4 56L6 49L1 50L3 32L1 34L3 15Z',paint)+
            line('M2 8L23 2M31 4L44 2M7 58L35 54M28 57L46 54M1 23L4 11','#201b19',.9)+
            path('M39 47L46 46V53L39 54Z','#a63626')+line('M41 49L44 48V51H42','#ffe3bd',.75));
    case 'academy':
        return draw(['#0c4e59','#133f4c','#122e43'],
            path('M3 3H45V59L24 55L3 59Z',paint,metal,1.7)+
            line('M6 7V55L24 52L42 55V7M5 6H43','#d9bc77',.7)+line('M2 3H46',metal,2.6)+
            glint(24,55,.87,'#ffe099')+dot(4,3,2,metal)+dot(44,3,2,metal));
    case 'noble':
        return draw(['#e6c89c','#fff4db','#e8c99e'],
            path('M8 2H40Q40 8 46 8V52Q40 52 40 58H8Q8 52 2 52V8Q8 8 8 2Z',paint,metal,1.7)+
            corners(line('M5 20V11Q11 11 11 5H21M5 16C12 10 11 20 7 17','#94632f',.85))+
            path('M21 5L24 2L27 5L24 8ZM21 55L24 52L27 55L24 58Z','#852929','#b28647',.8));
    case 'lily':
        return draw(['#577d86','#376571','#41665d'],
            path('M4 10L28 2L26 5L41 3L40 7Q47 13 45 22L47 18L44 48L33 56L32 54L12 58L16 55L4 55L2 36L1 38Z',paint)+
            line('M2 17L20 4M31 9L42 5M5 53L12 48M34 55L46 45M7 31L3 34','#f0e5ac99',1.3)+
            line('M7 12L16 6M45 15L42 22M3 40L7 34M37 55L45 48','#8eb6b7',1.6)+
            path('M28 56Q17 57 15 52L21 54L20 51L25 53L27 51L28 54L34 51Q33 55 28 56Z','#f2c3cb'));
    case 'sea':
        return draw(['#487fb5','#225788','#174568'],
            '<rect x="2" y="2" width="44" height="56" rx="12" fill="url(#hwRailPaint)" stroke="#689ed0"/>'+
            path('M3 49C16 49 28 58 45 48Q44 57 34 57H14Q5 57 3 49Z','#97cde2')+
            line('M5 51C17 56 32 46 43 51M8 9Q13 4 22 5','#ecf5ff',1.05)+line('M13 55L30 53','#ebf6ff',.65));
    case 'pink':
        return draw(['#fffefe','#f7edee','#f0dbe0'],
            '<rect x="2" y="3" width="44" height="54" rx="11" fill="url(#hwRailPaint)" stroke="#d8bfc5"/>'+
            '<rect x="5" y="6" width="38" height="48" rx="8" stroke="#cfb4bc" stroke-width=".85" stroke-dasharray="1.4 2"/>'+
            path('M24 6C11-6 11 14 24 6C37-6 37 14 24 6Z','#f8e5e8','#bd959c',.9)+
            dot(24,6,2.2,'#fffaf6')+dot(24,54,2.4,'#dec3c7')+dot(24,53.5,1.7,'white'));
    case 'mono':
        return draw(['#fff','#fafafa','#f1f1f1'],
            path('M2 2H46V58H2Z',paint)+line('M3 3V57','#2a2b30',1.8)+
            line('M35 4H43V12M35 56H43V48','#8b8c90',.8));
    default:return '';
    }
}

