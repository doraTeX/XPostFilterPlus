import {it,expect,afterEach} from 'vitest';
import {createDisplayNameEditor} from '../src/dashboard/display-name-editor';
afterEach(()=>{document.body.replaceChildren();document.documentElement.lang='ja';});
it.each(['ja','en'])('%sで各行の一致方式を独立して切り替え、自動保存の説明を追加しない',lang=>{
 document.documentElement.lang=lang;const root=document.createElement('div');document.body.append(root);const editor=createDisplayNameEditor(root,[{name:'Giveaway',match:'partial'},{name:'Sample',match:'exact'}]);
 const selects=root.querySelectorAll('select');expect(Array.from(selects).map(e=>e.value)).toEqual(['partial','exact']);selects[0].value='exact';selects[0].dispatchEvent(new Event('change',{bubbles:true}));expect(editor.read()).toEqual([{name:'Giveaway',match:'exact'},{name:'Sample',match:'exact'}]);expect(root.textContent).not.toMatch(/自動保存|automatically/);
});
it('行の追加・削除後も残りの名前と方式を保持し、空欄を保存データへ含めない',()=>{
 const root=document.createElement('div');document.body.append(root);const editor=createDisplayNameEditor(root,[{name:'Partial',match:'partial'},{name:'Exact',match:'exact'}]);root.querySelector<HTMLButtonElement>('.display-name-add')!.click();expect(root.querySelectorAll('.display-name-row')).toHaveLength(3);expect(editor.read()).toHaveLength(2);
 root.querySelector<HTMLButtonElement>('.display-name-row button')!.click();expect(editor.read()).toEqual([{name:'Exact',match:'exact'}]);const rows=root.querySelectorAll('.display-name-row');expect(rows[0].querySelector('input')!.getAttribute('aria-label')).toContain('1');expect(rows[0].querySelector('select')!.value).toBe('exact');
 editor.restore([]);expect(root.querySelectorAll('.display-name-row')).toHaveLength(1);expect(editor.read()).toEqual([]);
});
