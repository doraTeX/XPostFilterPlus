import {t} from "./i18n";
import {normalize as originalNormalize,parseRows as originalParseRows,shouldHide,cleanRows as originalCleanRows} from './keyword-rules.js';
export const SETTINGS='xpf_settings_v1',LOCAL='xpf_local_v1',CACHE='xpf_cache_v1',HISTORY='xpf_history_v1';
export type DisplayNameRule={name:string;match:'partial'|'exact'};
export const defaults={version:1,enabled:true,rows:[] as string[],accountIds:[] as string[],displayNameRules:[] as DisplayNameRule[],ignoreCase:true,normalizeText:true,ignoreSeparators:false,legacyRate:false,aiEnabled:false,aiConditions:[] as string[],aiThreshold:.8,aiConcurrency:5,aiRequestLimit:200,aiShowProgress:false,showPageChip:true};
export type Settings=typeof defaults;
export function validate(raw:unknown):Settings{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error(t("m_fd2d92074e2c"));
 const value=raw as Record<string,unknown>,out={...defaults};
 if(value.version!==1)throw Error(t("m_7783068ec643"));
 for(const key of ['enabled','ignoreCase','normalizeText','ignoreSeparators','aiEnabled','aiShowProgress','showPageChip','legacyRate'] as const){if(value[key]!==undefined){if(typeof value[key]!=='boolean')throw Error(t("m_8a2442373524"));out[key]=value[key];}}
 for(const key of ['rows','aiConditions','accountIds'] as const){if(value[key]!==undefined){if(!Array.isArray(value[key])||value[key].some(x=>typeof x!=='string'))throw Error(t("m_80ef516659cb"));let rows=(value[key] as string[]).map(x=>x.trim()).filter(Boolean);if(key==='accountIds'){rows=rows.map(x=>x.replace(/^@/,'').toLowerCase());if(rows.some(x=>!/^[a-z0-9_]{1,50}$/.test(x)))throw Error(t('accountIdsInvalid'));}out[key]=key==='rows'?rows:[...new Set(rows)];}}
 let rawNames:unknown=value.displayNameRules;
 if(rawNames===undefined){
  if(value.displayNameMatch!==undefined&&value.displayNameMatch!=='partial'&&value.displayNameMatch!=='exact')throw Error(t('displayNameMatchInvalid'));
  if(value.displayNames!==undefined&&(!Array.isArray(value.displayNames)||value.displayNames.some(x=>typeof x!=='string')))throw Error(t("m_80ef516659cb"));
  rawNames=((value.displayNames||[]) as string[]).map(name=>({name,match:value.displayNameMatch||'partial'}));
 }
 if(!Array.isArray(rawNames)||rawNames.some(rule=>!rule||typeof rule!=='object'||Array.isArray(rule)||typeof rule.name!=='string'||!['partial','exact'].includes(rule.match)))throw Error(t('displayNameMatchInvalid'));
 const seen=new Set<string>();out.displayNameRules=[];
 for(const raw of rawNames){const rule:DisplayNameRule={name:raw.name.trim(),match:raw.match};if(!rule.name)continue;const key=JSON.stringify(rule);if(!seen.has(key)){seen.add(key);out.displayNameRules.push(rule);}}
 if(out.rows.length>3000||out.accountIds.length>3000||out.displayNameRules.length>3000||out.aiConditions.length>64||[...out.rows,...out.aiConditions,...out.displayNameRules.map(r=>r.name)].some(x=>x.length>500))throw Error(t("m_ace6732b5316"));
 for(const [key,min,max]of [['aiThreshold',.5,1],['aiConcurrency',1,20],['aiRequestLimit',1,10000]] as const){if(value[key]!==undefined){const n=value[key];if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||(key!=='aiThreshold'&&!Number.isInteger(n)))throw Error(t("m_5a684cb52d11"));out[key]=n;}}
 parseRows(out.rows,out);return out;
}
function originalConfig(c:Settings){return {...c,normalization:c.normalizeText?'loose':'legacy'};}
export function normalize(text:string,c:Settings,sensitive=!c.ignoreCase){return originalNormalize(text,originalConfig(c),sensitive);}
export function parseRows(rows:string[],c:Settings){return originalParseRows(rows,originalConfig(c));}
export function cleanRows(rows:string[],c:Settings){return originalCleanRows(rows,originalConfig(c));}
export {shouldHide};
