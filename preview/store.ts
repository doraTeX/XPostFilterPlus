import {PROVIDERS} from '../src/shared/ai.js';
const params=new URL(location.href).searchParams,en=params.get('lang')==='en',view=params.get('view')||'keywords';
document.documentElement.lang=en?'en':'ja';document.body.dataset.view=view;
const copy:Record<string,{title:string;description:string;note:string}>={
 keywords:en?{title:'Hide posts\nby keyword',description:'Hide posts containing your keywords.\nNormalize case, accents, and similar symbols.',note:'Settings example with sample data.'}:{title:'キーワードで\nポストを非表示',description:'指定した語を含むポストを非表示に。\n表記ゆれを吸収して照合できます。',note:'設定画面の表示例（サンプルデータ）'},
 authors:en?{title:'Filter by account\nor display name',description:'Match account IDs exactly.\nChoose partial or exact matching\nfor each display-name rule.',note:'Author filtering works without AI.\nSettings example with sample data.'}:{title:'アカウントID・\n表示名で非表示',description:'IDは完全一致。表示名は行ごとに\n部分一致・完全一致を選べます。',note:'投稿者フィルターはAIなしで使えます。\n設定画面の表示例（サンプルデータ）'},
 ai:en?{title:'Filter posts\nby meaning',description:'Describe the content you want to hide.\nAI evaluates each post against your conditions.',note:'Optional feature. Requires your own provider API key.\nSettings example with sample data.'}:{title:'AIでポストの\n「意味」を判定',description:'文章で指定した条件に合うポストを\n非表示にします。',note:'オプション機能。ご自身のAPIキーが必要です。\n設定画面の表示例（サンプルデータ）'}
};
const selected=copy[view]||copy.keywords;
document.getElementById('headline')!.textContent=selected.title;document.getElementById('description')!.textContent=selected.description;document.getElementById('note')!.textContent=selected.note;
if(view==='ai'){
 document.getElementById('info')!.hidden=false;document.getElementById('info-title')!.textContent=en?'Supported AI providers':'対応AI';
 for(const name of Object.values(PROVIDERS)){const li=document.createElement('li');li.textContent=name;document.getElementById('info-list')!.append(li);}
}
const frame=document.getElementById('settings') as HTMLIFrameElement;
frame.src='/preview/index.html?embedded=1&lang='+(en?'en':'ja')+'&store='+encodeURIComponent(view);
const ready=()=>{
 if(frame.contentDocument?.documentElement.dataset.storeReady==='true'){
  void document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{document.documentElement.dataset.screenshotReady='true';})));return;
 }
 requestAnimationFrame(ready);
};requestAnimationFrame(ready);
