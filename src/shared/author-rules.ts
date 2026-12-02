import type {Settings,DisplayNameRule} from './settings';
const displayText=(name:string)=>name.trim().normalize('NFC');
import {t} from './i18n';
export type AuthorReason={reason:string;condition:string;type:'account'|'display-name'};
export function authorRules(settings:Settings){
 return {accounts:new Set(settings.accountIds||[]),names:(settings.displayNameRules||[]).map(rule=>({...rule,needle:displayText(rule.name)})).filter(r=>r.needle)};
}
export function matchAuthor(post:{author:string;authorName?:string},rules:ReturnType<typeof authorRules>,released:Set<string>):AuthorReason[]{
 const out:AuthorReason[]=[],account=post.author.toLowerCase();
 if(account&&rules.accounts.has(account)&&!released.has('account: '+account))out.push({reason:'account: '+account,condition:'@'+account,type:'account'});
 if(post.authorName&&rules.names.length){const name=displayText(post.authorName);for(const rule of rules.names){const reason=displayNameReason(rule);if(!released.has(reason)&&(rule.match==='exact'?name===rule.needle:name.includes(rule.needle)))out.push({reason,condition:displayNameLabel(rule),type:'display-name'});}}
 return out;
}
export function displayNameReason(rule:DisplayNameRule){return 'display-name: '+JSON.stringify([rule.match,rule.name]);}
function displayNameLabel(rule:DisplayNameRule){return t('displayNameRuleLabel',[rule.name,t(rule.match==='exact'?'displayNameExact':'displayNamePartial')]);}
export function filterReasonLabel(reason:string){
 if(reason.startsWith('display-name: ')){
  let label=reason.slice(14);try{const [match,name]=JSON.parse(label);if(['partial','exact'].includes(match)&&typeof name==='string')label=displayNameLabel({name,match});}catch{}
  return t('displayNameFilterTag',[label]);
 }
 return reason.startsWith('account: ')?t('accountFilterTag',[reason.slice(9)]):reason.startsWith('keyword: ')?reason.slice(9):reason;
}
