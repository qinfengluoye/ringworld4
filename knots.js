// Public, read-only Myriad Knots v1 bridge. A shelf lives in RAM for one
// conversation / issue cutoff. Only the selected text crosses the API boundary.
const array=a=>Array.isArray(a)?a:[];
const str=a=>typeof a==='string'?a.trim():'';
const uniq=a=>[...new Set(a.filter(Boolean))];
const boundary={private:'本人私密',authorial:'作者参考',shared:'有限共享',expressed:'已表达',observable:'可观察'};
const noMatch=()=>new Error('千千结的聊天已切换或记录有变。本次停止，请回到原聊天或更新记忆。');
const unavailable=()=>new Error('未找到千千结只读接口。请检查千千结是否启用并更新，或在刊期页关闭「千千结辅助」。');
function sameChat(a,b){
    return a&&b&&a.qqjChatId&&a.qqjChatId===b.qqjChatId&&a.hostChatId===b.hostChatId&&
        a.characterLocator===b.characterLocator&&a.personaLocator===b.personaLocator;
}
function status(bridge,hostId){
    if(!bridge?.getStatus)throw unavailable();
    let value;
    try{value=bridge.getStatus();}catch{throw unavailable();}
    if(value?.status!=='ready')throw new Error(value?.status==='disabled'?'千千结已关闭。请启用，或关闭本聊天的「千千结辅助」。':'千千结还没认出当前聊天。请稍后更新记忆，或暂时关闭辅助。');
    const id=value.identity;
    if(!id?.qqjChatId||!String(hostId??'').trim()||String(id.hostChatId)!==String(hostId).trim())throw noMatch();
    return id;
}
// Timeout a stalled read without dropping the existing issue or waiting on
// a backend that may still be loading. The bridge owns its read operations.
async function guarded(session,method,options,required=false){
    session.check();
    const {bridge,signal}=session;
    if(typeof bridge[method]!=='function')return null;
    let timer,stop,res;
    try{
        const timeout=new Promise((_,reject)=>{
            stop=()=>reject(new DOMException('取消读取','AbortError'));
            timer=setTimeout(()=>reject(new Error('等待千千结超时')),15000);
            signal?.addEventListener('abort',stop,{once:true});
        });
        res=await Promise.race([bridge[method](options),timeout]);
    }catch(e){
        session.check();
        if(required)throw e;
        session.partial=true;return null;
    }finally{
        clearTimeout(timer);
        signal?.removeEventListener('abort',stop);
    }
    session.check();
    if(res?.status==='stale'||res?.identity&&!sameChat(res.identity,session.id))throw noMatch();
    if(res?.status!=='ready'){
        if(res?.status!=='empty')session.partial=true;
        return null;
    }
    if(!sameChat(res.identity,session.id))throw noMatch();
    return res;
}
const profileNames={
    gender:'性别',occupation:'职业',organization:'组织',socialIdentity:'身份',species:'种族',age:'年龄',personality:'性格',
    identityRelations:'关系',conduct:'处事',expression:'表达',principles:'原则',background:'经历',birthday:'生日',
    appearance:'外表',distinctiveFeatures:'特征',height:'身高',build:'体形',face:'面貌',hair:'发',eyes:'眼睛',
    skin:'肤色',clothingStyle:'衣着',likes:'喜好',dislikes:'厌恶',notes:'补充',nsfw:'私密，仅本人'
};
function person(value,i){
    const p=value.profile||{},manual=array(p.manualFields);
    const names=uniq([p.name,value.displayName,value.entityDisplayName,...array(value.aliases)].map(str));
    if(!names.length||!value.entityId)return null;
    const info=Object.entries(profileNames).flatMap(([key,label])=>{
        const v=str(p[key]);
        return v||manual.includes(key)?[(manual.includes(key)?'人工':'')+label+'='+ (v||'明确留空，请勿推断')]:[];
    });
    if(!info.length&&!manual.length&&str(value.identityBrief))info.push('简介，仅作参考='+str(value.identityBrief));
    return {key:'K'+(i+1),entity:value.entityId,name:names[0],names,info,gender:str(p.gender),cleared:manual.includes('gender')&&!str(p.gender),manual:manual.includes('gender')||p.source==='manual'};
}
const header=p=>'['+p.key+'] '+p.name+(p.names.length>1?'（别名 '+p.names.slice(1).join('、')+'）':'');
function addLines(out,kind,label,raw){
    const body=str(raw);
    if(!body)return;
    // Keep source, subject and knowledge boundary on every fragment of long records.
    let start=0;
    while(start<body.length){
        let end=Math.min(body.length,start+510);
        if(end<body.length){
            const split=Math.max(body.lastIndexOf('。',end-1),body.lastIndexOf('\n',end-1));
            if(split>start+235)end=split+1;
            if(/[\uD800-\uDBFF]/.test(body[end-1]))end--;
        }
        const value=body.slice(start,end).trim();
        if(value)out.push({kind,label,text:(start?'…':'')+value+(end<body.length?'…':'')});
        start=end;
    }
}
function compile(snapshot,prompt,full,people,cutoff,past){
    const out=[],seen=new Set(),privateLines=new Set(),cse=snapshot?.cse;
    const inRange=f=>Number.isSafeInteger(f.messageIndex)&&f.messageIndex>=0&&f.messageIndex<=cutoff;
    const summaries=array(snapshot?.memory?.floors).filter(inRange);
    for(const f of summaries)addLines(out,'摘要','#'+f.messageIndex+(f.summarySource==='user'?' 人工':' 自动'),f.summary);
    const states=past?[]:array(cse?.currentSubjects),history=array(cse?.floors).filter(inRange);
    function fact(sub,item,kind,stamp){
        if(!str(item?.text))return;
        if(['private','authorial'].includes(item.visibility)){
            const secret=str(item.text).replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
            if(secret.length>=8)privateLines.add(secret);
        }
        const who=str(sub.displayName)||'未署名';
        const tag=who+' · '+(boundary[item.visibility]||'知情范围未定')+(item.towardDisplayName?' · 对象 '+item.towardDisplayName:'');
        const value=str(item.text)+(str(item.reason)?'（依据 '+str(item.reason)+'）':'');
        const key=[kind,tag,value].join('/');
        if(seen.has(key))return;
        seen.add(key);
        addLines(out,kind,stamp+' '+tag,value);
    }
    function state(sub,kind,stamp){
        for(const k of ['core','adaptive','situational'])for(const item of array(sub[k]))fact(sub,item,kind,stamp);
    }
    for(const sub of states)state(sub,'人物状态',cse?.ready?'当前':'部分已存');
    for(const f of [...history].reverse()){
        if(f.status&&!['ready','noChange'].includes(f.status))continue;
        for(const group of array(f.changes))for(const ch of array(group.changes)){
            fact(group,ch.before,'变化前','#'+f.messageIndex+' '+(ch.action==='remove'?'已移除':'旧态'));
            fact(group,ch.after,'变化后','#'+f.messageIndex+' 历史');
        }
        for(const sub of array(f.savedSubjects))state(sub,'历史状态','#'+f.messageIndex+' 历史');
    }
    // The formal projection includes events, actions, plans and open loops
    // in addition to the floor summaries. Preserve the AI sequence if present.
    let anchor='',section='';
    for(const line of str(full?.text).split('\n')){
        if(!line.trim()||line.startsWith('<'))continue;
        if(line.startsWith('[')){section=line.slice(1,-1);anchor='';continue;}
        const floor=line.match(/^- (AI #\d+)/);
        if(floor)anchor=floor[1];
        if(section==='人物索引'&&people.length)continue;
        if(section==='长期剧情记忆'&&floor&&summaries.some(f=>'AI #'+f.assistantSeq===anchor&&line.endsWith(str(f.summary))))continue;
        if(!section&&line.startsWith('以下是千千结'))continue;
        addLines(out,'长期记忆',section+' '+anchor,line);
    }
    addLines(out,'召回','上轮准备',prompt?.recall?.text);
    addLines(out,'前情','上轮准备',prompt?.prequel?.text);
    return {out,privateLines:[...privateLines],summaryCount:summaries.length,stateCount:states.length,historyCount:history.length};
}
export async function openKnots({hostId,cutoff,mark,past,signal,check,cached,force=false,bridge=globalThis.qqj_v3_public_bridge_v1}){
    check();
    const id=status(bridge,hostId);
    const verify=()=>{
        check();signal?.throwIfAborted();
        if(!sameChat(id,status(bridge,hostId)))throw noMatch();
    };
    const session={id,bridge,signal,check:verify,partial:false};
    if(!force&&cached?.mark===mark&&cached.cutoff===cutoff&&(!cached.past||past)){
        if(!sameChat(cached.id,id))throw noMatch();
        return {...session,data:cached,past};
    }
    // A later chat cannot lend its present-day biographies or recall to old issues.
    let snap=await guarded(session,'getSnapshot');
    if(!past&&(!snap||snap.memory?.status==='not-ready')&&bridge.readContext){
        await guarded(session,'readContext',{maxCharacters:800,maxSummaries:1});
        snap=await guarded(session,'getSnapshot')||snap;
    }
    if(!past&&array(snap?.memory?.floors).some(f=>f.messageIndex>cutoff))throw noMatch();
    const persons=past?null:await guarded(session,'getPeopleSnapshot');
    const profiles=persons?.people?.items?.length?persons.people:snap?.people;
    const people=past?[]:array(profiles?.items).map(person).filter(Boolean);
    const prompt=past?null:await guarded(session,'getPromptSnapshot');
    const full=past?null:await guarded(session,'readMemory');
    const data=compile(snap,prompt,full,people,cutoff,past);
    const partial=past||session.partial||snap?.memory?.status!=='ready'||!snap?.cse?.ready||
        !profiles||['not-ready','error','idle','loading'].includes(profiles.status)||full?.coverage?.memoryComplete===false;
    let report='摘要 '+data.summaryCount+' 楼 · 人物 '+people.length+' 位 · 状态 '+data.stateCount+' 人 · 历史 '+data.historyCount+' 楼';
    if(full?.text)report+=' · 长期记忆';
    if(prompt?.recall?.text)report+=' · 召回';
    if(prompt?.prequel?.text)report+=' · 前情';
    if(past)report+='。旧刊仅取截止楼层内的历史资料';
    else if(partial)report+='。部分资料未就绪';
    verify();
    if(!data.out.length&&!people.length&&(past||!bridge.readContext))throw new Error('没有可用于本期的千千结资料。请检查聊天和记忆进度，或关闭辅助后继续。');
    return {...session,past,data:{...data,id,mark,cutoff,past,people,report,partial,anchor:full?.anchor||null}};
}

function termsFor(query){
    const words=uniq(query.toLowerCase().match(/[\p{L}\d]{2,}/gu)||[]);
    const tokens=new Map();
    for(const word of words){
        if(word.length<=16)tokens.set(word,word.length>2?7:3);
        for(let i=0;i<word.length-1&&tokens.size<400;i++){
            const pair=word.slice(i,i+2);
            if(!tokens.has(pair))tokens.set(pair,1);
        }
    }
    return s=>{
        const value=s.toLowerCase();
        let n=0;
        for(const [word,w] of tokens)if(value.includes(word))n+=w;
        return n;
    };
}
function choose(lines,limit,score){
    const groups=new Map(),used=new Set();
    let left=limit,parts=[];
    for(const line of lines){
        const key=line.kind;
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push({...line,weight:score(line.label+' '+line.text)+(line.boost||0)});
    }
    // Keep space for more than just the newest summaries, then fill unused
    // space with the best matches from anywhere in the conversation.
    const ranked=[];
    for(const list of groups.values()){
        list.sort((a,b)=>b.weight-a.weight);
        list.forEach((line,i)=>ranked.push({...line,priority:line.weight+(i===0?9:0)}));
    }
    ranked.sort((a,b)=>b.priority-a.priority);
    for(const row of ranked){
        const mark=row.label+' '+row.text;
        if(used.has(mark))continue;
        const text='【'+row.kind+'】'+mark;
        if(text.length+1>left)continue;
        used.add(mark);parts.push(text);left-=text.length+1;
        if(left<20)break;
    }
    return parts.join('\n');
}
export async function topicKnots(session,{topic,focus,limit=6000,avoid=[]}){
    const {data,check,past}=session;
    check();
    const query=[focus,topic].filter(Boolean).join(' ').slice(0,5000);
    const score=termsFor(query);
    const ranked=data.people.map(p=>{
        const named=p.names.some(n=>n.length>=2&&query.includes(n));
        const main=p.names.some(n=>avoid.includes(n));
        return {p,named,n:(named?100:0)+score(p.info.join(' '))+(main?-5:0)};
    }).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    const candidates=ranked.slice(0,10);
    // If only the directory is loaded, keep the feature usable for a
    // category without an exact topic hit, but never send the whole index.
    if(!candidates.length&&!data.out.length){
        for(const p of data.people.filter(p=>!p.names.some(n=>avoid.includes(n))).slice(0,3))
            candidates.push({p,named:false});
    }
    const references=[];
    for(const {p,named} of candidates){
        const key=header(p);
        const critical=p.info.filter(x=>/^(人工)?(性别|职业|身份|组织|种族|年龄)=/.test(x)).join('，');
        references.push({kind:'千人',label:key,text:critical.slice(0,330)||'姓名已收录，身份未核实',boost:named?110:10});
        for(const info of p.info)if(!critical.includes(info))addLines(references,'档案',key,info);
    }
    // readContext does its own ranking, including actor-specific memories.
    // It cannot be asked for an earlier cutoff, so never use it on an old issue.
    if(!past&&session.bridge.readContext){
        const result=await guarded(session,'readContext',{
            query,focusQuery:focus,entityIds:candidates.slice(0,5).map(x=>x.p.entity),
            participantNames:candidates.slice(0,5).map(x=>x.p.name),
            maxCharacters:limit,maxSummaries:16,summaryCharacters:Math.floor(limit*.36),recentSummaries:1
        });
        const head=data.anchor?.headCheckpointId;
        if(result&&(!head||!result.anchor?.headCheckpointId||head===result.anchor.headCheckpointId)){
            addLines(references,'话题摘要','作者参考',result.routerText);
            for(const a of array(result.actors)){
                const person=data.people.find(p=>p.entity===a.entityId);
                const tag=person?header(person):str(a.displayName);
                addLines(references,'人物记忆',tag+' · 仅本人',a.memoryText);
                addLines(references,'相关状态',tag,a.stateText);
                addLines(references,'相关档案',tag,a.profileText);
            }
        }else session.partial=true;
    }
    check();
    const text=choose([...references,...data.out],limit,score);
    if(!text)throw new Error('当前没有可用于此题的千千结记忆。可更新记忆，或暂时关闭辅助。');
    return {text,check,people:data.people,privateLines:data.privateLines,partial:session.partial||data.partial};
}
