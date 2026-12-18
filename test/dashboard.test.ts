import {it,expect,vi,afterEach} from 'vitest';
import {mountDashboard} from '../src/dashboard/ui';
import {start} from '../src/content/engine.js';
import {defaults,validate} from '../src/shared/settings';
let dashboard:Awaited<ReturnType<typeof mountDashboard>>|undefined;
afterEach(()=>{dashboard?.dispose();dashboard=undefined;document.body.replaceChildren();vi.restoreAllMocks();});
async function setup(clefProfile:any={key:'saved-clef',accountId:'a'.repeat(32),model:'clef'}){
 let notify=()=>{};
 let state:any={settings:{...defaults,aiEnabled:true},local:{provider:'jev',profiles:{jev:{key:'saved-jev'},openai:{key:'saved-openai'},clef:clefProfile}},history:[],ai:{ready:true,stopped:false,blockedUntil:0}};
 const api={call:vi.fn(async(type:string,data?:any)=>{if(type==='SAVE'){state={...state,settings:validate(data.settings),local:structuredClone(data.local)};}if(type==='PERMISSION')return true;return structuredClone(state);}),onChange:(fn:()=>void)=>{notify=fn;}};
 const root=document.createElement('div');document.body.append(root);dashboard=await mountDashboard(root,api);return {root,api,notify:()=>notify()};
}
function click(root:HTMLElement,label:string){const button=Array.from(root.querySelectorAll('button')).find(b=>b.textContent===label);if(!button)throw Error(label);button.click();}
it.each(['ja','en'])('%sで追加した空行と一致方式・フォーカスを保存後の通知で消さない',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api,notify}=await setup();
  const name=root.querySelector<HTMLInputElement>('.display-name-row input')!;name.value='既存';name.dispatchEvent(new Event('input',{bubbles:true}));await dashboard!.save();
  root.querySelector<HTMLButtonElement>('.display-name-add')!.click();root.querySelector<HTMLButtonElement>('.display-name-add')!.click();
  const rows=Array.from(root.querySelectorAll('.display-name-row')),draft=rows[2].querySelector('input')!,mode=rows[2].querySelector('select')!;mode.value='exact';mode.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();
  notify();await vi.waitFor(()=>expect(api.call).toHaveBeenCalledWith('GET'));for(let i=0;i<10;i++)await Promise.resolve();
  expect(Array.from(root.querySelectorAll('.display-name-row'))).toEqual(rows);expect(document.activeElement).toBe(draft);expect(mode.value).toBe('exact');
  draft.value='  追加  ';draft.dispatchEvent(new Event('input',{bubbles:true}));await dashboard!.save();notify();for(let i=0;i<10;i++)await Promise.resolve();
  expect(root.querySelectorAll('.display-name-row')).toHaveLength(3);expect(document.activeElement).toBe(draft);expect(draft.value).toBe('  追加  ');
  expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].settings.displayNameRules).toEqual([{name:'既存',match:'partial'},{name:'追加',match:'exact'}]);
 }finally{document.documentElement.lang='ja';}
});
it('同期で表示名の設定内容が変わった通知は画面へ反映する',async()=>{
 const {root,api,notify}=await setup();root.querySelector<HTMLButtonElement>('.display-name-add')!.click();await dashboard!.save();
 const original=api.call.getMockImplementation()!;api.call.mockImplementation(async(type,data)=>{const state=await original(type,data);return type==='GET'?{...state,settings:{...state.settings,displayNameRules:[{name:'同期された名前',match:'exact'}]}}:state;});
 notify();await vi.waitFor(()=>expect(root.querySelector<HTMLInputElement>('.display-name-row input')!.value).toBe('同期された名前'));
 expect(root.querySelectorAll('.display-name-row')).toHaveLength(1);expect(root.querySelector<HTMLSelectElement>('.display-name-row select')!.value).toBe('exact');
});
it('ポスト内容と投稿者を対等なグループに分け、照合設定とAIを内容側へまとめる',async()=>{
 const {root}=await setup(),content=root.querySelector<HTMLElement>('.content-filter')!,author=root.querySelector<HTMLElement>('.author-filter')!,general=root.querySelector<HTMLElement>('.general-settings')!;
 expect(content.parentElement).toBe(author.parentElement);expect(content.compareDocumentPosition(author)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(content.querySelector('summary')!.textContent).toBe('ポスト内容による非表示');expect(author.querySelector('summary')!.textContent).toBe('投稿者による非表示');expect(content.querySelector('.keyword-matching')).not.toBeNull();expect(content.querySelector('.ai-section')).not.toBeNull();expect(author.querySelector('.keyword-matching,.ai-section')).toBeNull();
 expect(general.querySelector('[aria-label="ポストの除外を有効にする"]')).not.toBeNull();expect(general.querySelector('[aria-label="ページ上の「○件非表示中」チップを表示する"]')).not.toBeNull();
 expect(root.querySelectorAll('[role="status"]')).not.toHaveLength(0);
});
it.each(['ja','en'])('%sでAIと独立した投稿者欄を表示し、ID・名前・照合方式を保存する',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api}=await setup(),author=root.querySelector<HTMLElement>('.author-filter')!;
  const ai=root.querySelector<HTMLInputElement>(lang==='ja'?'[aria-label="AI判定を利用"]':'[aria-label="Use AI classification"]')!;ai.checked=false;ai.dispatchEvent(new Event('change',{bubbles:true}));
  expect(author.closest('.ai-section')).toBeNull();expect(author.querySelector('textarea:disabled')).toBeNull();
  const ids=author.querySelector('textarea')!,names=author.querySelector<HTMLInputElement>('.display-name-row input')!;ids.value='@Example\n@another';names.value='公式サポート';author.querySelector('select')!.value='exact';ids.dispatchEvent(new Event('input',{bubbles:true}));await dashboard!.save();
  const saved=api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].settings;expect(saved).toMatchObject({aiEnabled:false,accountIds:['example','another'],displayNameRules:[{name:'公式サポート',match:'exact'}]});
  expect(author.textContent).toContain(lang==='ja'?'完全一致':'Exact match');expect(author.querySelector('.display-name-editor')!.textContent).not.toContain(lang==='ja'?'自動保存':'automatically');expect(api.call.mock.calls.some(c=>c[0]==='DECIDE')).toBe(false);
 }finally{document.documentElement.lang='ja';}
});
it('行の方式変更と削除を自動保存し、保存待ちの追加入力も失わない',async()=>{
 const {root,api}=await setup(),original=api.call.getMockImplementation()!;let release!:()=>void,first=true;
 api.call.mockImplementation(async(type,data)=>{if(type==='SAVE'&&first){first=false;await new Promise<void>(resolve=>release=resolve);}return original(type,data);});
 const firstRow=root.querySelector('.display-name-row')!,name=firstRow.querySelector('input')!,mode=firstRow.querySelector('select')!;name.value='田中';mode.value='exact';name.dispatchEvent(new Event('input',{bubbles:true}));const closing=dashboard!.close();await vi.waitFor(()=>expect(release).toBeTypeOf('function'));
 root.querySelector<HTMLButtonElement>('.display-name-add')!.click();const second=root.querySelectorAll('.display-name-row')[1].querySelector('input')!;second.value='速報';second.dispatchEvent(new Event('input',{bubbles:true}));release();await closing;
 expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].settings.displayNameRules).toEqual([{name:'田中',match:'exact'},{name:'速報',match:'partial'}]);
 firstRow.querySelector('button')!.click();await vi.waitFor(()=>expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].settings.displayNameRules).toEqual([{name:'速報',match:'partial'}]));
});
it('設定JSONから投稿者条件を読み込み、保存履歴からも復元する',async()=>{
 const {root,api}=await setup(),original=api.call.getMockImplementation()!,old={...defaults,accountIds:['history_author'],displayNameRules:[{name:'履歴の表示名',match:'exact' as const}]};
 api.call.mockImplementation(async(type,data)=>{const result=await original(type,data);return type==='GET'?{...result,history:[{time:Date.now(),settings:old}]}:result;});
 const file=root.querySelector<HTMLInputElement>('input[type="file"]')!;Object.defineProperty(file,'files',{value:[{size:100,text:async()=>JSON.stringify({...old,accountIds:['@Imported']})}]});vi.spyOn(window,'confirm').mockReturnValue(true);
 file.dispatchEvent(new Event('change'));await vi.waitFor(()=>expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)?.[1].settings.accountIds).toEqual(['imported']));
 // 同期・再表示のGETを経ず、履歴の取得を伴う読み込みで最新状態を使う。
 const state=await api.call('GET');dashboard!.dispose();dashboard=await mountDashboard(root,{call:async(type,data)=>type==='GET'?state:api.call(type,data)});
 click(root,'保存履歴から復元');click(root,'この履歴を復元');await vi.waitFor(()=>expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)?.[1].settings.accountIds).toEqual(['history_author']));
});
it('接続先変更で保存済みの他社キーを混ぜず、非表示条件を保持する',async()=>{
 const {root,api}=await setup();const words=root.querySelector('textarea')!;words.value='キーワード';words.dispatchEvent(new Event('input',{bubbles:true}));
 const provider=root.querySelector('[aria-label="利用するAI"]') as HTMLSelectElement;provider.value='clef';provider.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();
 const saved=api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1];expect(saved.settings.rows).toEqual(['キーワード']);expect(saved.local.provider).toBe('clef');expect(saved.local.profiles.jev.key).toBe('saved-jev');expect(saved.local.profiles.clef.key).toBe('saved-clef');
 expect((root.querySelector('[aria-label="Cloudflare APIトークン"]') as HTMLInputElement).value).toBe('');
});
it('キャッシュ消去の確認でキャンセルし、承認時だけ消去する',async()=>{
 const {root,api}=await setup();const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);click(root,'判定キャッシュを消去');await Promise.resolve();expect(api.call.mock.calls.some(c=>c[0]==='CLEAR')).toBe(false);
 confirm.mockReturnValue(true);click(root,'判定キャッシュを消去');await vi.waitFor(()=>expect(api.call.mock.calls.some(c=>c[0]==='CLEAR')).toBe(true));expect(root.textContent).toContain('判定キャッシュを消去しました。');
});
it('設定JSONには認証情報を含めず、通常設定だけを保存する',()=>{const settings=validate({...defaults,local:{key:'secret'},key:'secret',rows:['語']});expect(JSON.stringify(settings)).not.toContain('secret');expect(settings.rows).toEqual(['語']);});
it('閉じる操作は保存中の追加入力も保存し終えてから閉じる',async()=>{
 const {root,api}=await setup(),original=api.call.getMockImplementation()!;let release!:()=>void,first=true;
 api.call.mockImplementation(async(type,data)=>{if(type==='SAVE'&&first){first=false;await new Promise<void>(r=>release=r);}return original(type,data);});
 const area=root.querySelector('textarea')!;area.value='最初';area.dispatchEvent(new Event('input',{bubbles:true}));const closing=dashboard!.close();
 await vi.waitFor(()=>expect(release).toBeTruthy());area.value='続けて入力';area.dispatchEvent(new Event('input',{bubbles:true}));release();await closing;
 expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].settings.rows).toEqual(['続けて入力']);expect(api.call.mock.calls.at(-1)![0]).toBe('CLOSE');
});
it('閉じる直前の保存に失敗した場合は入力内容を残して閉じない',async()=>{
 const {root,api}=await setup(),original=api.call.getMockImplementation()!;
 api.call.mockImplementation(async(type,data)=>{if(type==='SAVE')throw Error('保存失敗');return original(type,data);});
 const area=root.querySelector('textarea')!;area.value='残す内容';area.dispatchEvent(new Event('input',{bubbles:true}));
 await expect(dashboard!.close()).rejects.toThrow('保存失敗');expect(area.value).toBe('残す内容');expect(api.call.mock.calls.some(c=>c[0]==='CLOSE')).toBe(false);expect(root.querySelector('.status.error')!.textContent).toBe('保存失敗');
});
it('定期更新で詳細行を取得せず、Console操作時には最新の行を取得する',async()=>{
 const {root,api}=await setup();await dashboard!.refreshPage();
 expect(api.call.mock.calls.filter(c=>c[0]==='PAGE').every(c=>c[1]?.details!==true)).toBe(true);
 const output=vi.spyOn(console,'table').mockImplementation(()=>{});
 click(root,'判定詳細をConsoleに出力');
 await vi.waitFor(()=>expect(api.call).toHaveBeenCalledWith('PAGE',expect.objectContaining({details:true})));
 expect(output).toHaveBeenCalled();
});
it('APIキーを削除したときだけ対象プロファイルのキーを空にする',async()=>{const {root,api}=await setup();vi.spyOn(window,'confirm').mockReturnValue(true);click(root,'APIキーを削除');await vi.waitFor(()=>expect(api.call.mock.calls.some(c=>c[0]==='SAVE')).toBe(true));const saved=api.call.mock.calls.find(c=>c[0]==='SAVE')![1];expect(saved.local.profiles.jev.key).toBe('');expect(saved.local.profiles.openai.key).toBe('saved-openai');});
it('保存応答を待つ間に入力した新しいAPIキーを消さない',async()=>{
 let state:any={settings:{...defaults},local:{provider:'jev',profiles:{}},ai:{ready:false},history:[]},resolve:any;
 const api={call:vi.fn(async(type:string,data?:any)=>{if(type==='SAVE'){const next={...state,settings:data.settings,local:structuredClone(data.local)};return new Promise(r=>resolve=()=>{state=next;r(structuredClone(state));});}return structuredClone(state);})};
 const root=document.createElement('div');document.body.append(root);dashboard=await mountDashboard(root,api);
 const key=root.querySelector('input[type="password"]') as HTMLInputElement;key.value='first-key';const saving=dashboard.save();await vi.waitFor(()=>expect(resolve).toBeTruthy());
 key.value='second-key';key.dispatchEvent(new Event('input',{bubbles:true}));resolve();await saving;expect(key.value).toBe('second-key');
 const nextSaving=dashboard.save();await Promise.resolve();await Promise.resolve();resolve();await nextSaving;
 expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local.profiles.jev.key).toBe('second-key');
});
it('未設定ならAIがOFFでもブロック全体と状況欄をエラー表示にする',async()=>{
 const state:any={settings:{...defaults},local:{provider:'jev',profiles:{}},history:[],ai:{ready:false,configured:false,permitted:false,stopped:false}};const root=document.createElement('div');document.body.append(root);dashboard=await mountDashboard(root,{call:async()=>structuredClone(state)});
 expect(root.querySelector('.ai-section')!.classList.contains('unavailable')).toBe(true);expect(root.querySelector('.notice')!.getAttribute('role')).toBe('alert');expect(root.textContent).toContain('利用AIが未設定のため機能しません');expect(root.textContent).not.toContain('ポスト本文で非除外判定');
});
it('無効なキーの全体エラーを上部と状況欄に表示する',async()=>{const state:any={settings:{...defaults,aiEnabled:true},local:{provider:'jev',profiles:{jev:{key:'invalid'}}},ai:{ready:true,stopped:true,message:'HTTP 401',advice:'キーを入力し直してください。'},history:[]};const root=document.createElement('div');document.body.append(root);dashboard=await mountDashboard(root,{call:async()=>structuredClone(state)});expect(root.querySelector('.ai-section.unavailable')).not.toBeNull();expect(root.querySelector('.error-notice')!.textContent).toContain('HTTP 401');expect(root.querySelector('.error-notice')!.textContent).toContain('キーを入力し直してください。');});
it('重複整理は行ごとのcaseとrateを保ち、元に戻せる',async()=>{const {root}=await setup();const area=root.querySelector('textarea')!;area.value='ABC\nabc\nABC||case:1\nABC||rate:90';click(root,'重複を整理');expect(area.value).toBe('ABC\nABC||case:1\nABC||rate:90');click(root,'並べ替え・整理を元に戻す');expect(area.value).toBe('ABC\nabc\nABC||case:1\nABC||rate:90');});
it('英語でも同じ設定項目と操作を表示する',async()=>{document.documentElement.lang='en';try{const {root}=await setup();expect(root.textContent).toContain('AI exclusion classification');expect(root.textContent).toContain('Restore from history');expect(root.textContent).not.toContain('本文を取得');const option=root.querySelector('[aria-label="AI provider"]') as HTMLSelectElement;option.value='openai';option.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();expect(root.querySelector('[aria-label="OpenAI API key"]')).not.toBeNull();}finally{document.documentElement.lang='ja';}});

