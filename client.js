// Custom OpenAI-compatible endpoint + SillyTavern connection profiles.
// For direct requests a credential is held in memory only for the exact URL.
const transient=new Map();
export const defaults={mode:'direct',url:'',model:'',profile:'',depth:12,budget:12000,tokens:6144,timeout:180,temperature:'0.86',size:16,grayFonts:false,showFloat:true,skin:'original'};
export function endpoint(val) {
    let u;
    try { u=new URL(val.trim()); } catch {throw new Error('请输入完整接口地址，含 https:// 或 http://。');}
    if (!['http:','https:'].includes(u.protocol)||u.username||u.password||u.hash||u.search) throw new Error('地址需为 HTTP(S)，不能含密码、查询参数或锚点。');
    const path=u.pathname.replace(/\/+$/,'')||'/v1';
    u.pathname=path.endsWith('/chat/completions')?path:path.replace(/\/models$/,'')+'/chat/completions';
    return u.href;
}
export const modelsEndpoint=url=>endpoint(url).replace(/\/chat\/completions$/,'/models');
export function remember(url,value){
    const k=endpoint(url);
    if(value) transient.set(k,value.trim());
    else transient.delete(k);
}
export function forgetKeys(){transient.clear();}
export function hasKey(url){try{return transient.has(endpoint(url));} catch {return false;}}
export const profiles=c=>c?.ConnectionManagerRequestService?.sendRequest ? (c.extensionSettings?.connectionManager?.profiles||[]).filter(p=>p.id&&p.name) : [];
function validateAddress(c,cfg){
    if(!['direct','managed'].includes(cfg.mode))throw new Error('请选择自定义 API 连接。');
    const addr=endpoint(cfg.url);
    if(cfg.mode==='managed'&&(!c.providerRequests?.send||!c.providerRequests.hasKey?.(addr))) throw new Error('请先点「管理此地址的密钥」，在酒馆中保存密钥。');
}
export function validateConfig(c,cfg){
    if(cfg.mode==='profile') {
        if(!profiles(c).some(p=>p.id===cfg.profile)) throw new Error('请先在酒馆连接管理器保存可用预设，并在左下角设置中选中它。');
    } else if(cfg.mode==='current'){
        if(typeof c.generateRaw!=='function')throw new Error('此版本的酒馆无法调用当前连接，请选择其他模式。');
    } else {
        validateAddress(c,cfg);
        if(!cfg.model?.trim()) throw new Error('请先读取并选择模型，或手动填写模型 ID。');
    }
}
function plain(data) {
    const val=data?.choices?.[0]?.message?.content??data?.choices?.[0]?.text??data?.content??data;
    if (Array.isArray(val)) return val.map(v=>v?.text||'').join('');
    return typeof val==='string'?val:'';
}
export function parseJSON(value) {
    const s=String(value).replace(/<(think|thinking|analysis|reasoning)>[\s\S]*?<\/\1>/gi,'').trim();
    try{return JSON.parse(s);}catch{}
    const i=s.search(/[\[{]/);
    if(i>=0) {
        const end=s.lastIndexOf(s[i]==='['?']':'}');
        const slice=s.slice(i,end+1);
        try{return JSON.parse(slice);}catch{}
        try{return JSON.parse(slice.replace(/,\s*([}\]])/g,'$1'));}catch{}
        // Recover complete records when an API stops inside a later entry.
        const start=s.indexOf('[',i);
        if(start>=0&&(/"items"\s*:/.test(s.slice(i,start))||start===i)) {
            const items=[];
            let mark=0,depth=0,quoted=false;
            for(let n=start+1;n<s.length;n++){
                const ch=s[n];
                if(quoted&&ch==='\\') {n++;continue;}
                if(ch==='"'){quoted=!quoted;continue;}
                if(quoted)continue;
                if(ch==='{'&&depth++===0)mark=n;
                if(ch==='}'&&--depth===0){try{items.push(JSON.parse(s.slice(mark,n+1)));}catch{}}
            }
            if(items.length) return {items};
        }
    }
    throw Object.assign(new Error('模型回复格式不完整，可能被截断。请重试或检查回复长度。'),{code:'INVALID_JSON'});
}
const statusMessage=code=>({
    400:'模型或请求参数不被接受，可把温度留空、输出上限调小或设为 0。',
    401:'请检查密钥。浏览器直连时，刷新网页后需重新填写。',403:'当前密钥没有访问权限。',
    404:'请核对模型及接口路径。',413:'请求过长，请减少楼层或调低每批设定字数。',429:'已限流或剩余额度不足。',
}[code]||'请检查连接及服务状态。');
// Both endpoints share the exact same connection and authorization scope.
function request(c,cfg,signal,body){
    const addr=endpoint(cfg.url);
    const url=body?addr:modelsEndpoint(addr);
    const method=body?'POST':'GET';
    const headers={Accept:'application/json'};
    if(body)headers['Content-Type']='application/json';
    if(cfg.mode==='managed')return c.providerRequests.send({url,method,headers,signal,...(body?{body}:{})});
    const key=transient.get(addr);
    if(key)headers.Authorization='Bearer '+key;
    return fetch(url,{method,headers,signal,...(body?{body:JSON.stringify(body)}:{}),
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
}
export function modelIds(payload){
    const rows=[payload?.data,payload?.models,payload?.data?.models,payload].find(Array.isArray)||[];
    const seen=new Set();
    for(const row of rows){
        const v=typeof row==='string'?row:[row?.id,row?.model,row?.name].find(s=>typeof s==='string'&&s.trim());
        if(!v||!v.trim()||/[\x00-\x1f\x7f]/.test(v.trim()))continue;
        seen.add(v.trim());
    }
    return [...seen];
}
export async function readModels(c,cfg,stop){
    validateAddress(c,cfg);
    stop.throwIfAborted();
    const ctl=new AbortController();
    const cancel=()=>ctl.abort();
    stop.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,20000);
    try{
        let res,payload;
        try{
            res=await request(c,cfg,ctl.signal);
            if(res.ok)payload=await res.json().catch(()=>null);
        }catch{
            throw new Error(cfg.mode==='direct'?'无法读取模型。请检查地址、网络或跨域限制，也可切换到酒馆连接。':'酒馆无法读取模型，请检查托管密钥和地址。');
        }
        ctl.signal.throwIfAborted();
        if(!res.ok){
            const msg=[400,404,405,501].includes(res.status)?'未能取得模型列表。请核对地址，或直接手填模型 ID 后测试。':statusMessage(res.status);
            throw new Error('HTTP '+res.status+' · '+msg);
        }
        const ids=modelIds(payload);
        if(!ids.length)throw new Error(payload?.error?'服务拒绝了读取请求，请检查地址和密钥。':'没有返回可用的模型列表。可以手填模型 ID 后测试。');
        return ids;
    }catch(e){
        stop.throwIfAborted();
        if(ctl.signal.aborted)throw new Error('读取模型超时，请重试或手动填写模型 ID。');
        throw e;
    }finally{
        clearTimeout(timer);
        stop.removeEventListener('abort',cancel);
    }
}
// generateRaw uses the user's current ST connection. It has no per-call stop
// handle, so discard late replies without stopping the user's chat generation.
function currentConnection(c,messages,signal){
    const response=c.generateRaw({systemPrompt:messages[0].content,prompt:messages[1].content,trimNames:false});
    return new Promise((resolve,reject)=>{
        const abort=()=>reject(signal.reason);
        signal.addEventListener('abort',abort,{once:true});
        Promise.resolve(response).then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort));
        if(signal.aborted)abort();
    });
}
export function makeClient(c,cfg,stop) {
    validateConfig(c,cfg);
    return async (system,user,max=0,test=false) => {
        stop.throwIfAborted();
        const ctl=new AbortController();
        const cancel=()=>ctl.abort();
        stop.addEventListener('abort',cancel,{once:true});
        const timer=setTimeout(cancel,cfg.timeout*1000);
        const messages=[{role:'system',content:system},{role:'user',content:typeof user==='string'?user:JSON.stringify(user)}];
        let output,finish;
        try {
            const tokenCount=cfg.tokens?Math.min(max||cfg.tokens,cfg.tokens):undefined;
            const params={};
            if(cfg.temperature!==''&&cfg.temperature!=null) params.temperature=Number(cfg.temperature);
            if(cfg.mode==='current'){
                output=plain(await currentConnection(c,messages,ctl.signal));
            }else if(cfg.mode==='profile'){
                const svc=c.ConnectionManagerRequestService;
                const prompt=svc.constructPrompt?svc.constructPrompt(messages,cfg.profile):messages;
                output=plain(await svc.sendRequest(cfg.profile,prompt,tokenCount??(max||6144),
                    {signal:ctl.signal,stream:false,extractData:true,includePreset:false,includeInstruct:false},params));
            }else{
                const body={model:cfg.model.trim(),messages,stream:false,...params};
                if(tokenCount) body.max_tokens=tokenCount;
                const res=await request(c,cfg,ctl.signal,body);
                if(!res.ok) throw new Error('HTTP '+res.status+' · '+statusMessage(res.status));
                const raw=await res.text();
                let response;
                try {response=JSON.parse(raw);}catch{throw new Error('接口没有返回 JSON。请确认使用兼容 Chat Completions 的非流式地址。');}
                if(response.error) throw new Error('上游返回错误，请核对模型、额度和上下文限制。');
                finish=response.choices?.[0]?.finish_reason;output=plain(response);
            }
            if(ctl.signal.aborted) throw new Error('超时');
        }catch(e){
            if(stop.aborted) throw stop.reason;
            if(ctl.signal.aborted) throw new Error('请求超时，已保留原内容。可调高超时秒数。');
            if(cfg.mode==='direct'&&e instanceof TypeError) throw new Error('浏览器直连失败。请检查网络、跨域限制或混合内容，亦可选用酒馆连接。');
            if(cfg.mode==='profile') throw new Error('酒馆连接未成功，请检查预设是否完整、模型及密钥是否可用。');
            if(cfg.mode==='current') throw new Error('酒馆当前连接没有返回结果，请先在酒馆确认模型可用。');
            if(cfg.mode==='managed'&&!e.message.startsWith('HTTP')) throw new Error('酒馆托管请求失败，请检查地址、密钥和服务状态。');
            throw e;
        }finally{clearTimeout(timer);stop.removeEventListener('abort',cancel);}
        if(!output?.trim())throw new Error('返回内容为空，请核对模型或提高输出上限。');
        if(test==='digest'){
            if(['length','content_filter','max_tokens'].includes(finish))throw new Error('摘要被服务截断或拦截，请调小每批输入或检查回复限制。');
            return output;
        }
        return test?true:parseJSON(output);
    };
}
