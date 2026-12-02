export const ARTICLE='article[role="article"]';
function quoted(node:Element,article:Element){
 for(let p=node.parentElement;p&&p!==article;p=p.parentElement)if(p.matches('[data-testid="quoteTweet"],[data-testid="card.wrapper"],[role="link"]'))return true;
 return false;
}
function textOf(node:Element):string{return Array.from(node.childNodes).map(n=>n.nodeType===3?n.textContent||'':n instanceof Element?n.tagName==='IMG'?n.getAttribute('alt')||'':n.tagName==='BR'?'\n':textOf(n):'').join('');}
function account(href:string|null,permalink:boolean){
 try{const url=new URL(href||'','https://x.com');if(url.protocol!=='https:'||!['x.com','twitter.com'].includes(url.hostname))return '';const match=(permalink?/^\/([A-Za-z0-9_]{1,50})\/status\/\d+(?:\/|$)/:/^\/([A-Za-z0-9_]{1,50})\/?$/).exec(url.pathname);return match&&!['i','home','search','explore','settings','notifications','messages'].includes(match[1].toLowerCase())?match[1]:'';}catch{return '';}
}
export function extractPost(article:Element){
 const texts=Array.from(article.querySelectorAll('[data-testid="tweetText"]')).filter(n=>n.closest(ARTICLE)===article&&!quoted(n,article));
 const text=texts.map(textOf).join('\n').trim();
 const links=Array.from(article.querySelectorAll('a[href*="/status/"]')).filter(a=>!quoted(a,article)&&a.closest(ARTICLE)===article);
 const link=links.find(a=>a.querySelector('time'))||links[0];
 const match=/\/status\/(\d+)/.exec(link?.getAttribute('href')||'');
 const authorLinks=Array.from(article.querySelectorAll('[data-testid="User-Name"] a[href]')).filter(a=>!quoted(a,article)&&a.closest(ARTICLE)===article);
 const author=account(link?.getAttribute('href')||null,true)||authorLinks.map(a=>account(a.getAttribute('href'),false)).find(Boolean)||'';
 if(!text&&!match)return null;
 const names=authorLinks.filter(a=>account(a.getAttribute('href'),false).toLowerCase()===author.toLowerCase()).map(textOf).map(s=>s.trim()).filter(Boolean);
 const authorName=names.find(name=>name.toLowerCase()!=='@'+author.toLowerCase())||(names.length>1?names[0]:'')||'';
 return {id:match?.[1]||'text',author,authorName,text,identity:JSON.stringify([match?.[1]||'',text])};
}
export function postContainer(article:Element){
 const cell=article.closest('[data-testid="cellInnerDiv"]');
 return cell&&Array.from(cell.querySelectorAll(ARTICLE)).filter(a=>!a.parentElement?.closest(ARTICLE)).length===1?cell:article;
}