it('設定画面の一時表示とチップのショートカットが同じ状態を使い、双方の表示を更新する',async()=>{
 const original=Element.prototype.attachShadow;vi.spyOn(Element.prototype,'attachShadow').mockImplementation(function(this:Element,options){return original.call(this,{...options,mode:'open'});});
 document.body.innerHTML='<article role="article"><a href="/a/status/123"><time>今</time></a><div data-testid="tweetText">対象の本文</div></article>';
 const state={settings:{...defaults,rows:['対象']},local:{provider:'jev',profiles:{}},ai:{ready:false,stopped:false,blockedUntil:0},history:[],provider:'jev',revision:1};
 const engine=await start({call:async(type:string)=>type==='GET'?structuredClone(state):undefined});
 try{
  const root=document.createElement('div');document.body.append(root);dashboard=await mountDashboard(root,{call:async(type)=>type==='PAGE'||type==='PAUSE'?{...(type==='PAUSE'?engine.pause():engine.snapshot(false)),connected:true,tabId:1}:structuredClone(state)});
  await dashboard.refreshPage();click(root,'一時的に全件表示');await vi.waitFor(()=>expect(root.querySelector('.footer button')!.textContent).toBe('除外を再開'));
  const pause=engine.root.querySelector('[data-pause-control]')!.shadowRoot!.querySelector('button')!;
  expect(pause.getAttribute('aria-pressed')).toBe('true');expect(document.querySelector('[data-xpf-hidden]')).toBeNull();
  pause.click();await dashboard.refreshPage();expect(root.querySelector('.footer button')!.textContent).toBe('一時的に全件表示');expect(pause.getAttribute('aria-pressed')).toBe('false');expect(document.querySelector('[data-xpf-hidden]')).not.toBeNull();
 }finally{engine.dispose();}
});

