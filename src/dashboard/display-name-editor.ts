import {t} from '../shared/i18n';
import type {DisplayNameRule} from '../shared/settings';

export function createDisplayNameEditor(parent:HTMLElement,initial:DisplayNameRule[]){
 const root=document.createElement('div');root.className='display-name-editor';parent.append(root);
 const headings=document.createElement('div');headings.className='display-name-headers';headings.setAttribute('aria-hidden','true');
 for(const key of ['displayNameColumn','displayNameMatchColumn','']){const label=document.createElement('span');label.textContent=key?t(key):'';headings.append(label);}root.append(headings);
 const list=document.createElement('div');list.className='display-name-list';root.append(list);
 const entries:{row:HTMLDivElement;input:HTMLInputElement;select:HTMLSelectElement}[]=[];
 const add=document.createElement('button');add.type='button';add.className='display-name-add';add.textContent=t('displayNameAdd');root.append(add);
 const changed=()=>root.dispatchEvent(new Event('change',{bubbles:true}));
 function labelRows(){entries.forEach(({row,input,select},index)=>{input.setAttribute('aria-label',t('displayNameRowName',[index+1]));select.setAttribute('aria-label',t('displayNameRowMatch',[index+1]));row.querySelector('button')!.setAttribute('aria-label',t('displayNameRowDelete',[index+1]));});}
 function append(rule:DisplayNameRule){
  const row=document.createElement('div');row.className='display-name-row';
  const input=document.createElement('input');input.type='text';input.spellcheck=false;input.value=rule.name;input.placeholder=t('displayNamePlaceholder');
  const select=document.createElement('select');for(const [value,key]of [['partial','displayNamePartial'],['exact','displayNameExact']]){const option=document.createElement('option');option.value=value;option.textContent=t(key);select.append(option);}select.value=rule.match;
  const remove=document.createElement('button');remove.type='button';remove.textContent=t('displayNameDelete');
  const entry={row,input,select};entries.push(entry);row.append(input,select,remove);list.append(row);
  remove.onclick=()=>{const index=entries.indexOf(entry);entries.splice(index,1);row.remove();if(!entries.length)append({name:'',match:'partial'});labelRows();entries[Math.min(index,entries.length-1)].input.focus();changed();};
  return input;
 }
 function restore(rules:DisplayNameRule[]){entries.splice(0);list.replaceChildren();for(const rule of rules.length?rules:[{name:'',match:'partial'} as DisplayNameRule])append(rule);labelRows();}
 add.onclick=()=>{const input=append({name:'',match:'partial'});labelRows();input.focus();changed();};
 restore(initial);
 return {read:():DisplayNameRule[]=>entries.map(({input,select})=>({name:input.value,match:select.value as DisplayNameRule['match']})).filter(rule=>rule.name.trim()),restore};
}
