import {it,expect} from 'vitest';
import {defaults,validate} from '../src/shared/settings';
import {authorRules,matchAuthor,displayNameReason,filterReasonLabel} from '../src/shared/author-rules';
const match=(settings:ReturnType<typeof validate>,author='example',authorName='Sample User',released=new Set<string>())=>matchAuthor({author,authorName},authorRules(settings),released);
it('旧設定に空の投稿者条件を補い、IDを@なし・小文字で重複整理する',()=>{
 expect(validate({version:1,rows:['word']})).toMatchObject({accountIds:[],displayNameRules:[]});
 expect(validate({...defaults,accountIds:[' @Example ','example','OTHER_1']})).toMatchObject({accountIds:['example','other_1']});
});
it.each(['https://x.com/example','@@example','has space','日本語'])('ID欄の不正な値 %s を保存しない',id=>expect(()=>validate({...defaults,accountIds:[id]})).toThrow());
it('不正なリストや照合方式を保存しない',()=>{
 for(const value of [{accountIds:[1]},{displayNameRules:'name'},{displayNameRules:[null]},{displayNameRules:[{name:'a',match:'regex'}]},{displayNameRules:[{name:'a'.repeat(501),match:'exact'}]}])expect(()=>validate({...defaults,...value})).toThrow();
 for(const value of [{displayNames:'name'},{displayNames:[1]},{displayNames:['name'],displayNameMatch:'regex'}])expect(()=>validate({version:1,...value})).toThrow();
});
it.each(['partial','exact'])('前の全体設定=%sを各行に引き継ぎ、旧フィールドを残さない',mode=>{
 const settings=validate({version:1,displayNames:[' Sample ','User'],displayNameMatch:mode});expect(settings.displayNameRules).toEqual([{name:'Sample',match:mode},{name:'User',match:mode}]);expect(settings).not.toHaveProperty('displayNames');expect(settings).not.toHaveProperty('displayNameMatch');
});
it('新しい空の一覧で旧設定を置き換え、同名でも一致方式が違う行を保持する',()=>{
 expect(validate({...defaults,displayNames:['old'],displayNameMatch:'exact'}).displayNameRules).toEqual([]);
 const settings=validate({...defaults,displayNameRules:[{name:' Sample ',match:'partial'},{name:'Sample',match:'exact'},{name:'Sample',match:'partial'},{name:' ',match:'exact'}]});expect(settings.displayNameRules).toEqual([{name:'Sample',match:'partial'},{name:'Sample',match:'exact'}]);
});
it('IDは大文字小文字を区別しない完全一致で、部分一致しない',()=>{
 const settings=validate({...defaults,accountIds:['@Example']});expect(match(settings,'EXAMPLE')).toEqual([{reason:'account: example',condition:'@example',type:'account'}]);expect(match(settings,'example_2')).toEqual([]);expect(match(settings,'')).toEqual([]);
});
it('行ごとの部分一致・完全一致を区別し、キーワードの照合設定を適用しない',()=>{
 const settings=validate({...defaults,displayNameRules:[{name:'Sample',match:'partial'},{name:'Sample',match:'exact'}]});
 expect(match(settings).map(r=>r.condition)).toEqual(['Sample（部分一致）']);expect(match(settings,'example','Sample')).toHaveLength(2);expect(match(settings,'example','ＳＡＭＰＬＥ')).toEqual([]);
 expect(match({...settings,ignoreCase:false},'example','sample')).toEqual([]);expect(match(settings,'Sample','Other')).toEqual([]);
});
it('ID・表示名の複数条件をORで適用し、同じ名前の一致方式を個別に解除する',()=>{
 const partial={name:'Sample',match:'partial' as const},exact={name:'Sample',match:'exact' as const},settings=validate({...defaults,accountIds:['example'],displayNameRules:[partial,exact]});expect(match(settings,'example','Sample')).toHaveLength(3);
 const remaining=match(settings,'example','Sample',new Set(['account: example',displayNameReason(partial)]));expect(remaining).toHaveLength(1);expect(remaining[0].reason).toBe(displayNameReason(exact));expect(remaining[0].condition).toContain('完全一致');
});
it('モードとJSON記号を含む名前でもタグの名前・一致方式を識別できる',()=>{
 const rule={name:'a: ["名前"]',match:'exact' as const};expect(filterReasonLabel(displayNameReason(rule))).toBe('表示名: a: ["名前"]（完全一致）');
});
it('空の表示名で全件一致せず、記号は削除しない',()=>{
 const settings=validate({...defaults,displayNameRules:[{name:'・',match:'partial'}]});expect(match(settings)).toEqual([]);expect(match(settings,'example','A・B')).toHaveLength(1);expect(match(validate({...defaults,displayNameRules:[{name:'User',match:'partial'}]}),'example','')).toEqual([]);
});
it.each([true,false])('キーワードの表記ゆれ設定=%sでも表示名の大小文字・空白・記号を保持する',enabled=>{
 const settings=validate({...defaults,ignoreCase:enabled,normalizeText:enabled,ignoreSeparators:enabled,displayNameRules:[{name:'café・A',match:'exact'}]});
 expect(match(settings,'example','café・A')).toHaveLength(1);for(const name of ['cafe・A','CAFÉ・A','caféA','café ・A'])expect(match(settings,'example',name)).toEqual([]);
 expect(match(settings,'example','cafe\u0301・A')).toHaveLength(1);
});