it.each(['ja','en'])('代替の設定タブでは元ページの再読み込み案内を%sで表示する',async lang=>{
 const previous=location.href;document.documentElement.lang=lang;history.replaceState({},'','/?tab=1&reload=1');
 try{const {root}=await setup();expect(root.querySelector('.notice')!.textContent).toContain(lang==='ja'?'元のXページを再読み込み':'Reload the original X page');}
 finally{history.replaceState({},'',previous);document.documentElement.lang='ja';}
});

it('TSVコピー完了を待ってからY版と同じCopied!表示を出す',async()=>{
 const {root,api}=await setup();let finish!:()=>void;const copy=vi.fn(()=>new Promise<void>(resolve=>finish=resolve));Object.assign(api,{copy});
 click(root,'判定詳細をTSVでコピー');await vi.waitFor(()=>expect(copy).toHaveBeenCalled());expect(root.querySelector('.copy-toast')).toBeNull();
 finish();await vi.waitFor(()=>expect(root.querySelector('.copy-toast')!.textContent).toBe('✔ Copied!'));expect(root.querySelector('.copy-toast')!.getAttribute('role')).toBe('status');
});
it('TSVコピーが失敗した場合は成功表示を出さず、エラーを表示する',async()=>{
 const {root,api}=await setup();Object.assign(api,{copy:vi.fn(async()=>{throw Error('clipboard blocked');})});
 click(root,'判定詳細をTSVでコピー');await vi.waitFor(()=>expect(root.querySelector('.status.error')!.textContent).toBe('clipboard blocked'));expect(root.querySelector('.copy-toast')).toBeNull();
});
it('Xの画面準備待ちでは一時表示を無効にし、準備後の定期更新で操作可能に戻す',async()=>{
 const {root,api}=await setup(),original=api.call.getMockImplementation()!;let initializing=true;
 api.call.mockImplementation(async(type,data)=>type==='PAGE'?{connected:true,initializing,paused:false,hiddenWords:[],message:'Xの画面を準備中です',stats:{},summary:{},rows:[]}:original(type,data));
 for(let i=0;i<10;i++)await Promise.resolve();await dashboard!.refreshPage();
 const pause=Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='一時的に全件表示')!;expect(pause.disabled).toBe(true);
 initializing=false;await dashboard!.refreshPage();expect(pause.disabled).toBe(false);
});

