import {t} from '../src/shared/i18n';
import {mountDashboard} from '../src/dashboard/ui';
import {defaults} from '../src/shared/settings';
import {bindCloseEvents} from '../src/dashboard/close-events';
import {renderSettingsError} from '../src/dashboard/error';
import {createSettingsPage} from '../src/dashboard/settings-page';
const params=new URL(location.href).searchParams,en=params.get('lang')==='en',unset=params.get('state')==='unset',failSave=params.get('save')==='fail';
document.documentElement.lang=en?'en':'ja';document.getElementById('preview-banner')!.textContent=t('previewNotice');
const embedded=window.parent!==window;document.documentElement.classList.toggle('embedded',embedded);if(embedded)document.getElementById('preview-banner')!.hidden=true;
const state:any={settings:{...defaults,rows:en?['spoiler','giveaway']:['ネタバレ','プレゼント企画'],aiEnabled:true,aiConditions:en?['Posts mocking or insulting other people','Promotions encouraging a purchase']:['他人を嘲笑・罵倒しているポスト','商品の購入を促す宣伝']},local:{provider:'jev',profiles:unset?{}:{jev:{key:'preview-placeholder'}}},history:[],ai:{ready:!unset,configured:!unset,permitted:!unset,stopped:false,blockedUntil:0}};
const storeView=params.get('store');
if(storeView){
 state.settings.accountIds=['sample_ads','giveaway_demo'];
 state.settings.displayNameRules=en?[{name:'Giveaway',match:'partial'},{name:'Example Support',match:'exact'}]:[{name:'プレゼント企画',match:'partial'},{name:'サンプルサポート',match:'exact'}];
}
const page:any={connected:true,debugEnabled:false,tabId:1,title:en?'Sample timeline':'タイムラインのサンプル',url:'https://x.com/home',tabs:[{id:1,title:en?'Sample timeline':'タイムラインのサンプル'}],hiddenWords:en?['spoiler','AI: promotions']:['ネタバレ','AI: 宣伝'],paused:false,message:en?'Check complete. No unclassified posts remain (cached or filtered by keywords).':'確認完了。未判定のポストはありません（キャッシュまたはキーワード除外）。',summary:{target:12,hidden:7,keyword:3,aiHidden:4,cached:9,pending:0,prior:6,fresh:3,uniquePrior:6,uniqueFresh:3},stats:{requests:4,success:3,failed:0,refused:1,input:420,output:4,unknown:0,lastError:''},rows:[]};
if(storeView)page.hiddenWords=[en?'spoiler':'ネタバレ','AI: '+state.settings.aiConditions[1]];
const sync:any={enabled:true,message:en?'Chrome sync is on':'Chrome同期は有効です',conflicts:[],conflictSources:[]};
if(params.has('conflicts')){sync.message=en?'Settings conflict. Compare the versions and choose which to use.':'設定が競合しています。内容を比較して採用する設定を選んでください';sync.conflicts=[{schema:1,clock:{local:1},settings:{rows:en?['spoiler','giveaway']:['ネタバレ','プレゼント企画'],aiConditions:en?['Promotions encouraging a purchase']:['商品の購入を促す宣伝']}},{schema:1,clock:{cloud:1},settings:{rows:en?['spoiler','sports']:['ネタバレ','スポーツ'],aiConditions:en?['Posts mocking other people']:['他人を嘲笑するポスト']}}];sync.conflictSources=['local','cloud'];}
let dashboard:Awaited<ReturnType<typeof mountDashboard>>|undefined;
const requestClose=async()=>{if(dashboard)return dashboard.close();if(embedded)parent.postMessage({type:'XPF_CLOSE_EMPTY'},location.origin);else settingsPage?.close();};
const settingsPage=embedded?undefined:createSettingsPage(document.getElementById('app')!,requestClose,()=>dashboard?.focus());
const unbind=bindCloseEvents(requestClose,embedded,[location.origin]);
window.addEventListener('pagehide',()=>{unbind();dashboard?.dispose();settingsPage?.dispose();},{once:true});
void mountDashboard(document.getElementById('app')!,{call:async(type,data)=>{
 if(type==='GET'&&params.get('state')==='broken')throw Error(en?'Preview settings load failure':'プレビューの設定読み込み失敗');
 if(type==='DEBUG_SET'){page.debugEnabled=!!data!.enabled;return structuredClone(page);}
 if(type==='PAGE')return structuredClone(page);if(type==='PAUSE'){page.paused=!page.paused;return structuredClone(page);}
 if(type==='CLOSE'){if(embedded)parent.postMessage({type:'XPF_PREVIEW_CLOSED'},location.origin);else settingsPage?.close();return null;}
 if(type==='SAVE'){if(failSave)throw Error(en?'Preview save failure':'プレビューの保存失敗');state.settings=data!.settings;state.local=data!.local;state.ai.ready=state.ai.configured=state.ai.permitted=!!state.local.profiles[state.local.provider]?.key;}
 if(type==='PERMISSION')return true;
 if(type==='SYNC_STATUS'||type==='SYNC')return structuredClone(sync);
 if(type==='SYNC_ENABLED'){sync.enabled=!!data!.enabled;sync.message=en?(sync.enabled?'Chrome sync is on':'Chrome sync is off'):(sync.enabled?'Chrome同期は有効です':'Chrome同期は停止中です');return structuredClone(sync);}
 return structuredClone(state);
}}).then(async ui=>{
 dashboard=ui;if(embedded)ui.focus();
 if(storeView){
  const content=document.querySelector<HTMLDetailsElement>('.content-filter')!,author=document.querySelector<HTMLDetailsElement>('.author-filter')!,ai=document.querySelector<HTMLDetailsElement>('.ai-section')!;
  content.open=storeView!=='authors';author.open=storeView==='authors';ai.open=storeView==='ai';
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  await document.fonts.ready;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  if(storeView==='authors')author.scrollIntoView({block:'start'});else if(storeView==='ai')ai.scrollIntoView({block:'start'});else window.scrollTo(0,0);
  document.documentElement.dataset.storeReady='true';
 }
}).catch(error=>renderSettingsError(document.getElementById('app')!,error,requestClose));
