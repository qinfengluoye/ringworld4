// Read-only SillyTavern adapter. No access to user secrets, no chat writes.
export const context = () => globalThis.SillyTavern?.getContext?.();
const array = a => Array.isArray(a) ? a : [];
export const uid = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
export function chatKey(c) {
    const id = c?.chatId ?? c?.getCurrentChatId?.();
    if (id == null || id === '') return '';
    const owner = c.groupId != null && c.groupId !== '' ? ['group',String(c.groupId)]
        : ['character',c.characters?.[c.characterId]?.avatar || c.name2 || String(c.characterId)];
    return JSON.stringify([...owner,id]);
}
function roster(c) {
    if (c.groupId != null && c.groupId !== '') {
        const ids = array(c.groups?.find(g=>String(g.id)===String(c.groupId))?.members);
        return Object.keys(c.characters||{}).filter(i=>ids.includes(c.characters[i].avatar));
    }
    return c.characters?.[c.characterId] ? [c.characterId] : [];
}
const stem = s => (s||'').replace(/\.[^/.]+$/,'');
function allowed(filter, persons) {
    if (!filter) return true;
    return persons.some(p=>{
        if (!Array.isArray(filter)) {
            const names=array(filter.names), tags=array(filter.tags);
            const hit=names.includes(p.character), has=tags.some(t=>p.tags.includes(t));
            return filter.isExclude ? !hit && !has : (!names.length||hit)&&(!tags.length||tags.every(t=>p.tags.includes(t)));
        }
        const matches = f => f.type==='tag' ? p.tags.includes(f.name) : p[f.type]===f.name;
        const either=filter.filter(f=>!f.state||f.state==='oneOf');
        return (!either.length || either.some(matches)) && filter.every(f=>f.state==='excluded' ? !matches(f) : f.state!=='required'||matches(f));
    });
}
function usable(book,persons) {
    return Object.entries(book?.entries||{}).filter(([,e])=>e && e.disable!==true && e.enabled!==false &&
        e.extensions?.disable!==true && typeof e.content==='string' && e.content.trim() &&
        allowed(e.characterFilter??e.extensions?.character_filter,persons)).map(([slot,e])=>({ref:String(e.uid??e.id??slot),
            label: String(e.comment || e.name || '').trim(),
            keys: array(e.key || e.keys).join('、'), text:e.content.trim(),
        }));
}
export async function readSources(c,extra={}) {
    const ids=roster(c), list=[], warnings=[],missing=[];
    for (const i of ids) {
        if (c.characters[i].shallow && c.unshallowCharacter) {
            try { await c.unshallowCharacter(Number(i)); } catch { missing.push('card:'+c.characters[i].avatar);warnings.push('无法取全角色卡 '+c.characters[i].name); }
        }
    }
    let wi=extra.module;
    if (!wi) {
        try { wi=await import('/scripts/world-info.js'); }
        catch { wi={}; warnings.push('未取得附加书绑定信息，可在下面手选世界书。'); }
    }
    let persona=c.userAvatar;
    if (persona===undefined && !extra.module) {
        try { persona=(await import('/scripts/personas.js')).user_avatar; } catch { /* older versions */ }
    }
    const chars=ids.map(i=>c.characters[i]).filter(Boolean);
    const persons=chars.map(ch=>({character:stem(ch.avatar),tags:array(c.tagMap?.[ch.avatar]),persona}));
    if(!persons.length) persons.push({character:'',tags:[],persona});
    const wanted=new Map(), embedded=[], bookNames=array(c.getWorldInfoNames?.()??wi.world_names);
    function add(name,type) { if (typeof name==='string'&&name && !wanted.has(name)) wanted.set(name,type); }
    for(const ch of chars) {
        const d=ch.data||{};
        const fields=[['身份',d.description||ch.description],['性格',d.personality||ch.personality],['背景',d.scenario||ch.scenario]];
        const entries=fields.filter(([,v])=>typeof v==='string'&&v.trim()).map(([n,v])=>({ref:n,label:ch.name+' · '+n,keys:'',text:v.trim()}));
        if(entries.length) list.push({id:'card:'+ch.avatar,name:ch.name,type:'角色卡',entries,card:true});
        const base=d.extensions?.world;
        add(base,'角色主书');
        const more=array(wi.world_info?.charLore).find(e=>e.name===stem(ch.avatar));
        for (const name of array(more?.extraBooks)) add(name,'角色附加');
        if (d.character_book?.entries) embedded.push({ch,book:d.character_book,base});
    }
    add(c.chatMetadata?.world_info,'聊天专属');
    for(const name of array(extra.manual)) if(bookNames.includes(name)) add(name,'手选');
    const good=new Set();
    for(const [name,type] of wanted) {
        let book;
        try {
            const read=c.loadWorldInfo??wi.loadWorldInfo;
            // Explicit refresh must bypass the ordinary ST in-memory cache.
            if (c.getRequestHeaders&&(extra.fresh||!read)) {
                const r=await fetch('/api/worldinfo/get',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({name}),cache:'no-store'});
                if (r.ok) book=await r.json();
            } else if(read)book=await read(name);
        } catch { /* Report the missing book, never assume it was empty. */ }
        if (!book?.entries) { missing.push('book:'+name);warnings.push('未能读取「'+name+'」'); continue; }
        good.add(name);
        list.push({name,id:'book:'+name,type,entries:usable(book,persons)});
    }
    for(const {ch,book,base} of embedded) {
        if (good.has(base)||good.has(book.name)) continue;
        list.push({name:book.name||ch.name,id:'inline:'+ch.avatar,type:'内嵌书',entries:usable(book,persons)});
    }
    if (!list.some(b=>!b.card&&b.entries.length)) warnings.push('当前没有读到可用的世界书条目。可手选一本，或只参考角色卡。');
    return {list,warnings,missing,other:bookNames.filter(n=>!wanted.has(n)),names:[c.name1,...chars.map(c=>c.name)].filter(Boolean)};
}
// Keep IDs, exclusions and character references stable when earlier entries change.
export function linkSources(next,previous,excluded=[]){
    const old=new Map(),blocked=new Set(excluded),omitted=[];
    const ref=(b,e,i)=>JSON.stringify([b.id,e.ref??String(i)]);
    let serial=previous?.serial||0,added=0,edited=0;
    for(const b of previous?.list||[])b.entries.forEach((e,i)=>{
        const id=e.localId||(b.card?'C':'W')+(old.size+1);
        serial=Math.max(serial,Number(id.slice(1))||0);
        old.set(ref(b,e,i),{e,id,skip:blocked.has(JSON.stringify([b.id,i]))});
    });
    for(const b of next.list)b.entries.forEach((e,i)=>{
        const key=ref(b,e,i),match=old.get(key);
        if(match){
            old.delete(key);
            e.localId=match.id;
            if(match.skip)omitted.push(JSON.stringify([b.id,i]));
            if(['label','keys','text'].some(k=>e[k]!==match.e[k]))edited++;
        }else{
            e.localId=(b.card?'C':'W')+(++serial);
            added++;
        }
    });
    next.serial=serial;
    return {added,edited,removed:old.size,omitted:previous?omitted:excluded};
}
export function material(sources,select,excluded=[],legacy=false) {
    const rows=[],seen=new Set();
    for(const b of sources.list) if (select.includes(b.id)) {
        b.entries.forEach((e,i)=>{
            if(excluded.includes(JSON.stringify([b.id,i])) || seen.has(e.text)) return;
            seen.add(e.text);
            const id=(!legacy&&e.localId)||(b.card?'C':'W')+(rows.length+1);
            rows.push({id,origin:b.name,label:e.label,keys:e.keys,text:e.text});
        });
    }
    return rows;
}
// Time evidence must come from the visible, selected swipe. Keep status text
// and explicit date/time fields, never substitute message/send dates.
export function readable(raw) {
    return String(raw??'').replace(/<(think|thinking|reasoning|analysis|script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
        .replace(/<[^<>\n]{1,300}>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n').trim();
}
const timeMark=/(?:时[间刻辰]|日期|历法|当前时间|剧情时间|时间线|date|time)\s*[】」"：:=｜|> ]|(?:\d{2,4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?|\d{1,2}[:：]\d{2}|[零〇一二三四五六七八九十百廿卅正冬腊元\d]{1,6}[年月][初零〇一二三四五六七八九十百廿卅正冬腊\d]{1,4}[月日]?|[子丑寅卯辰巳午未申酉戌亥](?:时|初|正)|清晨|傍晚|黄昏|深夜|午后|拂晓|破晓|凌晨|上午|下午|午夜|入夜|早晨)/i;
function variableClock(message){
    const sw=message.swipe_id??0;
    const vars=message.variables??message.extra?.variables;
    const v=(Array.isArray(vars)?vars[sw]:vars?.[sw]??vars)?.stat_data;
    if(!v||typeof v!=='object')return '';
    const values=[];
    function find(obj,depth){
        if(depth>3||!obj||typeof obj!=='object')return;
        for(const [key,entry] of Object.entries(obj)){
            if(/^(?:世界|世界状态|环境|场景|全局|当前场景|基础信息|world|scene|environment|时间信息|时间|日期)$/i.test(key)
             && !Array.isArray(entry)&&typeof entry==='object'){find(entry,depth+1);continue;}
            if(!/^(?:当前|世界|剧情|游戏|故事|场景)?(?:日期时间|日期|时辰|时刻|时间|纪年|年月日|date|time|datetime)$/i.test(key))continue;
            const s=Array.isArray(entry)?entry[0]:entry;
            if(typeof s==='string'&&s.length<=80&&s.trim())values.push(key+'：'+s.trim());
        }
    }
    find(v,0);
    return values.slice(0,5).join('　');
}
export function recent(c,count,limit=14000) {
    const selected=[];
    if(!count) return selected;
    for(let i=c.chat.length-1;i>=0&&selected.length<count;i--){
        const m=c.chat[i];
        if(!m||m.is_system||m.is_hidden||m.extra?.isHidden||typeof m.mes!=='string') continue;
        const clock=variableClock(m);
        const text=[readable(m.mes),clock?'本楼状态栏 '+clock:''].filter(Boolean).join('\n');
        if(text) selected.push({floor:i,text});
    }
    let left=limit;
    return selected.map((m,i)=>{
        const size=Math.max(100,Math.floor(left/(selected.length-i)));
        let t=m.text;
        if(t.length>size) {
            const n=Math.floor(size*.26);
            const middle=t.slice(n,-Math.floor(size*.45));
            const idx=middle.search(timeMark);
            const detail=idx<0?'':middle.slice(Math.max(0,idx-22),idx+Math.floor(size*.25));
            t=t.slice(0,n)+'…'+detail+'…'+t.slice(-(size-n-detail.length-2));
        }
        left-=t.length;
        return {floor:m.floor,text:t,cut:m.text.length>t.length};
    }).reverse();
}
export function candidates(messages) {
    const out=[];
    for(const m of [...messages].reverse()) {
        const parts=m.text.split(/[\n。！？；]/).map(s=>s.trim()).filter(s=>timeMark.test(s));
        const matches=parts.filter(s=>/时间|时刻|日期|date|time|时辰/i.test(s)).reverse();
        for(const s of [...new Set([...matches,...parts.reverse()])].slice(0,2)) {
            const start=Math.max(0,s.search(timeMark)-14);
            out.push({floor:m.floor,quote:s.slice(start,start+68)});
            if(out.length===6) return out;
        }
    }
    return out;
}
export function evidence(messages,floor,quote) {
    if(!Number.isInteger(Number(floor))||!quote||typeof quote!=='string'||!quote.trim())return false;
    const strip=x=>x.replace(/\s/g,'');
    return messages.some(m=>m.floor===Number(floor)&&strip(m.text).includes(strip(quote)));
}
export async function fingerprint(rows) {
    const raw=JSON.stringify(rows);
    if(globalThis.crypto?.subtle) {
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    }
    // Local change marker on older HTTP LAN pages.
    let hash=0;
    for(let i=0;i<raw.length;i++) hash=(31*hash+raw.charCodeAt(i))|0;
    return raw.length+':'+hash;
}
const memory=new Map();
let db;
function ready(){
    if(!db) db=new Promise((resolve,reject)=>{
        const r=indexedDB.open('huanshijie.press.v1',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('issues');
        r.onsuccess=()=>resolve(r.result);
        r.onerror=()=>reject(r.error);
    });
    return db;
}
export async function getIssue(key) {
    if(memory.has(key)) return memory.get(key);
    try {
        const base=await ready();
        return await new Promise((ok,fail)=>{
            const req=base.transaction('issues').objectStore('issues').get(key);
            req.onsuccess=()=>ok(req.result);
            req.onerror=()=>fail(req.error);
        });
    }catch { return null; }
}
// When the full publication is saved, its current column replaces the
// lightweight reading position in the very same transaction.
export async function putIssue(key,value,removeKey) {
    memory.set(key,value);
    if(removeKey)memory.set(removeKey,null);
    try {
        const base=await ready();
        await new Promise((ok,fail)=>{
            const tx=base.transaction('issues','readwrite');
            const store=tx.objectStore('issues');
            if(value) store.put(value,key);
            else store.delete(key);
            if(removeKey)store.delete(removeKey);
            tx.oncomplete=ok;
            tx.onabort=tx.onerror=()=>fail(tx.error);
        });
        return true;
    } catch {return false;}
}