it('デバッグ継続出力は通常のSAVEに混ぜず、元のタブの専用操作で切り替える',async()=>{
 const {root,api}=await setup();await dashboard!.save();api.call.mockClear();const original=api.call.getMockImplementation()!;let enabled=false;
 api.call.mockImplementation(async(type,data)=>type==='PAGE'?{connected:true,tabId:1,debugEnabled:enabled,paused:false}:type==='DEBUG_SET'?(enabled=data!.enabled,{connected:true,tabId:1,debugEnabled:enabled,paused:false}):original(type,data));
 for(let i=0;i<10;i++)await Promise.resolve();await dashboard!.refreshPage();const field=root.querySelector<HTMLInputElement>('[aria-label="Consoleに継続出力（デバッグ用）"]')!;expect(field.checked).toBe(false);expect(field.disabled).toBe(false);
 field.click();await vi.waitFor(()=>expect(field.disabled).toBe(false));expect(field.checked).toBe(true);await dashboard!.save();expect(api.call).toHaveBeenCalledWith('DEBUG_SET',{tabId:1,enabled:true});expect(api.call.mock.calls.filter(c=>c[0]==='SAVE')).toHaveLength(0);
 await dashboard!.refreshPage();expect(field.checked).toBe(true);
});


it.each(['ja','en'])('%sで競合のローカル・クラウドタグを付け、候補をそのまま採用する',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api}=await setup(),docs=[{clock:{cloud:1},settings:{...defaults,rows:['cloud']}},{clock:{local:1},settings:{...defaults,rows:['local']}}];
  api.call.mockImplementation(async(type:string)=>type.startsWith('SYNC')?{enabled:true,message:'conflict',conflicts:docs,conflictSources:['cloud','local']}:{settings:defaults,local:{provider:'jev',profiles:{}},ai:{ready:false},history:[]});
  click(root,lang==='ja'?'同期を確認':'Check sync');await vi.waitFor(()=>expect(root.querySelectorAll('.sync-origin')).toHaveLength(2));
  expect(Array.from(root.querySelectorAll('.sync-origin')).map(tag=>tag.textContent)).toEqual(lang==='ja'?['クラウド','ローカル']:['Cloud','Local']);
  const cards=Array.from(root.querySelectorAll('.sync-conflict-card'));expect(cards).toHaveLength(2);expect(cards[0].querySelector('code')!.textContent).toContain('cloud');expect(cards[1].querySelector('code')!.textContent).toContain('local');expect(cards[1].querySelector<HTMLPreElement>('pre')!.tabIndex).toBe(0);expect(cards.map(card=>card.querySelector('button')!.textContent)).toEqual(lang==='ja'?['設定1を採用','設定2を採用']:['Use settings 1','Use settings 2']);cards[1].querySelector<HTMLButtonElement>('button')!.click();await vi.waitFor(()=>expect(api.call).toHaveBeenCalledWith('SYNC_RESOLVE',{doc:docs[1]}));
 }finally{document.documentElement.lang='ja';}
});

