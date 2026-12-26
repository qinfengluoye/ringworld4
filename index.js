import {context,chatKey,readSources,linkSources,material,recent,candidates,fingerprint,getIssue,putIssue,uid} from './sources.js?v=1.8.3';
import {makeClient,defaults,profiles,remember,hasKey,forgetKeys,endpoint,validateConfig,readModels} from './client.js?v=1.8.3';
import {columns,themes,prepareBooks,bookInfo,planIssue,rawBooks,makeColumn,peopleFor,presets,voices,voiceOf,lens,scenario,branchFor,levels,directionsByLayer,chooseLayer,deriveEvent,articleFocus} from './press.js?v=1.8.3';
import {openKnots,topicKnots} from './knots.js?v=1.8.3';
import {icon,landscape,rail} from './art.js?v=1.8.3';

const NS='huanshijie_press';
// UI-only keys, independent of the model's per-issue theme. Order mirrors the art sheets.
const skins=Object.freeze({
    original:'初始皮肤',future:'近未来智脑',night:'夜色',detective:'欧洲侦探',letter:'信纸',
    buzz:'八卦娱乐',xianxia:'仙侠',crystal:'玄幻世界',magazine:'时尚杂志',
    novel:'小说网站',wuxia:'水墨武侠',academy:'魔法学院',noble:'古典贵族',
    lily:'油画色彩',sea:'海天自然',pink:'少女淡粉',mono:'灰白冷淡'
});
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const sel=(a,b)=>a===b?' selected':'';
const tick=on=>on?' checked':'';
const options=(obj,val)=>Object.entries(obj).map(([k,v])=>`<option value="${esc(k)}"${sel(k,val)}>${esc(v)}</option>`).join('');
const act=(a,label,cls='link',attrs='')=>`<button type="button" class="${cls}" data-do="${a}" ${attrs}>${label}</button>`;
const field=(id,label,val,attrs='')=>`<label class="field">${label}<input id="${id}" value="${esc(val)}" ${attrs}></label>`;
const dropdown=(id,label,opts)=>`<label class="field">${label}<select id="${id}">${opts}</select></label>`;
const hint=t=>`<p class="note">${esc(t)}</p>`;
const idOf=(s,i)=>s+':'+i;
function launch() {
    if(document.getElementById('hsj-world-press')) return;
    const ctx=context();
    const prefs=ctx?.extensionSettings;
    const prefs0=prefs?.[NS]||{};
    let cfg={...defaults,...prefs0};
    if(!cfg.space) cfg.space=uid();
    const sync=()=>{ if(prefs){ prefs[NS]={...cfg};context()?.saveSettingsDebounced?.(); } };
    if(!prefs0.space) sync();
    const host=document.createElement('div');
    host.id='hsj-world-press';
    const root=host.attachShadow({mode:'open'});
    const $=s=>root.querySelector(s);
    const cssURL=new URL('./style.css',import.meta.url);
    cssURL.searchParams.set('v','1.8.3');
    const skinURL=new URL('./skins.css?v=1.8.3',import.meta.url);
    const style=`<link rel="stylesheet" href="${esc(cssURL.href)}"><link rel="stylesheet" href="${esc(skinURL.href)}">`;
    root.innerHTML=style+`<button type="button" class="float" aria-label="展开环世界，按住可拖动" title="打开环世界 · 按住拖动"><span class="float-face">${icon('paper',20)}</span></button>
    <section class="panel" role="dialog" aria-label="环世界社会讯息" tabindex="-1" hidden><aside><nav aria-label="栏目">${columns.map((c,i)=>
        act('tab',icon(rail[i],23)+'<span>'+c.name+'</span>','tab',`data-i="${i}"`)).join('')}</nav>
        ${act('skins',icon('leaf',20)+'<span>皮肤</span>','skin-toggle','aria-controls="skins" aria-expanded="false" hidden')}
        ${act('settings',icon('gear',21)+'<span>API</span>','gear','title="API 与阅读设置" aria-label="API 设置"')}</aside>
        <main><header></header><div class="bar"></div><div class="status" role="status" aria-live="polite"></div><div class="scroll"></div><footer hidden></footer></main>
        <section id="skins" aria-label="选择皮肤" hidden></section></section>`;
    document.body.append(host);
    const dialog=$('.panel'),float=$('.float'),pane=$('.scroll'),nav=$('nav'),status=$('.status');
    // A manual popover gets its own top layer, without a page mask or focus trap.
    if(typeof dialog.showPopover==='function')dialog.setAttribute('popover','manual');
    const tabs=[...root.querySelectorAll('.tab')];
    const val=id=>$('#'+id)?.value?.trim()||'';
    function applyReadingSettings(){
        host.style.setProperty('--base',cfg.size+'px');
        dialog.classList.toggle('gray-fonts',cfg.grayFonts===true);
    }
    applyReadingSettings();
    let current=null,epoch=0,job=null,fold=null,state=null,noticeTimer;
    const viewIssue=()=>state.record.issue;
    const selected=()=>viewIssue()?.sections?.[state.idx];
    const pageKey=()=>[state.page,state.idx,['people','event'].includes(state.page)?state.item:0].join('/');
    const savePosition=()=>{if(state)state.positions[pageKey()]=pane.scrollTop;};
    const dataKey=key=>cfg.space+'/'+(key||'unbound');
    const positionKey=key=>'column.v1/'+dataKey(key);
    async function rememberColumn(){
        if(!current)return;
        const s=state;
        if(!await putIssue(positionKey(current),{idx:s.idx})&&s===state)
            message('无法保存阅读位置。当前页面仍可阅读。',true);
    }
    async function storeRecord(){
        if(!state||!current)return;
        const s=state;
        if(!await putIssue(dataKey(current),s.record,positionKey(current))&&s===state) message('浏览器未能持久保存本期，当前页面仍可阅读。',true);
    }
    // This overlay never replaces the underlying form, article, or current reading position.
    const chooser=$('#skins'),chooseButton=$('.skin-toggle');
    const validSkin=key=>typeof key==='string'&&Object.prototype.hasOwnProperty.call(skins,key);
    const activeSkin=()=>validSkin(cfg.skin)?cfg.skin:'original';
    const artwork=new Set();
    function loadArt(...names){
        // A missing optional image must not hide the live title, controls or the original scene.
        for(const name of names) {
            if(artwork.has(name))continue;
            artwork.add(name);
            const img=new window.Image();
            img.onload=()=>dialog.classList.add('has-'+name);
            img.onerror=()=>artwork.delete(name);
            img.src=new URL('./'+name+'.webp?v=1.8.3',import.meta.url).href;
        }
    }
    function paint(){
        const key=activeSkin();
        if(key==='original'){
            delete dialog.dataset.skin;
            delete float.dataset.skin;
        }else{
            dialog.dataset.skin=float.dataset.skin=key;
            if(!dialog.hidden)loadArt('turn','marks','rules');
        }
        chooseButton.title='更换皮肤 · '+skins[key];
    }
    const skinLink=root.querySelectorAll('link[rel=stylesheet]')[1];
    const enablePicker=()=>{chooseButton.hidden=false;if(!dialog.hidden&&state)revealTab();};
    skinLink.addEventListener('load',enablePicker,{once:true});
    if(skinLink.sheet)enablePicker();
    paint();
    function hideChooser(focus=false){
        if(chooser.hidden)return;
        chooser.hidden=true;
        chooser.replaceChildren();
        $('main').inert=false;
        nav.inert=false;
        chooseButton.setAttribute('aria-expanded','false');
        if(focus)chooseButton.focus({preventScroll:true});
    }
    function showChooser(){
        if(!chooser.hidden){hideChooser(true);return;}
        if(!getComputedStyle(chooseButton).getPropertyValue('--paper-ready')){
            message('皮肤样式尚未载入，请稍后再试或检查 skins.css。',true);
            return;
        }

        const key=activeSkin(),scene=(state.page==='proof'?state.draft:viewIssue())?.theme||'river';
        // The same scene remains mounted in the masthead behind this sheet.
        const miniature=landscape(scene).replaceAll('hwshade','picker-shade').replaceAll('hwsun','picker-sun');
        const option=(k,label,thumb)=>act('wear',thumb+'<span>'+label+'</span>'+icon('check',16),
            'swatch','data-look="'+k+'" aria-pressed="'+(key===k)+'"');
        const cards=Object.entries(skins).slice(1).map(([k,label])=>
            option(k,label,'<span class="swatch-art" data-skin="'+k+'" aria-hidden="true"></span>')).join('');
        chooser.innerHTML='<div class="picker-title">'+act('unpick',icon('left',20),'backbtn','aria-label="返回原页面"')+
            '<h2>选择皮肤</h2>'+act('min',icon('close',22),'picker-min','aria-label="缩成半透明浮标"')+'</div>'+
            '<div class="picker-list">'+option('original','初始皮肤',miniature)+cards+'</div>'+
            '<div class="picker-note">点选即保存，所有聊天共用。初始皮肤沿用每期的报头小景。</div>';
        chooser.hidden=false;
        $('main').inert=true;
        nav.inert=true;
        chooseButton.setAttribute('aria-expanded','true');
        const selected=chooser.querySelector('[aria-pressed=true]'),list=chooser.querySelector('.picker-list');
        selected.focus({preventScroll:true});
        list.scrollTop=selected.offsetTop-(list.clientHeight-selected.offsetHeight)/2;
    }
    function wear(key){
        if(!validSkin(key))return;
        if(key!==activeSkin()){
            // Preserve the top visible article even if type metrics change between skins.
            const y=pane.scrollTop;
            const anchor=y&&state.page==='feed'?[...pane.querySelectorAll('.news')].find(
                el=>el.getBoundingClientRect().bottom>pane.getBoundingClientRect().top):null;
            const relativeTop=()=>anchor.getBoundingClientRect().top-pane.getBoundingClientRect().top;
            const top=anchor?relativeTop():0;
            cfg.skin=key;
            paint();
            pane.scrollTop=anchor?pane.scrollTop+relativeTop()-top:y;
            sync();
        }
        hideChooser(true);
    }
    function message(s='',error=false,busy=false){
        clearTimeout(noticeTimer);
        status.className='status'+(error?' error':'')+(busy?' busy':'');
        status.innerHTML=s?(busy?icon('refresh',18):'')+'<span>'+esc(s)+'</span>'+
            (busy?act('cancel','取消'):act('dismiss',icon('close',16),'link','aria-label="收起提示"')):'';
        if(!busy&&!error&&s)noticeTimer=setTimeout(()=>{if(!job)message();},4200);
        if(dialog.hidden&&s&&!busy)float.classList.add('unread');
    }
    function busy(on){
        dialog.setAttribute('aria-busy',String(on));
        float.classList.toggle('running',on);
        for(const b of root.querySelectorAll('main button:not(.close):not([data-do="cancel"]),main input,main select,main textarea,.tab,.gear,.skin-toggle')) {
            if(on){if(!b.disabled){b.disabled=true;b.dataset.hsjBusy='1';}}
            else if(b.dataset.hsjBusy){b.disabled=false;delete b.dataset.hsjBusy;}
        }
    }
    // A chat switch cancels work. Minimizing the dialog never cancels a job.
    async function task(fn) {
        if(job||!state)return;
        const own={abort:new AbortController(),s:state,key:current};
        job=own;
        const signal=own.abort.signal;
        function check() {
            signal.throwIfAborted();
            if(own!==job||state!==own.s||current!==chatKey(context()))throw new DOMException('切换聊天','AbortError');
        }
        const note=t=>{check();message(t,false,true);};
        let feedback='';
        try{
            busy(true);note('正在读取…');
            feedback=await fn({signal,note,check});
            check();
        }catch(e){
            if(job===own)feedback=signal.aborted||e.name==='AbortError'?'已取消，原内容保留。':{err:e.message||'请求未完成，请重试。'};
        }finally{
            if(job===own){
                job=null;busy(false);message(feedback?.err||feedback||'',!!feedback?.err);
                if(dialog.hidden)float.classList.add('unread');
            }
        }
    }
    let headerKey,activeButton,dateTimer;
    function header(){
        const issue=viewIssue(),d=state.page==='proof'?state.draft:issue;
        const nextKey=JSON.stringify([state.record.title,d?.theme,d?.time]);
        if(headerKey!==nextKey){
            headerKey=nextKey;
            $('header').innerHTML=landscape(d?.theme||'river')+`<div class="heading">
                ${act('rename',icon('paper',23)+icon('cube',25)+'<span>'+esc(state.record.title)+'</span>',state.record.title==='环世界'?'brand imprint':'brand','title="点击更改刊名"')}
                ${act('min',icon('close',23),'close','aria-label="缩成半透明浮标" title="缩小"')}</div>
                ${act('issue','<span>'+esc(d?.time||'从聊天楼层确定时间')+'</span>'+icon('down',15),(d?.time?.length>12?'date long':'date'),'title="查看刊期或跟随最新楼层"')}`;
        }
        const button=state.page==='settings'?$('.gear'):tabs[state.idx];
        if(activeButton!==button){
            activeButton?.setAttribute('aria-current','false');
            button.setAttribute('aria-current','true');
            activeButton=button;
        }
    }
    // Recheck the latest floors once rapid navigation has settled.
    function queueDate(){
        clearTimeout(dateTimer);
        if(viewIssue()?.chatMark&&viewIssue().depth)dateTimer=setTimeout(checkDate,90);
    }
    async function checkDate(){
        if(dialog.hidden||!state||job||state.page!=='feed')return;
        const owner=state,issue=state.record.issue;
        if(!issue?.chatMark||!issue.depth)return;
        const stamp=await fingerprint(recent(context(),issue.depth));
        if(owner!==state||state.page!=='feed'||issue!==state.record.issue||job)return;
        const changed=stamp!==issue.chatMark;
        $('.date')?.classList.toggle('changed',changed);
        if(changed&&!status.textContent&&owner.noted!==stamp) {
            owner.noted=stamp;
            message('楼层有更新。点报头下的时间，可以按最新剧情出新一期。');
        }
    }
    function bar(title,right='',back='',count=''){
        $('.bar').innerHTML=`<div class="bar-left">${back?act(back,icon('left',20),'backbtn','aria-label="返回"'):''}<h2>${esc(title)}</h2>${count?'<span class="count">'+esc(count)+'</span>':''}</div>${right}`;
    }
    function render(keep=true) {
        dialog.dataset.page=state.page;
        $('footer').hidden=state.page!=='settings';
        $('footer').replaceChildren();
        header();
        switch(state.page){
            case 'settings':settings();break;
            case 'desk':desk();break;
            case 'proof':proof();break;
            case 'edition':edition();break;
            case 'rename':rename();break;
            case 'event':eventPage();break;
            case 'people':people();break;
            default:feed();
        }
        pane.scrollTop=keep?(state.positions[pageKey()]||0):0;
        if(dialog.hidden&&fold)fold.y=keep?(state.positions[pageKey()]||0):0;
        if(state.page==='feed')queueDate();
        if(job)busy(true);
    }
    function go(page,keep=true){
        savePosition();state.page=page;
        if(!job)message();
        render(keep);
    }
    function push(page){
        state.stack.push(state.page);go(page,false);
    }
    const back=()=>go(state.stack.pop()||(viewIssue()?'feed':'desk'));
    function rename(){
        bar('自定义刊名','','back');
        pane.innerHTML=`<div class="section">${field('title','报头名称',state.record.title,'maxlength="32" autocomplete="off"')}
        ${hint('点击报头可随时改名。长标题会自动省略显示。只影响这段聊天，刷新栏目不会还原。')}
        ${act('saveName','保存刊名','primary wide')}${act('resetName','恢复「环世界」','link wide')}</div>`;
    }
    let modelList=null;
    const hasConnection=()=>cfg.mode==='profile'?!!cfg.profile:
        ['direct','managed'].includes(cfg.mode)&&!!(cfg.url||cfg.model);
    // Keep the settings form separate from the connection used for publication.
    // Only the explicit load action may copy saved fields into this form.
    function resetConnectionForm(){
        modelList=null;
        for(const id of ['url','model','key','profile','modelSearch'])$('#'+id).value='';
        changeMode();
    }
    function loadConnection(){
        if(!hasConnection()||cfg.mode!==val('mode'))return;
        resetConnectionForm();
        if(cfg.mode==='profile'){
            $('#profile').value=cfg.profile;
            if(!val('profile'))throw new Error('此酒馆预设已不可用，请重新选择。');
        }else{
            $('#url').value=cfg.url||'';
            $('#model').value=cfg.model||'';
        }
        changeMode();
    }
    function clearConnection(button){
        if(!button.dataset.confirm){
            button.dataset.confirm='yes';
            button.textContent='确认清除';
            message('再点一次清除环世界保存的连接和本页直连密钥。酒馆预设和托管密钥会保留。');
            return;
        }
        forgetKeys();
        Object.assign(cfg,{mode:'direct',url:'',model:'',profile:''});
        sync();
        $('#mode').value='direct';
        resetConnectionForm();
        message('已清除环世界的连接设置。');
    }
    function settings(){
        bar('API 设置','<span class="release">v1.8.3</span>','back');
        const c=context(), modes={direct:'自定义 API · 浏览器直连'};
        if(c.providerRequests?.send&&c.providerRequests?.createKeyButton&&c.providerRequests?.hasKey)modes.managed='自定义 API · 酒馆托管';
        if(typeof c.generateRaw==='function')modes.current='跟随酒馆当前连接';
        if(profiles(c).length)modes.profile='读取酒馆连接预设';
        modelList=null;
        $('footer').innerHTML=`<div class="buttons">${act('test','测试连接','secondary')}${act('save','保存设置','primary')}</div>`;
        const modelOpts=profiles(c).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
        pane.innerHTML=`<div class="section settings">
            ${dropdown('mode','连接模式',options(modes,cfg.mode))}
            <div id="savedConnection" hidden>
                <p class="note">生成时沿用已存连接。留空保存只改其他设置。</p>
                <div class="saved-actions">${act('loadConnection','载入已存连接','link')}${act('clearConnection','清除连接','link')}</div>
            </div>
            <div id="connection">${dropdown('profile','使用已保存的连接','<option value="">选择预设</option>'+modelOpts)}
                ${hint('使用该预设的地址、密钥和模型。更换模型请切换预设。')}</div>
            <div id="current">${hint('将使用酒馆发消息时选用的连接、模型和生成参数。')}</div>
            <div id="custom">${field('url','接口地址','','type="url" autocapitalize="off" spellcheck="false" autocomplete="off"')}
                <div id="direct">
                    <div class="form-row"><label for="key">API 密钥</label>${act('forget','清除本页密钥','link')}</div>
                    <input id="key" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="仅本页有效，无密钥可留空">
                </div>
                <div id="managed">${act('manage',icon('gear',17)+'管理此地址的密钥','secondary wide')}${hint('通过酒馆管理此主机的密钥。保存后回到此处测试连接。')}</div>
                <div class="form-row models-row"><label for="modelSelect">可用模型</label>
                    ${act('models',icon('refresh',16)+'读取模型','secondary read-btn')}</div>
                <input type="search" id="modelSearch" aria-label="搜索模型" placeholder="输入关键词筛选模型" autocomplete="off" autocapitalize="off" spellcheck="false" hidden>
                <select id="modelSelect" disabled></select>
                ${field('model','模型 ID（可手填）','','autocomplete="off" autocapitalize="off" spellcheck="false"')}
            </div>
            ${hint('测试只发一句问候。定刊时才提交所选设定和楼层。')}
            <div id="addrNote" class="note"></div>
            <details><summary>取材与生成</summary>
            <div class="pair">${field('depth','最近楼层数',cfg.depth,'type="number" min="0" max="150"') }${field('budget','每批输入字数',cfg.budget,'type="number" min="2000" step="1"')}</div>
            ${hint('原文按批读取，建议每批 12000 字。长摘要在本机按需选段，不额外调用模型。楼层数填 0 可手填剧情时间。')}
            <div class="pair"><div id="limit">${field('tokens','回复上限 (token)',cfg.tokens,'type="number" min="0" step="1"')}</div>${field('timeout','超时秒数',cfg.timeout,'type="number" min="20" max="900"')}</div>
            <div id="temperature">${field('temp','温度（可留空）',cfg.temperature,'type="number" min="0" max="2" step="0.01"')}</div>
            ${hint('回复上限只控制模型单次输出，无需按整本书的字数填写。自定义接口填 0 可省略该参数。')}
            ${current?act('clearBooks','清除本聊天的世界书缓存','link wide'):''}
            </details>
            <details><summary>手机阅读与浮标</summary>
            ${dropdown('size','正文字号',options({'14':'小 · 14','15':'偏小 · 15','16':'标准 · 16','17':'中 · 17','18':'大 · 18','20':'特大 · 20'},String(cfg.size)))}
            <label class="check"><input type="checkbox" id="grayFonts"${tick(cfg.grayFonts===true)}>统一用「灰白冷淡」字体</label>
            ${hint('默认只在缺字或缺字体时回退。勾选后，所有皮肤都用这套字体，配色和报头插画保持原样。')}
            <label class="check"><input type="checkbox" id="showFloat"${tick(cfg.showFloat)}>缩小时显示半透明浮标</label>
            ${act('resetFloat','重置浮标位置','link')}${hint('按住浮标可拖动。隐藏后可从输入栏旁的魔杖菜单重新打开。')}</details>
            ${state.record.issue?'<hr class="line">'+act('clear','清除这份刊物','link wide'):''}
        </div>`;
        changeMode();
    }
    function changeMode(){
        const mode=val('mode');
        $('#savedConnection').hidden=!hasConnection()||mode!==cfg.mode;
        const clear=$('[data-do="clearConnection"]');
        delete clear.dataset.confirm;clear.textContent='清除连接';
        $('#direct').hidden=mode!=='direct';$('#managed').hidden=mode!=='managed';
        $('#custom').hidden=$('#addrNote').hidden=!['direct','managed'].includes(mode);
        $('#connection').hidden=mode!=='profile';$('#current').hidden=mode!=='current';
        $('#limit').hidden=$('#temperature').hidden=mode==='current';
        const secret=hasKey(val('url'));
        $('#key').placeholder=secret?'本页已填写 · 留空沿用':'仅本页有效，无密钥可留空';
        $('[data-do="forget"]').hidden=!secret;
        try{$('#addrNote').textContent='生成地址 '+endpoint(val('url'));}
        catch{$('#addrNote').textContent='可填基础地址或完整的 /chat/completions 地址。';}
        drawModels();
    }
    function drawModels(){
        const el=$('#modelSelect'),search=$('#modelSearch');
        const list=modelList?.mode===val('mode')&&modelList.url===val('url')?modelList.ids:[];
        search.hidden=list.length<=12;
        if(search.hidden)search.value='';
        const query=search.value.trim().toLowerCase();
        const rows=query?list.filter(id=>id.toLowerCase().includes(query)):list;
        const placeholder=!list.length?'点击上方「读取模型」':!rows.length?'没有匹配的模型':`请选择模型（${rows.length} 个）`;
        const option=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o;};
        el.replaceChildren(option('',placeholder),...rows.map(id=>option(id,id)));
        el.options[0].disabled=true;
        el.disabled=!rows.length;
        el.value=rows.includes(val('model'))?val('model'):'';
        if(!rows.length)delete el.dataset.hsjBusy;
    }
    function customConfig(){
        const mode=val('mode');
        if(!['direct','managed'].includes(mode))return {mode,url:'',model:'',profile:mode==='profile'?val('profile'):''};
        const custom={mode,url:val('url'),model:val('model'),profile:''};
        if(custom.url||val('key'))endpoint(custom.url);
        if(custom.mode==='direct'&&val('key')){
            remember(custom.url,val('key'));
            $('#key').value='';changeMode();
        }
        return custom;
    }
    async function loadModelList(){
        const custom=customConfig();
        const listControl=$('#modelSelect');
        if(val('modelSelect'))$('#model').value='';
        modelList=null;drawModels();
        await task(async({signal,note,check})=>{
            note('正在读取可用模型…');
            const ids=await readModels(context(),custom,signal);
            check();
            modelList={mode:custom.mode,url:custom.url,ids};
            $('#modelSearch').value='';
            drawModels();
            if(val('model')&&!ids.includes(val('model')))return '读到 '+ids.length+' 个模型。已填 ID 不在列表中，可重新选择或直接测试。';
            return '已读取 '+ids.length+' 个模型'+(val('model')?'，可测试连接。':'，请下拉选择。');
        });
        if(listControl.isConnected&&!dialog.hidden){
            // A newly displayed search box or status line can push the list
            // past the bottom of a phone screen.
            keepInPane(listControl.disabled?$('#model'):listControl);
        }
    }
    function configFromUI(saving=false){
        const form=customConfig();
        // A blank form can save reading preferences. Tests and model lookups
        // must always use an explicitly entered or loaded connection.
        const keep=saving&&cfg.mode===form.mode&&hasConnection()&&!form.url&&!form.model&&!form.profile;
        const result={...cfg,...(keep?{}:form),size:Number(val('size')),grayFonts:$('#grayFonts').checked,showFloat:$('#showFloat').checked};
        if(saving&&!keep&&form.mode==='profile'&&!form.profile)throw new Error('请先选择连接预设。');
        if(saving&&!keep&&!!form.url!==!!form.model)throw new Error('请填写完整的接口地址和模型 ID。');
        for(const k of ['depth','tokens','budget','timeout','temp']){
            if(result.mode==='current'&&(k==='tokens'||k==='temp'))continue;
            const el=$('#'+k);
            if(!el.checkValidity()||k!=='temp'&&(!el.value||!Number.isSafeInteger(Number(el.value)))) {el.reportValidity();throw new Error('请检查生成参数的范围。');}
            if(k==='temp')result.temperature=el.value===''?'':Number(el.value);
            else result[k]=Number(el.value);
        }
        return result;
    }
    function settingsDone(){
        const next=configFromUI(true);
        if(cfg.mode==='direct'&&cfg.url&&hasKey(cfg.url)&&
           (next.mode!=='direct'||!next.url||endpoint(next.url)!==endpoint(cfg.url)))remember(cfg.url,'');
        cfg=next;sync();applyReadingSettings();placeFloat();
        back();
        message('已保存。'+(cfg.mode==='direct'?'直连密钥仅在本页有效。':''));
    }
    function manageKey(){
        const addr=endpoint(val('url'));
        const handle=context().providerRequests.createKeyButton(addr,{label:'环世界'});
        handle.hidden=true;document.body.append(handle);
        try{handle.click();}finally{setTimeout(()=>handle.remove(),100);}
    }
    function selectedRows(){return material(state.sources,[...state.choice],[...state.omitted]);}
    async function saveShelf(s){
        if(!s.sources||!s.shelfKey)return;
        Object.assign(s.shelf,{src:s.sources,chosen:[...s.choice],omitted:[...s.omitted],manual:[...s.manual]});
        s.temporary=!await putIssue(s.shelfKey,s.shelf);
    }
    function sourceCount(){
        const n=$('#summary');
        if(!n||!state.sources)return;
        const rows=selectedRows(),info=bookInfo(rows,cfg.budget,state.shelf);
        const all=recent(context(),cfg.depth),long=all.filter(m=>m.cut).length;
        n.textContent=`选中 ${rows.length} 条设定 · ${info.raw.length} 字 · ${all.length} 层${long?'（'+long+' 层取节选）':''}`;
        const status=$('#bookStatus'),button=$('[data-do=plan]');
        let label='拟定本期',line='';
        if(info.cached||(info.parts?.length&&info.done===info.parts.length)){
            label='沿用摘要，拟定本期';
            line=info.cached?'世界书已整理 · 本次使用本地摘要':`${info.done} 批原文已整理 · 可直接拟刊`;
        }else if(info.parts){
            const total=info.parts.length,done=info.done;
            label=done?'继续整理并拟定本期':'整理世界书并拟定本期';
            line=done?
                `可沿用 ${done} / ${total} 批 · 还需整理 ${total-done} 批`:
                `原文共 ${total} 批 · 每完成一批自动保存`;
        }else if(info.raw){
            line=state.shelf.src?'沿用本地资料 · 短书直接使用原文':'本次直接使用选中原文';
        }
        status.textContent=line+(state.temporary?'。浏览器未能持久保存，仅本页可用。':'');
        status.hidden=!status.textContent;
        status.classList.toggle('alert',!!state.temporary);
        button.textContent=label;
    }
    function sourcesList(src){
        let html=src.warnings.map(w=>'<div class="observation alert">'+esc(w)+'</div>').join('');
        html+=src.list.map((b,i)=>`<div class="source-line">
            <label class="check"><input data-src="${i}" type="checkbox"${tick(state.choice.has(b.id))}><span>${esc(b.name)} <small>${b.type} · ${b.entries.length}</small></span></label>
            ${b.entries.length?act('entries','条目','link',`data-i="${i}"`):''}</div>
            <div class="entries" id="entries${i}" hidden></div>`).join('');
        if(src.other.length)html+=`<details><summary>另选一本世界书</summary>
            <select id="more" aria-label="手动添加世界书">${src.other.map(n=>'<option>'+esc(n)+'</option>').join('')}</select>${act('addBook','添加到本次取材','link')}</details>`;
        return html;
    }
    function showEntries(i){
        const el=$('#entries'+i),b=state.sources.list[i];
        if(!el.hidden){el.hidden=true;return;}
        el.hidden=false;
        el.innerHTML=b.entries.map((r,n)=>`<label class="check"><input type="checkbox" data-entry="${i}" data-pos="${n}"${tick(!state.omitted.has(JSON.stringify([b.id,n])))}><span>${esc((r.label||r.keys||r.text).slice(0,55))}</span></label>`).join('');
    }
    // One editor appears at a time. Changing the voice never starts a request.
    const voiceOptions=Object.fromEntries(Object.entries(voices).map(([k,v])=>[k,v[0]]));
    function voiceFields(d){
        const v=voiceOf(d);
        return `<div class="voice-fields">
            ${dropdown('dtone','撰写语气',options(voiceOptions,v.key))}
            <label id="toneCustom" class="field"${v.key==='custom'?'':' hidden'}>写下你喜欢的口吻
            <textarea id="dtoneText" rows="3" maxlength="300" placeholder="例如 嘴上爱挖苦，写到普通人又有点心软。少用感叹号。">${esc(d?.toneText||'')}</textarea></label>
            <div class="voice-note" id="toneNote" aria-live="polite"></div></div>`;
    }
    function toneValues(validate=false){
        const tone=val('dtone')||'auto',toneText=val('dtoneText');
        if(validate&&tone==='custom'&&!toneText){
            $('#dtoneText').focus();
            throw new Error('请写下自定义语气，或选一种现成的口吻。');
        }
        return {tone,toneText:validate&&tone!=='custom'?'':toneText};
    }
    function syncVoice(){
        if(!$('#dtone'))return;
        const input=toneValues(),v=voiceOf(input);
        $('#toneCustom').hidden=v.key!=='custom';
        $('#toneNote').textContent=v.example?'例　'+v.example:v.key==='custom'?'可写语气、用词和节奏。渠道和立场仍按各自的设置。':'沿用各栏目原有的口吻。选其他语气可看同一条消息的不同写法。';
        if(state.page==='desk'||(state.page==='proof'&&!state.review.reframe))state.voiceDraft=input;
    }
    function voiceLabel(d){
        const v=voiceOf(d);
        return v.label+(v.extra?' · '+v.extra:'');
    }
    function desk(){
        bar('定下这一期',act('settings',icon('gear',18)+' 接口','action'),viewIssue()?'home':'');
        if(!current){
            pane.innerHTML=`<div class="blank">${icon('book',34)}<h3>先打开一段聊天</h3><p>这里会读取当前角色的设定与楼层时间。</p>${act('settings','设置外接 API','primary wide')}</div>`;
            return;
        }
        let configOk=true;
        try{validateConfig(context(),cfg);}catch{configOk=false;}
        const msgs=recent(context(),cfg.depth),hints=candidates(msgs);
        if(state.sources){
            $('footer').hidden=false;
            $('footer').innerHTML=act('plan','拟定本期','primary');
        }
        pane.innerHTML=`<div class="section">
        ${!configOk?act('settings','设置外接 API','primary wide')+'<hr class="line">':''}
        <h3>剧情时间</h3>
        ${hints.length?'<div class="observation">#'+hints[0].floor+' 楼　'+esc(hints[0].quote)+'</div>':hint('未找到明确的时间标记。可继续识别，或在下一步手填。')}
        ${hint('从当前选中的回复往前读，优先看最新场景和状态栏。识别后由你核对。')}
        ${voiceFields(state.voiceDraft||viewIssue())}
        <div class="row book-row"><h3>读取范围</h3>${act('reload',icon('refresh',16)+'更新世界书','link','title="从酒馆重新读取角色卡和世界书"')}</div>
        <div id="bookStatus" class="observation" hidden></div>
        ${state.sources?sourcesList(state.sources):hint('正在读取角色和世界书…')}
        <div id="summary" class="note"></div>
        ${memoryUI()}
        ${state.shelf.src?hint('改过角色卡或世界书后，再点「更新世界书」。'):''}
        ${hint('资料和进度保存在本机。拟刊时向所选 API 发送选中的资料或摘要，以及最近楼层。最多收录一则公开事件。')}
        </div>`;
        syncVoice();sourceCount();
    }
    // Keep the published issue on its original sources during updates.
    async function issueRows(s,d){
        if(s.shelf.pinned?.hash===d.hash)return s.shelf.pinned;
        if(!s.sources)return null;
        const rows=material(s.sources,d.chosen,d.omitted,!d.stableRefs);
        if(await fingerprint(rows)!==d.hash)return null;
        return {rows,names:s.sources.names,hash:d.hash};
    }
    async function scan(update=false,added='',check=()=>{}){
        const s=state;
        if(!s||!current||(!update&&s.sources))return;
        const turn=++s.scan;
        const manual=added?[...new Set([...s.manual,added])]:s.manual;
        const src=await readSources(context(),{manual,fresh:update});
        check();
        if(s!==state||s.scan!==turn||current!==chatKey(context()))return;
        const prior=s.sources,d=s.record.issue;
        if(prior&&src.missing?.some(id=>prior.list.some(b=>b.id===id)))
            throw new Error('部分原有资料读取失败，仍保留上次缓存。请检查书名或绑定后再更新。');
        if(added&&!src.list.some(b=>b.id==='book:'+added))throw new Error('未能读取所选世界书，原资料保留。');
        if(prior&&d&&!s.shelf.pinned){
            const pinned=await issueRows(s,d);
            check();
            if(s!==state||turn!==s.scan)return;
            if(pinned)s.shelf.pinned=pinned;
        }
        const oldOmitted=prior?[...s.omitted]:(s.record.omitted||[]);
        const diff=linkSources(src,prior,oldOmitted);
        if(!prior)s.choice=new Set(s.record.chosen||src.list.map(b=>b.id));
        if(added)s.choice.add('book:'+added);
        s.omitted=new Set(diff.omitted);
        s.manual=manual;
        s.sources=src;
        if(!prior&&d?.digest&&!s.shelf.final){
            const rows=selectedRows();
            if(await fingerprint(rows)===d.hash)s.shelf.final={raw:rawBooks(rows),book:d.digest};
        }
        check();
        if(s!==state||turn!==s.scan)return;
        if(update||d?.digest)await saveShelf(s);
        check();
        if(s!==state||turn!==s.scan)return;
        if(s.page==='desk'){savePosition();render();}
        if(update){
            if(added)return '已添加「'+added+'」。';
            if(!prior)return '已从酒馆读取最新资料。';
            const {added:count,edited,removed}=diff;
            const changes=[count&&'新增 '+count+' 条',edited&&'修改 '+edited+' 条',removed&&'移除 '+removed+' 条'].filter(Boolean);
            return changes.length?'已更新 · '+changes.join('，')+'。':'条目没有变化，已保留整理进度。';
        }
    }
    function updateBooks(added=''){
        return task(async({note,check})=>{
            note('从酒馆更新角色卡和世界书…');
            return scan(true,added,check);
        });
    }
    async function plan(){
        if(!state.sources||!current)throw new Error('请先打开聊天并读取资料。');
        try{validateConfig(context(),cfg);}catch(e){push('settings');message(e.message,true);return;}
        const s=state,c=context(),rows=selectedRows(),voice=toneValues(true);
        if(!rows.length&&!recent(c,cfg.depth).length)throw new Error('没有选中设定，也没有可供判断的聊天楼层。');
        return task(async({signal,note,check})=>{
            const api=makeClient(c,cfg,signal);
            const checkpoint=async()=>{
                check();await saveShelf(s);check();
                if(s.page==='desk')sourceCount();
            };
            await checkpoint();
            const book=await prepareBooks(api,rows,cfg.budget,note,s.shelf,checkpoint,check);
            check();
            // Always read the latest chat time independently from book processing.
            const msgs=recent(context(),cfg.depth),hints=candidates(msgs),last=context().chat.length-1;
            note('核对楼层时间和公开事件…');
            let d,manualReason='';
            try{d=await planIssue(api,book,msgs,hints,s.sources.names);}
            catch(e){
                check();
                if(e.code!=='INVALID_JSON'&&e.code!=='INVALID_ISSUE')
                    throw new Error('拟定刊期失败。'+e.message+' 已完成的世界书批次可沿用。');
                d={clocks:[],time:'',place:'',medium:'',theme:'river',spot:null};
                manualReason='刊期回复格式不完整。可以对照楼层手填时间、地区和载体，或返回重试，已存的批次可沿用。';
            }
            const hash=await fingerprint(rows),chatMark=await fingerprint(msgs);
            check();
            // Pin only the selected digest blocks to this issue. A later book
            // refresh must never change what an existing issue can reference.
            const excerpts=s.shelf.final?.raw===rawBooks(rows)?s.shelf.final.excerpts:undefined;
            s.draft={...d,...voice,hash,excerpts,stableRefs:true,chatMark,depth:cfg.depth,chosen:[...s.choice],omitted:[...s.omitted],manual:[...s.manual]};
            s.review={book,rows,names:s.sources.names,hash,hints,last,manualReason};
            push('proof');
        });
    }
    function clockLines(clocks){
        return clocks?.length?clocks.map(x=>'#'+x.floor+' 楼　'+esc(x.quote)).join('<br>'):'未核实到确切楼层，请手动填入时间。';
    }
    // Settings for memory access belong to this chat only. No extracted
    // memory text, actor directory or references are stored with the issue.
    function memoryUI(){
        const enabled=!!state.record.knotsOn;
        const summary=state.knots?state.knots.report+(state.memoryNote||''):'将在生成时读取，也可先检查。本机只读，不写回。';
        return `<div class="knots">
            <label class="check"><input type="checkbox" id="knotsOn"${tick(enabled)}><span>千千结辅助 · 报道与人物</span></label>
            <p class="note">仅限当前聊天。开启后，相关记忆片段（可能含私密设定）会随生成请求发给所选 API。</p>
            <div id="knotsBox"${enabled?'':' hidden'}>
            <p class="note" id="knotsReport" aria-live="polite">${esc(summary)}</p>
            ${act('reloadKnots',icon('refresh',16)+'更新记忆','link')}
            <details><summary>每次附带的记忆字数</summary>
            ${dropdown('knotsLimit','从全部可读记忆中按题选取',options({3000:'约 3 千字',6000:'约 6 千字',12000:'约 1.2 万字',24000:'约 2.4 万字',40000:'约 4 万字'},String(state.record.knotsLimit||6000)))}
            ${hint('字数另计。若接口提示上下文超长，请调小。时间仍取自聊天楼层，私人记忆不作公开新闻。')}</details>
            </div></div>`;
    }
    async function sessionFor(t,d,force=false){
        const owner=state,c=context(),hostId=c.chatId??c.getCurrentChatId?.(),end=c.chat.length-1;
        const cutoff=d?.last??end,depth=d?.depth??cfg.depth;
        const mark=await fingerprint(recent({chat:c.chat.slice(0,cutoff+1)},depth));
        t.check();
        if(cutoff>end||d?.chatMark&&d.chatMark!==mark)throw new Error('本期对应的楼层有改动。为避免串用记忆，请按最新楼层重新定刊或关闭辅助。');
        const check=()=>{
            t.check();
            if(context().chat.length-1!==end)throw new Error('聊天新增或移除了楼层。已停止本次取材，请重新生成。');
        };
        t.note('核对千千结 · 当前聊天的记忆…');
        const session=await openKnots({hostId,cutoff,mark,past:cutoff<end,signal:t.signal,check,cached:owner.knots,force});
        session.check();
        if(owner.knots!==session.data)owner.memoryNote='';
        owner.knots=session.data;
        if($('#knotsReport'))$('#knotsReport').textContent=owner.knots.report;
        return session;
    }
    async function memoryFor(t,d,idx,names,news,mode='people'){
        if(!state.record.knotsOn)return;
        const session=await sessionFor(t,d);
        const col=columns[idx],angle=lens(d,idx);
        const withProjection=mode==='people'||mode==='ending';
        const focus=news?[news.title,news.tag,news.text,news.where,news.by,news.back,withProjection?articleFocus(news):''].join(' '):[d.place,d.medium,d.view,col.name,...col.tags].join(' ');
        const mem=await topicKnots(session,{focus,topic:[d.time,d.place,d.medium,d.view,col.name,...col.tags,...angle.terms].join(' '),
            limit:state.record.knotsLimit||6000,avoid:news&&mode==='people'?[]:names});
        mem.check();
        state.memoryNote='。上次选入 '+mem.text.length+' 字，用于'+(news?(mode==='people'?'人物推演':'事件推演'):'「'+col.name+'」采写')+(mem.partial&&!state.knots.partial?'（部分可读）':'');
        return mem;
    }
    function checkKnots(){
        const d=state.page==='edition'?viewIssue():state.page==='proof'?{...state.draft,last:state.review.last}:null;
        return task(async t=>{
            const session=await sessionFor(t,d,true);
            return (session.data.partial?'读到部分资料。':'记忆已更新。')+'已刊内容保持原样。';
        });
    }
    function rememberForm(){
        if(state?.page!=='proof'||!$('#dmedium'))return;
        const f=state.review.form={};
        for(const id of ['dplace','dmedium','dview','dtone','dtoneText','dtime','dtheme','firstCol'])f[id]=$('#'+id).value;
        if($('#publish'))f.publish=$('#publish').checked;
        syncVoice();
        const angle=lens({medium:val('dmedium'),view:val('dview'),place:val('dplace')});
        $('#lensNote').textContent=angle.brief;
        for(const b of root.querySelectorAll('[data-do=channel]'))b.setAttribute('aria-pressed',String(presets[Number(b.dataset.i)]===val('dmedium')));
    }
    function proof(){
        const d=state.draft,r=state.review;
        bar(r.reframe?'同一期换视角':'核对刊期','','back');
        pane.innerHTML=`<div class="section">
        ${r.manualReason?'<div class="observation alert">'+esc(r.manualReason)+'</div>':''}
        ${state.temporary?'<div class="observation alert">本机存储不可用，整理进度仅在本页有效。</div>':''}
        ${field('dtime','本期剧情时间',d.time,r.reframe?'readonly':'placeholder="从楼层提取，亦可手动填入" maxlength="125"')}
        <div class="observation">${r.reframe?'沿用本期时间和世界书，无需再拟刊。':clockLines(d.clocks)}</div>
        ${r.hints.length?'<details><summary>核对其他楼层时间线索</summary>'+r.hints.map(v=>hint('#'+v.floor+'　'+v.quote)).join('')+'</details>':''}
        ${field('dplace','报道地点',d.place,'placeholder="读者所在的城镇、国家或星区" maxlength="80"')}
        ${field('dmedium','发布渠道',d.medium,'maxlength="160" placeholder="例如 行会简报、王都戏班小报"')}
        <div class="channel-list" aria-label="常用渠道">${['综合','娱乐','网文','财经'].map((label,i)=>act('channel',label,'preset','data-i="'+i+'"')).join('')}</div>
        <label class="field">阅读视角与立场 <small>可选</small><textarea rows="2" id="dview" maxlength="320" placeholder="例如 人在国外，给当地追星的留学生看">${esc(d.view||'')}</textarea></label>
        <div class="observation lens-note" id="lensNote"></div>
        ${voiceFields(d)}
        ${dropdown('dtheme','报头小景',options(themes,d.theme))}
        <p class="note motif-hint">这个小景会在初始皮肤中显示。其他皮肤使用各自的插画。</p>
        ${dropdown('firstCol','先读哪一栏',options(Object.fromEntries(columns.map((c,i)=>[i,c.name])),String(state.idx)))}
        ${memoryUI()}
        ${d.spot?`<label class="check"><input type="checkbox" id="publish" checked>允许收录 1 则公开事件 · ${columns[d.spot.index].name} · #${d.spot.floor} 楼</label><div class="observation"><b>${esc(d.spot.news.title)}</b><br>${esc(d.spot.news.text)}<br><br>${esc(d.spot.news.kind)} · ${esc(d.spot.news.by)}<br>${esc(d.spot.news.back)}</div>${hint('若事件不合本期渠道与立场，会改用独立消息。')}`:
        hint('没有核实到适合刊登的公开事件。本期不引用聊天事件。')}
        ${hint('每栏 15 条，首次打开才采写，翻面免费。'+(r.reframe?'保留当前版，出刊后可在两版之间切换。'+(state.record.other?'更早的对照版将被替换。':''):state.record.issue?'新稿成功后才替换上期及其对照版。':''))}
        ${act('issueStart',r.reframe?'按新视角出刊':state.record.issue?'替换上期，开始阅读':'确定刊期，开始阅读','primary wide')}</div>`;
        for(const [key,value] of Object.entries(r.form||{})){
            const el=$('#'+key);
            if(el)el[key==='publish'?'checked':'value']=value;
        }
        rememberForm();
    }
    function edition(){
        bar('本期信息','','back');
        const d=viewIssue(),other=state.record.other;
        const printed=d.spot&&d.sections[d.spot.index]?.find(a=>a.publicEvent);
        pane.innerHTML=`<div class="section"><h3>${esc(state.record.title)}</h3>
        <div class="observation">${esc(d.time)}<br>${esc(d.place)} · ${esc(d.medium)}${d.view?'<br>'+esc(d.view):''}<br>撰写语气 · ${esc(voiceLabel(d))}</div>
        ${act('reframe','同一期换个视角','secondary wide')}
        ${other?act('compare','切换对照版 · '+esc(other.medium),'link wide')+hint([other.place,other.view,voiceLabel(other)].filter(Boolean).join(' · ')):''}
        ${memoryUI()}
        <p>${d.manualTime?'本期时间经手动填写或修改。':clockLines(d.clocks)}</p>
        ${hint(printed?'公开事件收录于「'+columns[d.spot.index].name+'」 · '+printed.title:d.spot&&!d.sections[d.spot.index]?'待「'+columns[d.spot.index].name+'」采写时核对公开事件。':'本期没有刊登聊天事件。')}
        ${hint('已读 '+Object.keys(d.sections).length+' / '+columns.length+' 栏。刷新单栏沿用本期时间。若剧情已前进，可按最新楼层重新定刊。')}
        ${act('new','跟随最新楼层出新一期','primary wide')}
        ${act('updateDesk',icon('refresh',16)+'更新世界书','secondary wide')}
        ${hint('更新后可核对新资料。确认新一期并成功出刊前，原刊保持不变。')}
        ${act('rename','修改刊名','secondary wide')}
        </div>`;
    }
    const editionCopy=d=>({place:d.place,medium:d.medium,view:d.view,tone:d.tone||'auto',toneText:d.toneText||'',theme:d.theme,sections:d.sections,spot:d.spot,editedLens:d.editedLens,idx:state.idx});
    function reframe(){
        return task(async t=>{
            const d=viewIssue(),data=await dataFor(d,t);
            t.check();
            state.draft={...d,sections:{}};
            state.review={...data,hints:[],last:d.last,reframe:true};
            push('proof');
        });
    }
    async function compare(){
        const d=viewIssue(),next=state.record.other;
        if(!next)return;
        state.record.other=editionCopy(d);
        const {idx,...changes}={tone:'auto',toneText:'',...next};
        state.voiceDraft=null;
        Object.assign(d,changes);
        state.idx=state.record.idx=idx;state.flipped.clear();state.stack=[];state.positions={};state.page='feed';
        state.review=null;state.draft=null;
        render(false);revealTab();await storeRecord();
    }
    async function dataFor(d,{check,note,signal}){
        if(state.cache?.hash===d.hash)return state.cache;
        const s=state;
        note('载入本期的本地资料…');
        if(!s.sources)await scan(false,'',check);
        check();
        const active=await issueRows(s,d);
        check();
        if(!active)throw new Error('本期选择的资料已变动。原刊仍可读，请点刊期重新选书、出刊。');
        const book=d.digest??await prepareBooks(makeClient(context(),cfg,signal),active.rows,cfg.budget,note,s.shelf,()=>saveShelf(s),check);
        check();
        s.cache={...active,book};
        return s.cache;
    }
    function startEdition(){
        const d=state.draft,time=val('dtime'),place=val('dplace'),medium=val('dmedium'),view=val('dview');
        if(!time||!place||!medium)throw new Error('请补齐剧情时间、所在地区和消息载体。');
        const s=state.review;
        if(!s.reframe&&context().chat.length-1!==s.last) throw new Error('聊天已经更新，请返回重新拟定刊期。');
        const idx=Number(val('firstCol'));
        const issue={...d,...toneValues(true),time,manualTime:!!(d.manualTime||time!==d.time),place,medium,view,editedLens:!!(d.editedLens||medium!==d.medium||place!==d.place||view),theme:val('dtheme'),title:state.record.title,
            spot:$('#publish')?.checked?d.spot:null,sections:{},last:s.last};
        if(rawBooks(s.rows)!==s.book) issue.digest=s.book;
        return task(async t=>{
            const {signal,note,check}=t;
            const latest=s.reframe?d.chatMark:await fingerprint(recent(context(),d.depth));
            check();
            if(latest!==d.chatMark)throw new Error('楼层内容或选中的回复已更新，请返回重新拟定刊期。');
            const mem=await memoryFor(t,issue,idx,s.names);
            check();
            const rows=await makeColumn(makeClient(context(),cfg,signal),s.book,issue,idx,s.names,note,mem);
            check();issue.sections[idx]=rows;
            const other=s.reframe?editionCopy(viewIssue()):null;
            state.cache={book:s.book,rows:s.rows,names:s.names,hash:s.hash};
            state.record={issue,title:issue.title,manual:issue.manual,chosen:issue.chosen,omitted:issue.omitted,idx,other,knotsOn:!!state.record.knotsOn,knotsLimit:state.record.knotsLimit};
            state.idx=idx;state.flipped.clear();state.stack=[];state.positions={};state.page='feed';
            state.review=null;state.draft=null;state.voiceDraft=null;
            const owner=state;
            render(false);revealTab();await storeRecord();
            check();
            if(!s.reframe&&owner.shelf.pinned){delete owner.shelf.pinned;await saveShelf(owner);}
        });
    }
    const tones=['','sand','blue','lilac'];
    // Reuse the buttons and icons when changing columns. Content still comes
    // from the selected article, including its own flip and projection state.
    function newsFrame(i) {
        return `<article class="news" data-n="${i}">
            <div class="meta"><span><b>${String(i+1).padStart(2,'0')}</b><span class="stamp"></span></span>
            ${act('flip',icon('flip',20)+'<span>暗面</span>','flip',`data-i="${i}" aria-pressed="false"`)}</div>
            <h3></h3>
            <p class="copy"></p>
            <div class="bottom"><span class="pill"></span>
            ${act('event',icon('rise',17)+'推演','event-link',`data-i="${i}" title="事态、暗流、幽默、情感与后续" aria-label="第 ${i+1} 则推演，事态、暗流、幽默、情感与后续"`)}
            ${act('people',icon('group',17)+'可能性','person-link',`data-i="${i}"`)}</div></article>`;
    }
    function writeNews(el,a,i,dark) {
        const find=sel=>el.querySelector(sel);
        const setText=(target,value)=>{if(target.textContent!==value)target.textContent=value??'';};
        if(el.classList.contains('dark')!==dark){
            el.classList.toggle('dark',dark);
            find('.flip').setAttribute('aria-pressed',String(dark));
            setText(find('.flip span'),dark?'明面':'暗面');
        }
        setText(find('.stamp'),dark?a.where+' · 暗面':a.when+' · '+a.where);
        setText(find('h3'),a.title);
        const body=find('.copy'),pill=find('.pill');
        setText(body,dark?a.back:a.text);
        setText(pill,dark?a.kind:a.tag);
        const color='pill '+(dark?'sand':tones[i%4]);
        if(pill.className!==color)pill.className=color;
        find('.event-link').classList.toggle('worked',!!a.paths||!!a.endings?.length);
        for(const old of el.querySelectorAll('.by,.lede,.seed,.projection-strip'))old.remove();
        if(dark)body.insertAdjacentHTML('beforebegin','<div class="by">'+icon('quote',16)+'<span>'+esc(a.by)+'</span></div>');
        else if(a.intro)body.insertAdjacentHTML('beforebegin','<p class="lede">'+esc(a.intro)+'</p>');
        const extra=dark?a.aside:a.seed;
        const below=(extra?'<div class="seed"><b>'+(dark?'追问':'取材')+'</b>'+esc(extra)+'</div>':'')+
            (a.paths?projectionStrip(a,i,dark):'');
        if(below)body.insertAdjacentHTML('afterend',below);
    }
    // The folded news card always prints the original text first.
    function projectionStrip(a,i,dark){
        const picked=scenario(a);
        const keys=(dark?['tide','emotion','humor']:['rise','humor','emotion']).filter(k=>picked[k]);
        if(!keys.length)return '';
        const key=keys[0],entry=picked.results[key];
        const snippet=key==='tide'?entry.layers[0]:entry.title;
        const label=keys.map(k=>levels[k][picked[k]]).join(' · ');
        return act('event','<span>推演 · '+esc(label)+'</span><b>'+esc(snippet)+'</b>'+icon('right',15),
            'projection-strip',`data-i="${i}" data-jump="${key}"`);
    }
    const pickerInfo={
        rise:['扩大影响范围','恢复原状'],
        tide:['增加内情层次','只看原暗面'],
        humor:['调节喜剧深度','撤去幽默'],
        emotion:['调节情感强度','撤去情感']
    };
    function eventPicker(a,which,active){
        const label=directionsByLayer[which],picked=active[which];
        const [description,off]=pickerInfo[which];
        const buttons=levels[which].slice(1).map((text,i)=>{
            const n=i+1,done=!!a.paths?.choices?.[which+n];
            const desc=done?'已保存，点按查看':'点按推演，会调用一次 API';
            return act('level',text,'event-level'+(done?' saved':''),
                `data-layer="${which}" data-i="${n}" aria-pressed="${picked===n}" title="${desc}" aria-label="${label}，${text}，${desc}"`);
        }).join('');
        return `<div class="event-picker">
            <div class="event-label"><h3>${icon(which,18)}${label}</h3>
            ${picked?act('level',off,'link',`data-layer="${which}" data-i="0"`):
            '<small>'+description+'</small>'}</div>
            <div class="level-set" role="group" aria-label="${label}">${buttons}</div>
            </div>`;
    }
    function sectionHead(kind,heading,marker){
        return `<div class="event-label"><h3>${icon(kind,18)}${esc(heading)}</h3><small>${esc(marker)}</small>
            ${act('top',icon('down',14),'link return-levels','aria-label="回到档位" title="回到档位"')}</div>`;
    }
    function sceneHTML(active,key){
        const scene=active.results[key];
        if(!scene)return '';
        return `<section class="case-block scene" id="result-${key}">
            ${sectionHead(key,levels[key][active[key]],directionsByLayer[key])}
            <h3 class="case-title">${esc(scene.title)}</h3>
            ${scene.beats.map(text=>'<p class="copy">'+esc(text)+'</p>').join('')}
            </section>`;
    }
    function detailLine(title,text){
        return `<div class="case-line"><b>${esc(title)}</b><p class="copy">${esc(text)}</p></div>`;
    }
    function endingHTML(b){
        if(!b?.endings?.length)return '';
        const v=b.endCursor||0,end=b.endings[v],count=b.endings.length;
        return `<section class="case-block finish" id="result-ending">
            ${sectionHead('time','推演后续','假设结局')}
            ${detailLine('谁来负责',end.duty)}
            <div class="case-line"><b>谁来办，怎么办</b>
            ${end.actions.map(x=>`<div class="measure"><strong>${esc(x.who)}</strong><p class="copy">${esc(x.did)}</p><p class="outcome">${esc(x.result)}</p></div>`).join('')}</div>
            ${detailLine('波及范围',end.reach)}
            ${detailLine('何时告一段落',end.settled)}
            ${detailLine('留下的变化',end.legacy)}
            ${count>1?`<div class="page-history">${act('pastEnd',icon('left',16),'link','aria-label="上一个后续" data-i="-1"'+(v?'':' disabled'))}
                后续 ${v+1} / ${count} ${act('pastEnd',icon('right',16),'link','aria-label="下一个后续" data-i="1"'+(v===count-1?' disabled':''))}</div>`:''}
            ${act('newEnd',icon('refresh',16)+'换个后续','secondary wide')}
            </section>`;
    }
    function eventPage(){
        const a=selected()[state.item],b=branchFor(a);
        const active=scenario(a),{rise,tide,up,down}=active;
        bar('事件推演',active.label?act('resetEvent','全部还原','action'):'','returnFeed');
        pane.innerHTML=`<div class="event-page">
            <details class="event-source"><summary>
                <span>${esc(a.tag)} · ${esc(a.when)} · ${esc(a.where)}</span>
                <strong>${esc(a.title)}${icon('down',15)}</strong></summary>
                <p class="copy">${esc(a.text)}</p>
                <details><summary>原暗面 · ${esc(a.by)}</summary><p class="copy">${esc(a.back)}</p></details>
            </details>
            ${Object.keys(levels).map(k=>eventPicker(a,k,active)).join('')}
            <div class="event-actions">${act('ending',icon('time',16)+(b?.endings?.length?'查看后续':'推演后续'),'primary')}
            ${act('people',icon('group',17)+'人物可能性','secondary',`data-i="${state.item}"`)}</div>
            <p class="case-tip">四项可自由搭配，每档都可能有好、坏或中性的走向。首次推演调用 API，带点的档位可回看。</p>
            ${up?`<section class="case-block" id="result-rise">
            ${sectionHead('rise',levels.rise[rise],'事态推演')}
            <h3 class="case-title">${esc(up.title)}</h3>
            <p class="copy">${esc(up.change)}</p>
            ${detailLine('谁受影响',up.impact)}
            ${detailLine('身在现场',up.choice)}</section>`:''}
            ${down?`<section class="case-block" id="result-tide">
            ${sectionHead('tide',levels.tide[tide],'暗流推演')}
            <details class="prior"><summary>原暗面 · ${esc(a.by)}</summary><p class="copy">${esc(a.back)}</p></details>
            ${down.layers.map((text,i)=>detailLine('第'+['一','二','三'][i]+'层',text)).join('')}
            ${detailLine('可追查的线索',down.clue)}</section>`:''}
            ${sceneHTML(active,'humor')}
            ${sceneHTML(active,'emotion')}
            ${endingHTML(b)}
            <p class="case-tip">只推演本条。后续和人物按组合保存，不写入正文、世界书或千千结。</p>
            ${active.label||b?.endings?.length?act('top',icon('rise',16)+'回到档位','link wide'):''}
        </div>`;
    }
    function seekResult(which){
        const el=$('#result-'+which);
        if(!el)return;
        const y=Math.max(0,pane.scrollTop+el.getBoundingClientRect().top-pane.getBoundingClientRect().top-6);
        if(dialog.hidden&&fold)fold.result=which;
        else pane.scrollTop=y;
    }
    function updateEvent(which){
        render(false);
        if(which)seekResult(which);
    }
    async function setLevel(which,n){
        const a=selected()[state.item];
        if(!Object.hasOwn(levels,which)||!levels[which][n])return;
        if(!n||a.paths?.choices?.[which+n]){
            chooseLayer(a,which,n);
            updateEvent(n?which:null);
            await storeRecord();
            return;
        }
        return runEvent(which,n);
    }
    function runEvent(which,n=0){
        const d=viewIssue(),idx=state.idx,a=selected()[state.item];
        const ending=which==='ending',label=ending?'推演后续':levels[which][n];
        return task(async t=>{
            const api=makeClient(context(),cfg,t.signal);
            const {book,names}=await dataFor(d,t);
            const mem=await memoryFor(t,d,idx,names,a,which);
            t.check();t.note(label+' · 只推演这一则…');
            const result=await deriveEvent(api,book,d,idx,a,which,n,names,mem);
            t.check();
            if(ending){
                const b=branchFor(a,true);
                b.endings=[...(b.endings||[]),result].slice(-3);
                b.endCursor=b.endings.length-1;
            }else chooseLayer(a,which,n,result);
            updateEvent(which);
            await storeRecord();
        });
    }
    function feed(){
        const rows=selected(),c=columns[state.idx];
        const control=act('refresh',icon('refresh',21),'action','aria-label="仅刷新本栏" title="仅刷新本栏"');
        bar(c.name,control,'',rows?.length?rows.length+' 条':'');
        if(!rows){
            pane.innerHTML=`<div class="blank">${icon(rail[state.idx],34)}<h3>${c.name}</h3>
            <p>${esc(lens(viewIssue(),state.idx).guided?lens(viewIssue(),state.idx).brief:c.voice)}</p>
            ${act('refresh','生成本栏 15 条','primary wide')}</div>`;
            return;
        }
        // Detach any card in mid-flip so its completion cannot affect the next column.
        if(!pane.firstElementChild?.matches('.news')||pane.childElementCount!==rows.length+1||pane.querySelector('[data-animating]')){
            pane.innerHTML=rows.map((_,i)=>newsFrame(i)).join('')+
                `<div class="footnote"><span></span>${act('top','回到最上面','link wide')}</div>`;
        }
        rows.forEach((a,i)=>writeNews(pane.children[i],a,i,state.flipped.has(idOf(state.idx,i))));
        $('.footnote span').textContent=(viewIssue().place||'')+' · 本栏完 ';
    }
    function flip(i) {
        const el=$('article[data-n="'+i+'"]'),a=selected()?.[i];
        if(!el||!a||el.dataset.animating)return;
        const token=idOf(state.idx,i);
        const on=!state.flipped.has(token);
        if(on)state.flipped.add(token);else state.flipped.delete(token);
        const replace=()=>{
            writeNews(el,a,i,on);
            delete el.dataset.animating;
        };
        if(!el.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){replace();return;}
        el.dataset.animating='yes';
        const mid='perspective(850px) rotateY(86deg)';
        const fx=el.animate([{transform:'none'},{transform:mid}],{duration:115,easing:'ease-in',fill:'forwards'});
        fx.onfinish=()=>{
            fx.cancel();replace();
            el.animate([{transform:'perspective(850px) rotateY(-86deg)'},{transform:'none'}],{duration:135,easing:'ease-out'});
        };
    }
    function refresh(){
        const d=state.record.issue,idx=state.idx;
        if(!d)return;
        return task(async t=>{
            const api=makeClient(context(),cfg,t.signal);
            const {book,names}=await dataFor(d,t);
            const mem=await memoryFor(t,d,idx,names);
            t.check();
            const news=await makeColumn(api,book,d,idx,names,t.note,mem);
            t.check();d.sections[idx]=news;
            for(let i=0;i<15;i++)state.flipped.delete(idOf(idx,i));
            state.positions[pageKey()]=0;
            render(false);await storeRecord();
        });
    }
    function people(){
        const a=selected()[state.item],b=branchFor(a),versions=b?.versions||[],v=b?.cursor||0,set=versions[v];
        const active=scenario(a).label;
        bar('可能性',act('reroll',icon('refresh',18)+' 换一组','action'),'returnFeed');
        const top='<div class="inset">'+esc(a.title)+(set?' · '+set.length+' 人':'')+
            (active?'<br>推演 · '+esc(active):'')+'</div>';
        if(!set){
            pane.innerHTML=top+`<div class="blank">${icon('group',35)}<h3>谁经历了这件事</h3>
            <p>${'从世界书或当地社会选出 1 至 5 人，推演每个人在此事中的处境。'}</p>
            ${act('reroll','推演人物','primary wide')}</div>`;
            return;
        }
        pane.innerHTML=top+set.map((p,i)=>`<article class="person">
            <div class="phead"><div class="seal ${p.source?'':'warm'}">${icon(p.source?'book':['leaf','tea','special','pen','eye'][i],23)}</div>
            <div><div class="person-name">${esc(p.name)}
            <span class="pill ${p.source?'':'sand'}">${p.onlyK?'千千结':p.knotted?'已对照':p.source?'世界书':'新人物'}</span>${p.gender?'<span class="pill blue">'+esc(p.gender)+'</span>':''}</div>
            <div class="note">${esc(p.profile)}</div></div></div>
            <div class="role">${esc(p.role)}</div>
            ${p.story.map(x=>'<p class="copy">'+esc(x)+'</p>').join('')}
            ${p.source?'<div class="note">设定出处 · '+esc(p.source)+'</div>':''}
            ${p.quote?'<details class="note"><summary>核对原文 · '+esc(p.ref)+'</summary><p class="source-quote">'+esc(p.quote)+'</p></details>':''}</article>`).join('')+
            `<div class="footnote">仅为推演 · 未写入正文</div>`+
            (versions.length>1?`<div class="page-history">${act('older',icon('left',17),'link','aria-label="上一组"'+(v===0?' disabled':''))}
            第 ${v+1} / ${versions.length} 组${act('newer',icon('right',17),'link','aria-label="下一组"'+(v===versions.length-1?' disabled':''))}</div>`:'');
    }
    function reroll(){
        const a=selected()[state.item];
        return task(async t=>{
            const api=makeClient(context(),cfg,t.signal);
            const {book,rows}=await dataFor(state.record.issue,t);
            const mem=await memoryFor(t,state.record.issue,state.idx,[],a);
            t.check();
            t.note('推演相关人物的经历…');
            const group=await peopleFor(api,book,rows,state.record.issue,a,mem,t.note);
            t.check();
            const b=branchFor(a,true);
            b.versions=[...(b.versions||[]),group].slice(-5);
            b.cursor=b.versions.length-1;
            render(false);await storeRecord();
        });
    }
    function revealTab(){
        if(!state)return;
        const b=tabs[state.idx],top=b.offsetTop;
        if(top<nav.scrollTop)nav.scrollTop=top;
        if(top+b.offsetHeight>nav.scrollTop+nav.clientHeight)nav.scrollTop=top+b.offsetHeight-nav.clientHeight;
    }
    function switchTab(idx){
        if(state.page==='proof'){
            if(!viewIssue()){state.idx=idx;header();}
            $('#firstCol').value=String(idx);rememberForm();
            message('将先读「'+columns[idx].name+'」。');return;
        }
        if(!viewIssue()) {
            state.idx=idx;
            header();
            message('已选「'+columns[idx].name+'」，请先定刊。');return;
        }
        if(state.page==='feed'&&idx===state.idx&&selected()){
            revealTab();queueDate();return;
        }
        savePosition();
        state.stack=[];state.idx=idx;state.page='feed';
        if(state.record.idx!==idx){
            state.record.idx=idx;
            void rememberColumn();
        }
        message();render();revealTab();
        if(!selected())return refresh();
    }
    function goDesk(update=false){
        state.stack=[];go('desk',false);return update?updateBooks():scan(false);
    }
    async function dispatch(a,i,button){
        if(a==='min'){minimize();return;}
        if(a==='cancel'){job?.abort.abort();return;}
        if(job||!state)return;
        if(a==='skins'){showChooser();return;}
        if(a==='unpick'){hideChooser(true);return;}
        if(a==='wear'){wear(button.dataset.look);return;}
        hideChooser();
        if(a!=='dismiss')message();
        switch(a){
            case 'dismiss':message();break;
            case 'rename':if(state.page!=='rename')push('rename');break;
            case 'issue':
                if(viewIssue()){if(state.page==='edition')back();else push('edition');}
                else if(state.page!=='proof'&&state.page!=='desk')return goDesk();
                break;
            case 'settings':
                if(state.page==='settings')back();else push('settings');break;
            case 'resetName':$('#title').value='环世界';break;
            case 'saveName':{
                state.record.title=val('title')||'环世界';
                if(viewIssue())viewIssue().title=state.record.title;
                await storeRecord();
                if(state.page==='rename')back();else render();break;
            }
            case 'back':back();break;
            case 'home':state.stack=[];go('feed');break;
            case 'top':pane.scrollTop=0;break;
            case 'new':return goDesk();
            case 'updateDesk':return goDesk(true);
            case 'save':return settingsDone();
            case 'loadConnection':return loadConnection();
            case 'clearConnection':return clearConnection(button);
            case 'models':return loadModelList();
            case 'manage':modelList=null;$('#model').value='';changeMode();return manageKey();
            case 'forget':remember(val('url'),'');$('#key').value='';$('#model').value='';modelList=null;changeMode();message('已清除本页该地址的密钥。');break;
            case 'resetFloat':cfg.pos=null;sync();placeFloat();message('浮标已复位。');break;
            case 'test':{
                const now=configFromUI();
                return task(async({signal,note})=>{
                    note('测试连接，不含本期资料…');
                    await makeClient(context(),now,signal)('Reply briefly.','请只回答「好」。',128,true);
                    return '已连接。点「保存设置」后生效。';
                });
            }
            case 'clear':
                if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent='再次点击，删除本聊天的刊物';return;}
                state.knots=null;state.memoryNote='';state.record={title:state.record.title};state.voiceDraft=null;state.positions={};state.flipped.clear();state.cache=null;
                if(state.shelf.pinned){delete state.shelf.pinned;await saveShelf(state);}
                await storeRecord();return goDesk();
            case 'clearBooks':{
                if(button.dataset.confirm!=='yes'){button.dataset.confirm='yes';button.textContent='再次点击，清除缓存和整理进度';return;}
                const owner=state;
                owner.shelf={};owner.sources=null;owner.cache=null;owner.review=null;owner.draft=null;
                owner.temporary=false;owner.scan++;
                if(owner.record.issue){
                    delete owner.record.issue.digest;delete owner.record.issue.excerpts;
                    for(const ed of [owner.record.issue,owner.record.other]){
                        for(const a of Object.values(ed?.sections||{}).flat()){
                            for(const b of [a,...Object.values(a.paths?.branches||{})])
                                for(const person of (b.versions||[]).flat())delete person.quote;
                        }
                    }
                }
                const [,deleted]=await Promise.all([storeRecord(),putIssue(owner.shelfKey,null)]);
                if(owner!==state)return;
                await goDesk();
                if(owner===state)message(deleted?'已清除世界书缓存。刊物仍可阅读。':'浏览器未能清除缓存，请检查存储权限。',!deleted);
                break;
            }
            case 'reload':return updateBooks();
            case 'entries':showEntries(i);break;
            case 'addBook':{
                const book=val('more');if(!book)return;
                return updateBooks(book);
            }
            case 'plan':return plan();
            case 'channel':$('#dmedium').value=presets[i];rememberForm();break;
            case 'reloadKnots':return checkKnots();
            case 'reframe':return reframe();
            case 'compare':return compare();
            case 'issueStart':return startEdition();
            case 'tab':return switchTab(i);
            case 'refresh':return refresh();
            case 'flip':return flip(i);
            case 'event':
                state.item=i;go('event',false);
                if(button.dataset.jump)seekResult(button.dataset.jump);
                break;
            case 'level':return setLevel(button.dataset.layer,i);
            case 'resetEvent':{
                const row=selected()[state.item];
                for(const k of Object.keys(levels))chooseLayer(row,k,0);
                updateEvent();await storeRecord();break;
            }
            case 'ending':
                if(branchFor(selected()[state.item])?.endings?.length){seekResult('ending');break;}
                return runEvent('ending');
            case 'newEnd':return runEvent('ending');
            case 'pastEnd':{
                const b=branchFor(selected()[state.item]);
                const pos=(b.endCursor||0)+i;
                if(!b.endings?.[pos])break;
                b.endCursor=pos;updateEvent('ending');await storeRecord();break;
            }
            case 'people':
                state.item=i;
                if(state.page==='event')push('people');else go('people',false);
                if(!branchFor(selected()[i])?.versions?.length)return reroll();break;
            case 'returnFeed':
                if(state.page==='people'&&state.stack.at(-1)==='event')back();else go('feed');
                break;
            case 'reroll':return reroll();
            case 'older':case 'newer':{
                const row=branchFor(selected()[state.item]);
                row.cursor+=a==='older'?-1:1;render(false);await storeRecord();break;
            }
        }
    }
    async function changeChat(force=false){
        const key=chatKey(context());
        if(current===key&&state&&!force)return;
        hideChooser();
        const run=++epoch;
        job?.abort.abort();job=null;busy(false);message();
        current=key;state=null;fold=null;headerKey=null;
        clearTimeout(dateTimer);
        $('header').innerHTML=act('min',icon('close',22),'close','aria-label="缩小"');
        $('.bar').innerHTML='';$('footer').hidden=true;pane.innerHTML='<div class="blank">打开本地刊物…</div>';
        if(dialog.hidden) return;
        const shelfKey=key?'books.v1/'+dataKey(key):'';
        const [record,local,position]=key?await Promise.all([getIssue(dataKey(key)),getIssue(shelfKey),getIssue(positionKey(key))]):[];
        const rec=record||{title:'环世界'},shelf=local?.src?.list?local:{};
        if(run!==epoch)return;
        if(rec.issue&&Number.isInteger(position?.idx)&&columns[position.idx])rec.idx=position.idx;
        state={record:rec,idx:rec.idx??0,item:0,page:rec.issue?'feed':'desk',stack:[],positions:{},
            flipped:new Set(),manual:shelf.manual||rec.manual||[],shelfKey,shelf,sources:shelf.src||null,
            choice:new Set(shelf.chosen||[]),omitted:new Set(shelf.omitted||[]),scan:0,cache:null};
        render(false);revealTab();
        if(!rec.issue)await scan();
    }
    // A mobile keyboard can both shrink and pan the visual viewport without
    // changing innerHeight. Keep the header and rail fixed inside that rectangle.
    function visibleArea(){
        const vv=window.visualViewport;
        const w=vv?.width||window.innerWidth,h=vv?.height||window.innerHeight;
        const x=vv?.offsetLeft||0,y=vv?.offsetTop||0;
        return {x,y,w,h};
    }
    function position(el,x,y,w,h){
        const css=el.style;
        css.left=x+'px';css.top=y+'px';
        css.width=w+'px';css.height=h+'px';
        // Some themes transform or zoom a containing block. Correct its actual
        // offset on browsers without a top layer, also for the floating button.
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height)return;
        const sx=r.width/w,sy=r.height/h;
        if(Math.abs(r.left-x)>.5)css.left=(x+(x-r.left)/sx)+'px';
        if(Math.abs(r.top-y)>.5)css.top=(y+(y-r.top)/sy)+'px';
        if(Math.abs(r.width-w)>.5)css.width=(w/sx)+'px';
        if(Math.abs(r.height-h)>.5)css.height=(h/sy)+'px';
    }
    function placeFloat(){
        if(float.hidden)return;
        const {x,y,w,h}=visibleArea();
        const unit=v=>Math.min(1,Math.max(0,v));
        float.style.right='auto';float.style.bottom='auto';
        position(float,x+5+unit(cfg.pos?.[0]??.989)*Math.max(1,w-54),
            y+5+unit(cfg.pos?.[1]??.68)*Math.max(1,h-54),44,44);
    }
    let keyboard=null;
    function keepInPane(el){
        if(!el||!pane.contains(el))return;
        const view=pane.getBoundingClientRect(),box=el.getBoundingClientRect();
        if(!box.height||!view.height)return;
        let bottom=box.bottom;
        if(el.id==='modelSearch'&&view.height>108)bottom=$('#modelSelect').getBoundingClientRect().bottom;
        const pad=Math.max(0,Math.min(12,(view.height-(bottom-box.top))/2));
        if(bottom>view.bottom-pad)pane.scrollTop+=bottom-view.bottom+pad;
        else if(box.top<view.top+pad)pane.scrollTop-=view.top+pad-box.top;
    }
    function fitPanel(reveal=false){
        if(dialog.hidden){placeFloat();return;}
        const {x,y,w,h}=visibleArea();
        const gap=h<450?4:w<=540?8:Math.min(28,h*.035);
        const width=Math.max(1,Math.min(w-(w<=540?14:24),635));
        const height=Math.max(1,Math.min(h-2*gap,960));
        dialog.classList.toggle('short',height<500);
        dialog.classList.toggle('tiny',height<295);
        position(dialog,x+(w-width)/2,y+(h-height)/2,width,height);
        // Undo only the temporary scroll made for a keyboard on this form.
        if(keyboard&&(!keyboard.el.isConnected||Math.abs(keyboard.w-w)>50))keyboard=null;
        if(keyboard){
            if(h<keyboard.h-72)keyboard.shrank=true;
            else if(keyboard.shrank&&h>=keyboard.h-36){
                pane.scrollTop=keyboard.top;
                keyboard=null;
            }
        }
        const field=root.activeElement;
        if(reveal&&field?.matches('input,textarea,select'))keepInPane(field);
    }
    let frame=0,adjustField=false,settle=[];
    function queueFit(reveal=false){
        adjustField=adjustField||reveal;
        if(frame)return;
        const update=()=>{frame=0;fitPanel(adjustField);adjustField=false;};
        frame=window.requestAnimationFrame?window.requestAnimationFrame(update):setTimeout(update,16);
    }
    function settleLayout(){
        queueFit(true);
        settle.forEach(clearTimeout);
        settle=[100,340,650].map(ms=>setTimeout(()=>queueFit(true),ms));
    }
    const resize=()=>queueFit(true),pan=()=>queueFit(false);
    window.visualViewport?.addEventListener('resize',resize,{passive:true});
    window.visualViewport?.addEventListener('scroll',pan,{passive:true});
    window.addEventListener('resize',resize,{passive:true});
    window.addEventListener('scroll',pan,{passive:true});
    window.addEventListener('orientationchange',settleLayout);
    window.addEventListener('pageshow',settleLayout);
    dialog.addEventListener('focusin',e=>{
        if(!e.target.matches('input,select,textarea'))return;
        if(!keyboard?.shrank&&e.target.matches('input:not([type=checkbox]),textarea')){
            const {w,h}=visibleArea();
            keyboard={el:e.target,w,h,top:pane.scrollTop,shrank:false};
        }
        settleLayout();
    });
    dialog.addEventListener('focusout',e=>{if(e.target.matches('input,select,textarea'))settleLayout();});
    $('link[rel="stylesheet"]').addEventListener('load',settleLayout);
    let drag=null,bypass=0;
    float.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return;
        bypass=0;
        const r=float.getBoundingClientRect();
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,l:r.left,t:r.top,moved:false};
        float.setPointerCapture(e.pointerId);
    });
    float.addEventListener('pointermove',e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(dx,dy)<6)return;
        drag.moved=true;
        const {x,y,w,h}=visibleArea();
        cfg.pos=[(drag.l+dx-x-5)/Math.max(1,w-54),(drag.t+dy-y-5)/Math.max(1,h-54)].map(v=>Math.min(1,Math.max(0,v)));
        placeFloat();
    });
    const dragEnd=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        if(drag.moved){bypass=performance.now()+480;sync();}
        drag=null;
    };
    float.addEventListener('pointerup',dragEnd);
    float.addEventListener('pointercancel',dragEnd);
    float.addEventListener('lostpointercapture',dragEnd);
    float.addEventListener('click',e=>{if(e.detail===0||performance.now()>bypass)open();});
    function minimize(){
        hideChooser();
        if(!dialog.hidden) {
            fold={y:keyboard?.shrank&&keyboard.el.isConnected?keyboard.top:pane.scrollTop,nav:nav.scrollTop,s:state};
            keyboard=null;
            root.activeElement?.blur();
            if(dialog.hasAttribute('popover')&&dialog.matches(':popover-open'))dialog.hidePopover();
            dialog.hidden=true;
        }
        float.hidden=!cfg.showFloat;
        placeFloat();
    }
    function open(showSettings=false){
        float.hidden=true;
        float.classList.remove('unread');
        const keep=fold&&state&&fold.s===state;
        const oldScroll=keep?fold.y:pane.scrollTop,oldNav=keep?fold.nav:nav.scrollTop,jump=keep&&fold.result;
        fold=null;
        if(dialog.hidden){
            dialog.hidden=false;
            paint();
            if(dialog.hasAttribute('popover')){
                try{dialog.showPopover();}catch{dialog.removeAttribute('popover');}
            }
        }
        fitPanel();settleLayout();
        dialog.focus({preventScroll:true});
        pane.scrollTop=oldScroll;nav.scrollTop=oldNav;
        if(jump&&state?.page==='event')seekResult(jump);
        const needSettings=showSettings===true;
        const ready=()=>{
            if(!state||job)return;
            if(needSettings)hideChooser();
            if(needSettings&&state.page!=='settings')push('settings');
            else if(state.page==='desk'){savePosition();render();}
            else if(state.page==='feed'){clearTimeout(dateTimer);void checkDate();}
        };
        if(!state||current!==chatKey(context()))changeChat().then(ready).catch(e=>message(e.message,true));
        else ready();
    }
    dialog.addEventListener('click',e=>{
        if(e.target===dialog){
            const r=dialog.getBoundingClientRect();
            if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)minimize();
            return;
        }
        const b=e.target.closest('button[data-do]');
        if(!b||b.disabled)return;
        e.preventDefault();e.stopPropagation();
        dispatch(b.dataset.do,Number(b.dataset.i),b).catch(err=>message(err.message,true));
    });
    dialog.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape'&&!e.isComposing){e.preventDefault();if(chooser.hidden)minimize();else hideChooser(true);return;}
        if(e.key==='Enter'&&e.target.id==='title'&&!e.isComposing){e.preventDefault();root.querySelector('[data-do="saveName"]').click();}
    });
    dialog.addEventListener('change',e=>{
        const t=e.target;
        if(t.id==='knotsOn'){
            state.record.knotsOn=t.checked;
            $('#knotsBox').hidden=!t.checked;
            if(!t.checked){state.knots=null;state.memoryNote='';$('#knotsReport').textContent='将在生成时读取，也可先检查。';}
            void storeRecord();
        }
        if(t.id==='knotsLimit'){state.record.knotsLimit=Number(t.value);void storeRecord();}
        if(state?.page==='proof')rememberForm();
        else if(state?.page==='desk'&&(e.target.id==='dtone'||e.target.id==='dtoneText'))syncVoice();
        if(t.id==='mode'){resetConnectionForm();message();}
        if(t.id==='modelSelect'&&t.value){
            $('#model').value=t.value;
            $('#modelSearch').value='';
            drawModels();message();
        }
        if(t.dataset.src!==undefined){
            const b=state.sources.list[Number(t.dataset.src)];
            if(t.checked)state.choice.add(b.id);else state.choice.delete(b.id);
            sourceCount();
        }
        if(t.dataset.entry!==undefined){
            const b=state.sources.list[Number(t.dataset.entry)],key=JSON.stringify([b.id,Number(t.dataset.pos)]);
            if(t.checked)state.omitted.delete(key);else state.omitted.add(key);
            sourceCount();
        }
    });
    dialog.addEventListener('input',e=>{
        if(state?.page==='proof')rememberForm();
        else if(state?.page==='desk'&&(e.target.id==='dtone'||e.target.id==='dtoneText'))syncVoice();
        if(e.target.id==='url'||e.target.id==='key'){
            if(e.target.id==='url'||val('modelSelect'))$('#model').value='';
            modelList=null;message();
            if(e.target.id==='url')$('#key').value='';
            changeMode();
        }
        if(e.target.id==='modelSearch')drawModels();
        if(e.target.id==='model'){
            const el=$('#modelSelect');
            el.value=val('model');
            if(el.selectedIndex<0)el.value='';
            message();
        }
    });
    placeFloat();float.hidden=!cfg.showFloat;
    const evt=ctx.eventTypes||ctx.event_types;
    if(evt?.CHAT_CHANGED)ctx.eventSource?.on(evt.CHAT_CHANGED,()=>{
        if(current!==chatKey(context()))changeChat(true).catch(e=>message(e.message,true));
    });
    const label='环世界 · 社会讯息';
    function addButton(parent,id,style,fn=open,title=label){
        if(!parent||document.getElementById(id))return;
        const btn=document.createElement('div');btn.id=id;btn.className=style;
        btn.setAttribute('role','button');btn.tabIndex=0;
        btn.innerHTML='<i class="fa-solid fa-newspaper"></i> <span>'+title+'</span>';
        btn.addEventListener('click',fn);
        btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});
        parent.appendChild(btn);
    }
    if(ctx.actions?.register) ctx.actions.register('huanshijie:open',{place:'wand',label,icon:'fa-newspaper',run:open});
    else addButton(document.querySelector('#extensionsMenu'),'hsj-open','list-group-item flex-container flexGap5 interactable');
    addButton(document.querySelector('#extensions_settings2')||document.querySelector('#extensions_settings'),'hsj-open-prefs','menu_button menu_button_icon interactable',()=>open(true),'环世界 · API 设置');
}
{
    const c=context(),ready=c?.eventTypes?.APP_READY??c?.event_types?.APP_READY;
    if(c?.eventSource&&ready)c.eventSource.on(ready,launch);
    if(document.readyState!=='loading'&&c?.extensionSettings)launch();
    else document.addEventListener('DOMContentLoaded',()=>{if(context()?.extensionSettings)launch();},{once:true});
}
