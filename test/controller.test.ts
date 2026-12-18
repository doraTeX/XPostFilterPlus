import {it,expect,vi,afterEach} from 'vitest';
import {webcrypto} from 'node:crypto';
import {Controller,decisionQuestions} from '../src/background/controller.js';
import {defaults,SETTINGS,LOCAL,CACHE} from '../src/shared/settings';
import {aiError} from '../src/shared/ai-errors.js';
afterEach(()=>vi.unstubAllGlobals());
function setup(provider='jev',conditions=['宣伝'],subqModel?:string){
 vi.stubGlobal('crypto',webcrypto);
 const data:Record<string,any>={[SETTINGS]:{...defaults,aiEnabled:true,aiConditions:conditions},[LOCAL]:{provider,profiles:{gemini:{key:'gemini-secret'},jev:{key:'jev-secret',model:'jev-1.16.0'},openai:{key:'openai-secret'},subq:{key:'subq-secret',...(subqModel?{model:subqModel}:{})},clef:{key:'cf-secret',accountId:'a'.repeat(32),model:'clef'}}}};
 const store={get:async(key:string)=>structuredClone({[key]:data[key]}),set:async(value:Record<string,any>)=>{Object.assign(data,structuredClone(value));}};
 const transport=vi.fn().mockResolvedValue({status:200,text:JSON.stringify(provider==='openai'?{answers:[{name:'q0',type:'predicate',probability:.94}]}:{answers:{q0:{...(['subq','gemini'].includes(provider)?{type:'noul'}:{}),noul:.94}}})});
 const permissions={contains:vi.fn().mockResolvedValue(true)};
 const controller=new Controller(store,transport,permissions);
 return {controller,data,transport,permissions};
}
it('投稿者ID・表示名の除外条件をAIへの要求に追加しない',async()=>{
 const {controller,data,transport}=setup();data[SETTINGS].accountIds=['secret_author'];data[SETTINGS].displayNameRules=[{name:'Secret display name',match:'exact'}];
 await controller.decide({id:'123',text:'普通の判定本文'},'page');const body=transport.mock.calls[0][1].body;expect(body).not.toContain('secret_author');expect(body).not.toContain('Secret display name');expect(body).toContain('普通の判定本文');
});
const post={id:'123',text:'商品を購入してください'};
it('指示文の言語が変わると別のキャッシュを使い、戻すと元の結果を使う',async()=>{
 const {controller,transport}=setup();
 try{
  document.documentElement.lang='ja';await controller.decide(post,'p');
  document.documentElement.lang='en';expect((await controller.decide(post,'p')).cached).toBe(false);
  expect(transport).toHaveBeenCalledTimes(2);
  const instructions=transport.mock.calls.map(c=>JSON.parse(c[1].body).questions.q0.instructions);
  expect(instructions[0]).toContain('次の条件');expect(instructions[1]).toContain('Does this post');
  document.documentElement.lang='ja';expect((await controller.decide(post,'p')).cached).toBe(true);
  expect(transport).toHaveBeenCalledTimes(2);
 }finally{document.documentElement.lang='ja';}
});
it.each(['jev','openai','clef','subq'])('%sの接続先と認証を限定し、本文と条件のみ送信する',async(provider)=>{
 const {controller,transport}=setup(provider);const result=await controller.decide(post,'page');expect(result.scores).toEqual([.94]);
 const [url,options]=transport.mock.calls[0];expect(url).toContain(provider==='subq'?'api.subq.ai':provider==='jev'?'api.typesafe.ai':provider==='clef'?'api.cloudflare.com':'api.openai.com');
 expect(options.headers.Authorization).toBe('Bearer '+(provider==='subq'?'subq-secret':provider==='jev'?'jev-secret':provider==='clef'?'cf-secret':'openai-secret'));
 const body=JSON.parse(options.body);expect(JSON.stringify(body)).not.toContain('https://x.com');expect(JSON.stringify(body)).not.toContain('123');expect(JSON.stringify(body)).toContain(post.text);
});
it('同じポストを同時に表示してもAPIを重複送信せず、次回はキャッシュを使う',async()=>{
 const {controller,transport}=setup();const results=await Promise.all([controller.decide(post,'page1'),controller.decide(post,'page2')]);expect(results[0].scores).toEqual(results[1].scores);expect(transport).toHaveBeenCalledTimes(1);
 expect((await controller.decide(post,'page3')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(1);
});
it.each(['jev','openai','clef','subq'])('%sの記事単位の失敗は保存済み設定を停止せず、他のポストを処理する',async(provider)=>{
 const {controller,data,transport}=setup(provider);transport.mockResolvedValueOnce({status:413,text:'{}'});
 expect((await controller.decide(post,'page')).skipped).toBe('http');expect(data[LOCAL].stopped).not.toBe(true);
 await controller.decide({...post,id:'124',text:'別のポスト本文'},'page');expect(transport).toHaveBeenCalledTimes(2);
 expect((await controller.decide(post,'page')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(2);
});
it.each(['jev','openai','clef','subq'])('%sの回答拒否を非該当として保存しない',async(provider)=>{
 const {controller,data,transport}=setup(provider);const answers=provider==='openai'?[{name:'q0',type:'refusal'}]:{q0:{type:'refusal'}};transport.mockResolvedValueOnce({status:200,text:JSON.stringify({answers})});
 const result=await controller.decide(post,'page');expect(result.skipped).toBe('refusal');expect(result.scores).toBeUndefined();expect(data[LOCAL].failures||0).toBe(0);
});
it.each([401,402,403])('HTTP %sは全体を停止し、以後のポストを送信しない',async(status)=>{
 const {controller,data,transport}=setup();transport.mockResolvedValueOnce({status,text:'{}'});await expect(controller.decide(post,'page')).rejects.toBeTruthy();expect(data[LOCAL].stopped).toBe(true);
 expect((await controller.decide({...post,id:'999',text:'上限確認用の別の本文'},'page')).paused).toBe(true);expect(transport).toHaveBeenCalledTimes(1);
});
it('一時障害は全体で待機し、Cloudflare無料枠超過は全体停止する',async()=>{
 const {controller,data,transport}=setup('clef');transport.mockResolvedValueOnce({status:429,text:JSON.stringify({errors:[{code:3036}]})});await expect(controller.decide(post,'p')).rejects.toBeTruthy();expect(data[LOCAL].stopped).toBe(true);
 await controller.resume();transport.mockResolvedValueOnce({status:503,text:'{}'});await expect(controller.decide(post,'p')).rejects.toBeTruthy();expect(data[LOCAL].stopped).toBe(false);expect(data[LOCAL].blockedUntil).toBeGreaterThan(Date.now());
});
it('ブラウザの接続許可がない場合は通信せず全体の設定エラーとする',async()=>{const {controller,data,permissions,transport}=setup();permissions.contains.mockResolvedValue(false);await expect(controller.decide(post,'page')).rejects.toMatchObject({kind:'permission'});expect(transport).not.toHaveBeenCalled();expect(data[LOCAL].stopped).toBe(true);});
it('APIキーをページ用の設定応答に含めない',async()=>{const {controller}=setup();const state=await controller.state();expect(JSON.stringify(state)).not.toContain('secret');expect('local' in state).toBe(false);});
it('キャッシュ消去前の遅れた応答が結果を書き戻さない',async()=>{
 const {controller,data,transport}=setup();let resolve:any;transport.mockImplementationOnce(()=>new Promise(r=>resolve=r));const pending=controller.decide(post,'page');await vi.waitFor(()=>expect(resolve).toBeTruthy());await controller.clear();resolve({status:200,text:JSON.stringify({answers:{q0:{noul:.99}}})});expect((await pending).stale).toBe(true);expect(data[CACHE]).toEqual({});
});
it('保存は設定の競合を検出し、モデル変更でキャッシュを分ける',async()=>{
 const {controller,data,transport}=setup('clef');await controller.decide(post,'p');const old=await controller.state(true);if(!('local' in old))throw Error('admin state');const next=structuredClone(old.local);next.profiles.clef.model='clef-flash';await controller.save(old.settings,next,JSON.stringify({settings:old.settings,local:old.local}));await controller.decide(post,'p');expect(transport).toHaveBeenCalledTimes(2);
 await expect(controller.save(old.settings,old.local,JSON.stringify({settings:old.settings,local:old.local}))).rejects.toThrow('別の画面');expect(data[LOCAL].profiles.clef.model).toBe('clef-flash');
});
it('ポスト本文の変更は別キャッシュにし、キーを変更しても非表示条件を失わない',async()=>{const {controller,transport}=setup();await controller.decide(post,'p');await controller.decide({...post,text:'本文変更'},'p');expect(transport).toHaveBeenCalledTimes(2);});
it('ネットワーク障害とポスト単位のタイムアウトを分離する',async()=>{const {controller,data,transport}=setup();transport.mockRejectedValueOnce(aiError('jev','timeout'));expect((await controller.decide(post,'p')).skipped).toBe('timeout');expect(data[LOCAL].stopped).not.toBe(true);transport.mockRejectedValueOnce(aiError('jev','network'));await expect(controller.decide({...post,id:'456',text:'ネットワーク障害を確認する別の本文'},'p')).rejects.toBeTruthy();expect(data[LOCAL].blockedUntil).toBeGreaterThan(Date.now());});
it('APIキーがあっても通信許可前は利用可能と表示しない',async()=>{const {controller,permissions}=setup();permissions.contains.mockResolvedValue(false);expect((await controller.state()).ai).toMatchObject({configured:true,permitted:false,ready:false});permissions.contains.mockResolvedValue(true);expect((await controller.state()).ai.ready).toBe(true);});
it('壊れたキャッシュの値を判定結果として利用しない',async()=>{const {controller,data,transport}=setup();await controller.decide(post,'p');const key=Object.keys(data[CACHE])[0];data[CACHE][key].scores=[NaN];expect((await controller.decide(post,'p')).scores).toEqual([.94]);expect(transport).toHaveBeenCalledTimes(2);});
it('判定中のエラー状態の更新だけで、入力中の設定を競合扱いにしない',async()=>{const {controller,data}=setup();const before=await controller.state(true);if(!('local' in before))throw Error('admin');data[LOCAL].stopped=true;data[LOCAL].lastError='接続エラー';const next={...before.settings,rows:['語']};await controller.save(next,before.local,JSON.stringify({settings:before.settings,local:before.local}));expect(data[SETTINGS].rows).toEqual(['語']);expect(data[LOCAL].stopped).toBe(true);});
it('問い合わせ上限到達後も、明示的なキャッシュ消去で再判定できる',async()=>{const {controller,data,transport}=setup();data[SETTINGS].aiRequestLimit=1;await controller.decide(post,'page');expect((await controller.decide({...post,id:'999',text:'上限確認用の別の本文'},'page')).limited).toBe(true);await controller.clear();expect((await controller.decide(post,'page')).scores).toEqual([.94]);expect(transport).toHaveBeenCalledTimes(2);});
it('複数タブから問い合わせてもバックグラウンドで同時実行数を制限する',async()=>{
 const {controller,data,transport}=setup();data[SETTINGS].aiConcurrency=2;const replies:((v:any)=>void)[]=[];transport.mockImplementation(()=>new Promise(r=>replies.push(r)));
 const work=[1,2,3].map(n=>controller.decide({...post,id:String(n),text:post.text+n},'tab'+n));await vi.waitFor(()=>expect(replies).toHaveLength(2));expect(transport).toHaveBeenCalledTimes(2);
 replies[0]({status:200,text:JSON.stringify({answers:{q0:{noul:.8}}})});await vi.waitFor(()=>expect(replies).toHaveLength(3));for(const reply of replies.slice(1))reply({status:200,text:JSON.stringify({answers:{q0:{noul:.8}}})});await Promise.all(work);
});
it('キー確認の最小リクエストは通常のキャッシュやポスト予算を使わない',async()=>{const {controller,data,transport}=setup();await controller.verify();expect(transport).toHaveBeenCalledTimes(1);const body=transport.mock.calls[0][1].body;expect(body).toContain('接続確認');expect(data[CACHE]).toBeUndefined();expect(data[LOCAL].connectionCheck.ok).toBe(true);expect((await controller.state()).ai.verifying).toBe(false);});
it('キー確認で401なら全体エラーを保持し、確認中のままにならない',async()=>{const {controller,data,transport}=setup();transport.mockResolvedValueOnce({status:401,text:'{}'});await controller.verify();expect(data[LOCAL].stopped).toBe(true);expect(data[LOCAL].verifying).toBe(false);expect((await controller.state()).ai.verifying).toBe(false);});
it('サービスワーカー再起動前の確認中フラグだけで判定を止めない',async()=>{const {controller,data}=setup();data[LOCAL].verifying=true;expect((await controller.state()).ai.verifying).toBe(false);expect((await controller.decide(post,'page')).scores).toEqual([.94]);});
it('連続入力の保存履歴は開始前の内容を保持し、インポートは別履歴にする',async()=>{const {controller,data}=setup();const before=await controller.settings();for(let i=0;i<5;i++)await controller.save({...before,rows:['入力'+i]},data[LOCAL]);const historyKey='xpf_history_v1';expect(data[historyKey]).toHaveLength(1);expect(data[historyKey][0].settings.rows).toEqual(before.rows);await controller.save({...before,rows:['import']},data[LOCAL],undefined,'json-import');expect(data[historyKey]).toHaveLength(2);expect(data[historyKey][0].settings.rows).toEqual(['入力4']);});
it('通信許可を直した後のキー確認は以前の停止状態を解除して実際に問い合わせる',async()=>{const {controller,data,transport}=setup();data[LOCAL].stopped=true;data[LOCAL].lastError='permission';await controller.verify();expect(transport).toHaveBeenCalledTimes(1);expect(data[LOCAL].stopped).toBe(false);expect(data[LOCAL].connectionCheck.ok).toBe(true);});

it('SubQの通信許可とキー確認・キャッシュは他の接続先と分離する',async()=>{
 const {controller,data,transport,permissions}=setup('subq');permissions.contains.mockResolvedValue(false);await expect(controller.decide(post,'p')).rejects.toMatchObject({kind:'permission'});expect(transport).not.toHaveBeenCalled();
 expect(permissions.contains).toHaveBeenCalledWith({origins:['https://api.subq.ai/*']});permissions.contains.mockResolvedValue(true);await controller.verify();expect(data[LOCAL].connectionCheck.ok).toBe(true);
 transport.mockClear();await controller.decide(post,'p');expect((await controller.decide(post,'p')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(1);
 const before=await controller.state(true);if(!('local' in before))throw Error('admin');await controller.save(before.settings,{...before.local,provider:'jev'});expect((await controller.decide(post,'p')).cached).toBe(false);expect(transport).toHaveBeenCalledTimes(2);
});

it('異なる投稿ID・タブでも同じ本文は進行中の通信と保存結果を共有する',async()=>{
 const {controller,data,transport}=setup('subq');data[SETTINGS].aiRequestLimit=1;let release!:(r:any)=>void;transport.mockImplementationOnce(()=>new Promise(resolve=>release=resolve));
 const first=controller.decide(post,'page1'),second=controller.decide({...post,id:'456'},'page2');await vi.waitFor(()=>expect(transport).toHaveBeenCalledTimes(1));release({status:200,text:JSON.stringify({answers:{q0:{type:'noul',noul:.94}},usage:{input_tokens:20,output_tokens:0}})});
 const results=await Promise.all([first,second]);expect(results.map(r=>r.scores)).toEqual([[.94],[.94]]);expect(results.filter(r=>r.attempted)).toHaveLength(1);expect(results.filter(r=>r.shared)).toHaveLength(1);
 expect((await controller.decide({...post,id:'789'},'page1')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(1);expect(Object.keys(data[CACHE])).toHaveLength(1);
});
it('旧ID付きキャッシュを再利用して本文単位へ移行し、別IDにも使う',async()=>{
 const {controller,data,transport}=setup(),{connectionIdentity}=await import('../src/shared/ai.js');const key=await controller.hash(JSON.stringify([2,connectionIdentity(data[LOCAL]),post.id,post.text,decisionQuestions(data[SETTINGS].aiConditions)]));data[CACHE]={[key]:{time:Date.now(),scores:[.91],provider:'jev',model:'jev-1.16.0'}};
 expect((await controller.decide(post,'page')).scores).toEqual([.91]);expect((await controller.decide({...post,id:'456'},'page')).cached).toBe(true);expect(transport).not.toHaveBeenCalled();expect(Object.keys(data[CACHE])).toHaveLength(1);expect(data[CACHE][key]).toBeUndefined();
});
it('本文の展開・条件の変更は共有せず新しく問い合わせる',async()=>{
 const {controller,data,transport}=setup();await controller.decide(post,'page');await controller.decide({...post,text:post.text+' 長文を展開した部分'},'page');expect(transport).toHaveBeenCalledTimes(2);
 const state=await controller.state(true);if(!('local' in state))throw Error('admin');await controller.save({...state.settings,aiConditions:['別の条件']},state.local);await controller.decide({...post,id:'456'},'page');expect(transport).toHaveBeenCalledTimes(3);expect(Object.keys(data[CACHE])).toHaveLength(3);
});
it('共有通信の認証失敗を各ポストから再送せず、問い合わせとして二重加算しない',async()=>{
 const {controller,transport}=setup();let release!:(r:any)=>void;transport.mockImplementationOnce(()=>new Promise(resolve=>release=resolve));
 const first=controller.decide(post,'page1'),second=controller.decide({...post,id:'456'},'page2');const done=Promise.allSettled([first,second]);await vi.waitFor(()=>expect(transport).toHaveBeenCalledTimes(1));release({status:401,text:'{}'});const results=await done;expect(results.every(r=>r.status==='rejected')).toBe(true);const errors=results.map(r=>r.status==='rejected'?r.reason:null);expect(errors.filter(e=>e.attempted)).toHaveLength(1);expect(errors.filter(e=>e.shared&&e.attempted===false)).toHaveLength(1);expect(transport).toHaveBeenCalledTimes(1);
});
it('キャッシュキー計算中の設定変更でも古い入力を新世代として送信しない',async()=>{
 const {controller,transport}=setup();const original=controller.hash.bind(controller);let release:any;
 const gate=new Promise<void>(resolve=>release=resolve);let waiting=false;
 vi.spyOn(controller,'hash').mockImplementationOnce(async(value)=>{waiting=true;await gate;return original(value);});
 const pending=controller.decide(post,'p');await vi.waitFor(()=>expect(waiting).toBe(true));await controller.clear();release();
 expect(await pending).toMatchObject({stale:true});expect(transport).not.toHaveBeenCalled();
});
it('予算を使い切ったタブの共有待ちでも別タブの予算で問い合わせできる',async()=>{
 const {controller,data,transport}=setup();data[SETTINGS].aiRequestLimit=1;await controller.decide({...post,text:'先に予算を使う'},'pageA');
 const [limited,fresh]=await Promise.all([controller.decide(post,'pageA'),controller.decide({...post,id:'456'},'pageB')]);
 expect(limited.limited).toBe(true);expect(fresh).toMatchObject({scores:[.94],attempted:true});expect(fresh.limited).not.toBe(true);expect(transport).toHaveBeenCalledTimes(2);
});
it('キャッシュミス時も新旧キーの検索で保存済みキャッシュを1回だけ読む',async()=>{
 const {controller,transport}=setup();const reads=vi.spyOn(controller.store,'get');await controller.decide(post,'p');
 // One lookup snapshot, plus the serialized merge performed by cacheWrite.
 expect(reads.mock.calls.filter(([key])=>key===CACHE)).toHaveLength(2);expect(transport).toHaveBeenCalledTimes(1);
});

it.each(['subq','openai'])('起動時に%s選択中でも保存済みSnap設定を一度だけ移行し、自動通信しない',async provider=>{
 const {controller,data,transport}=setup(provider,['宣伝'],'subq-snap-1.2');data[LOCAL].stopped=true;data[LOCAL].blockedUntil=123;const old=structuredClone(data[LOCAL]);
 await controller.local();expect(data[LOCAL]).toEqual({...old,profiles:{...old.profiles,subq:{...old.profiles.subq,model:'subq-snap-1.3'}}});expect(transport).not.toHaveBeenCalled();
 const write=vi.spyOn(controller.store,'set');const restarted=new Controller(controller.store,transport,controller.permissions);await restarted.local();expect(write).not.toHaveBeenCalled();
});
it('Snap 1.2設定を移行して1.3を送信し、新旧モデルのキャッシュを混ぜない',async()=>{
 const {controller,data,transport}=setup('subq',['宣伝'],'subq-snap-1.2'),identity=JSON.stringify(['subq','https://api.subq.ai/v1/systemone','subq-snap-1.2']);
 const oldKey=await controller.hash(JSON.stringify([3,identity,post.text,decisionQuestions(data[SETTINGS].aiConditions)]));
 const legacyKey=await controller.hash(JSON.stringify([2,identity,post.id,post.text,decisionQuestions(data[SETTINGS].aiConditions)]));
 data[CACHE]={[oldKey]:{time:Date.now(),scores:[.01],provider:'subq',model:'subq-snap-1.2'},[legacyKey]:{time:Date.now(),scores:[.02],provider:'subq',model:'subq-snap-1.2'}};
 expect(await controller.decide(post,'page')).toMatchObject({scores:[.94],model:'subq-snap-1.3',cached:false});expect(JSON.parse(transport.mock.calls[0][1].body).model).toBe('subq-snap-1.3');
 expect(await controller.decide({...post,id:'456'},'page')).toMatchObject({scores:[.94],model:'subq-snap-1.3',cached:true});expect(transport).toHaveBeenCalledTimes(1);
});

it('Clef 2の選択を保存して送信し、他モデルのキャッシュを流用せず、戻せば再利用する',async()=>{
 const {controller,data,transport}=setup('clef');await controller.decide(post,'page');let before=await controller.state(true);
 await controller.save(before.settings,{...data[LOCAL],profiles:{...data[LOCAL].profiles,clef:{...data[LOCAL].profiles.clef,model:'clef-2'}}});
 expect(data[LOCAL].profiles.clef).toMatchObject({key:'cf-secret',model:'clef-2'});expect(await controller.decide(post,'page')).toMatchObject({model:'clef-2',cached:false});
 expect(transport.mock.calls[1][0]).toContain('/@cf/cloudflare/clef-2');expect(JSON.parse(transport.mock.calls[1][1].body).model).toBe('clef-2');expect((await controller.decide(post,'page')).cached).toBe(true);
 before=await controller.state(true);await controller.save(before.settings,{...data[LOCAL],profiles:{...data[LOCAL].profiles,clef:{...data[LOCAL].profiles.clef,model:'clef'}}});expect((await controller.decide(post,'page')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(2);
});
it('モデル名が未保存の旧Cloudflare接続は起動時にClefとして保存し、勝手に通信しない',async()=>{
 const {controller,data,transport}=setup('openai',['宣伝'],'subq-snap-1.3');delete data[LOCAL].profiles.clef.model;const old=structuredClone(data[LOCAL]);await controller.local();
 expect(data[LOCAL]).toEqual({...old,profiles:{...old.profiles,clef:{...old.profiles.clef,model:'clef'}}});expect(transport).not.toHaveBeenCalled();
 const writes=vi.spyOn(controller.store,'set'),again=new Controller(controller.store,transport,controller.permissions);await again.local();expect(writes).not.toHaveBeenCalled();
});

it.each(['jev-1.13.0','jev-1.14.0'])('Jev %sを起動時に1.16へ永続移行し、旧キャッシュを再利用しない',async model=>{
 const {controller,data,transport}=setup();data[LOCAL].profiles.jev.model=model;const identity=JSON.stringify(['jev','https://api.typesafe.ai/v1/systemone',model]);
 const key=await controller.hash(JSON.stringify([3,identity,post.text,decisionQuestions(data[SETTINGS].aiConditions)]));data[CACHE]={[key]:{time:Date.now(),scores:[.01],provider:'jev',model}};
 await controller.local();expect(data[LOCAL].profiles.jev).toEqual({key:'jev-secret',model:'jev-1.16.0'});expect(transport).not.toHaveBeenCalled();expect(await controller.decide(post,'p')).toMatchObject({model:'jev-1.16.0',scores:[.94],cached:false});expect(JSON.parse(transport.mock.calls[0][1].body).model).toBe('jev-1.16.0');
 expect((await controller.decide(post,'p')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(1);const writes=vi.spyOn(controller.store,'set'),again=new Controller(controller.store,transport,controller.permissions);await again.local();expect(writes).not.toHaveBeenCalled();
});

it('Geminiは許可後だけ送信し、同じ本文の結果を共有・再利用し、他接続先のキャッシュと分ける',async()=>{
 const {controller,data,transport,permissions}=setup('gemini');permissions.contains.mockResolvedValue(false);
 await expect(controller.decide(post,'p')).rejects.toMatchObject({kind:'permission'});expect(transport).not.toHaveBeenCalled();
 expect(permissions.contains).toHaveBeenCalledWith({origins:['https://generativelanguage.googleapis.com/*']});permissions.contains.mockResolvedValue(true);await controller.verify();expect(data[LOCAL].connectionCheck.ok).toBe(true);transport.mockClear();
 const a=controller.decide(post,'p'),b=controller.decide({...post,id:'456'},'p');const results=await Promise.all([a,b]);expect(results.every(r=>r.scores[0]===.94)).toBe(true);expect(transport).toHaveBeenCalledTimes(1);
 const [url,options]=transport.mock.calls[0];expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/decisions');expect(options.headers).toEqual({'Content-Type':'application/json','x-goog-api-key':'gemini-secret'});
 const body=JSON.parse(options.body);expect(body).toMatchObject({model:'gemini-decision-2',input:post.text,questions:{q0:{type:'noul',criteria:{true_description:expect.any(String),false_description:expect.any(String)}}}});expect(body).not.toHaveProperty('state');
 expect((await controller.decide({...post,id:'789'},'p')).cached).toBe(true);expect(transport).toHaveBeenCalledTimes(1);
 const state=await controller.state(true);if(!('local' in state))throw Error('admin');await controller.save(state.settings,{...state.local,provider:'jev'});await controller.decide(post,'p');expect(transport).toHaveBeenCalledTimes(2);expect(Object.keys(data[CACHE])).toHaveLength(2);expect(data[LOCAL].profiles.gemini.key).toBe('gemini-secret');
});
it('Geminiの安全性ブロックは非該当として保存せず、次のポストを判定できる',async()=>{
 const {controller,data,transport}=setup('gemini');transport.mockResolvedValueOnce({status:400,text:JSON.stringify({error:{code:'safety',message:'private-payload'}})});
 expect(await controller.decide(post,'p')).toMatchObject({skipped:'refusal',provider:'gemini',model:'gemini-decision-2'});expect(data[LOCAL].stopped).not.toBe(true);expect(Object.values(data[CACHE])[0]).not.toHaveProperty('scores');
 expect(await controller.decide({...post,text:'別の本文'},'p')).toMatchObject({scores:[.94]});expect(transport).toHaveBeenCalledTimes(2);
});