it.each(['ja','en'])('%sでSubQを選び、専用キーを保存して接続許可を要求できる',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api}=await setup(),provider=root.querySelector<HTMLSelectElement>(lang==='ja'?'[aria-label="利用するAI"]':'[aria-label="AI provider"]')!;
  provider.value='subq';provider.dispatchEvent(new Event('change',{bubbles:true}));const key=root.querySelector<HTMLInputElement>(lang==='ja'?'[aria-label="SubQ APIキー"]':'[aria-label="SubQ API key"]')!;expect(key).not.toBeNull();expect(key.value).toBe('');key.value='subq-only';key.dispatchEvent(new Event('input',{bubbles:true}));await dashboard!.save();
  const saved=api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local;expect(saved.provider).toBe('subq');expect(saved.profiles.subq).toMatchObject({key:'subq-only',model:'subq-snap-1.3'});expect(saved.profiles.jev.key).toBe('saved-jev');
  click(root,lang==='ja'?'この接続先への通信を許可':'Allow connections to this provider');await vi.waitFor(()=>expect(api.call).toHaveBeenCalledWith('PERMISSION',{provider:'subq'}));
  provider.value='jev';provider.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local.profiles.subq.key).toBe('subq-only');
 }finally{document.documentElement.lang='ja';}
});

it.each(['ja','en'])('%sでClef 2を選んで保存し、他の接続先へ切り替えてもモデルと認証を保持する',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api}=await setup(),provider=root.querySelector<HTMLSelectElement>(lang==='ja'?'[aria-label="利用するAI"]':'[aria-label="AI provider"]')!;
  provider.value='clef';provider.dispatchEvent(new Event('change',{bubbles:true}));const model=root.querySelector<HTMLSelectElement>(lang==='ja'?'[aria-label="Clefモデル"]':'[aria-label="Clef model"]')!;
  expect(Array.from(model.options).map(o=>o.value)).toEqual(['clef','clef-2','clef-flash']);expect(model.value).toBe('clef');model.value='clef-2';model.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();
  for(const id of ['jev','clef']){provider.value=id;provider.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();}
  expect(model.value).toBe('clef-2');expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local.profiles.clef).toMatchObject({model:'clef-2',key:'saved-clef',accountId:'a'.repeat(32)});
 }finally{document.documentElement.lang='ja';}
});
it.each(['clef-flash',undefined])('保存済みモデル%jを表示し、新規設定だけClef-flashを初期選択する',async savedModel=>{
 const {root,api}=await setup(savedModel?{key:'saved-clef',accountId:'a'.repeat(32),model:savedModel}:{}),provider=root.querySelector<HTMLSelectElement>('[aria-label="利用するAI"]')!;
 provider.value='clef';provider.dispatchEvent(new Event('change',{bubbles:true}));expect(root.querySelector<HTMLSelectElement>('[aria-label="Clefモデル"]')!.value).toBe('clef-flash');await dashboard!.save();expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local.profiles.clef.model).toBe('clef-flash');
});

it.each(['ja','en'])('%sでGeminiを選び、専用キーを保存して接続許可を要求できる',async lang=>{
 document.documentElement.lang=lang;try{
  const {root,api}=await setup(),provider=root.querySelector<HTMLSelectElement>(lang==='ja'?'[aria-label="利用するAI"]':'[aria-label="AI provider"]')!;
  provider.value='gemini';provider.dispatchEvent(new Event('change',{bubbles:true}));const key=root.querySelector<HTMLInputElement>(lang==='ja'?'[aria-label="Gemini APIキー"]':'[aria-label="Gemini API key"]')!;expect(key).not.toBeNull();expect(key.value).toBe('');key.value='gemini-only';key.dispatchEvent(new Event('input',{bubbles:true}));await dashboard!.save();
  const saved=api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local;expect(saved.provider).toBe('gemini');expect(saved.profiles.gemini).toMatchObject({key:'gemini-only',model:'gemini-decision-2'});expect(saved.profiles.jev.key).toBe('saved-jev');
  click(root,lang==='ja'?'この接続先への通信を許可':'Allow connections to this provider');await vi.waitFor(()=>expect(api.call).toHaveBeenCalledWith('PERMISSION',{provider:'gemini'}));
  provider.value='jev';provider.dispatchEvent(new Event('change',{bubbles:true}));await dashboard!.save();expect(api.call.mock.calls.filter(c=>c[0]==='SAVE').at(-1)![1].local.profiles.gemini.key).toBe('gemini-only');
 }finally{document.documentElement.lang='ja';}
});
