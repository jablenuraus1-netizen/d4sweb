import { useEffect, useRef, useState } from 'react';
import { BUILDS } from '../data';
import { SITE } from '../config';
import './ChatWidget.css';
type Message={id:number;role:'user'|'assistant';text:string;source?:'Local'|'Smart AI';offerAI?:boolean;question?:string};
declare global { interface Window { puter?: { ai?: { chat:(prompt:string)=>Promise<unknown> } } } }
let puterLoader:Promise<void>|null=null;
function loadPuter():Promise<void>{
 if(window.puter?.ai?.chat)return Promise.resolve(); if(puterLoader)return puterLoader;
 puterLoader=new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://js.puter.com/v2/';script.async=true;script.onload=()=>window.puter?.ai?.chat?resolve():reject(new Error('Puter unavailable'));script.onerror=()=>reject(new Error('Puter load failed'));document.head.appendChild(script)}).catch(error=>{puterLoader=null;throw error});return puterLoader;
}
function getText(value:unknown):string{if(typeof value==='string')return value;const v=value as {message?:{content?:unknown};text?:unknown;content?:unknown};const c=v?.message?.content??v?.text??v?.content;if(typeof c==='string')return c;if(Array.isArray(c))return c.map(x=>typeof x==='string'?x:(x as {text?:string}).text??'').join('\n');return 'I could not generate an answer. Please try again.'}
function calculate(input:string):string|null{const m=input.trim().match(/^(?:what is )?([\d\s()+*/.%\-]+)\??$/i);if(!m||!/[0-9]/.test(m[1]))return null;const exp=m[1].replace(/\s/g,'');if(!/^[\d()+*/.%\-]+$/.test(exp))return null;try{const n=Function('"use strict";return ('+exp+')')();return typeof n==='number'&&Number.isFinite(n)?String(n):null}catch{return null}}
export function ChatWidget(){
 const [open,setOpen]=useState(false),[dark,setDark]=useState(true),[input,setInput]=useState(''),[busy,setBusy]=useState(false);
 const [messages,setMessages]=useState<Message[]>([{id:1,role:'assistant',text:`Hello! Welcome to ${SITE.brand}. Ask about our services, pricing, or contact details.`,source:'Local'}]);
 const id=useRef(2),end=useRef<HTMLDivElement>(null);
 useEffect(()=>{end.current?.scrollIntoView({behavior:'smooth'})},[messages,busy]);
 const add=(m:Omit<Message,'id'>)=>setMessages(old=>[...old,{...m,id:id.current++}]);
 const go=(hash:string)=>{window.location.hash=hash;setOpen(false)};
 const local=(raw:string):string|null=>{const q=raw.trim().toLowerCase().replace(/[!?.,]/g,'');
 if(/^(hi|hello|hey|good morning|good afternoon|good evening)$/.test(q))return `Hello! How can ${SITE.brand} help you today?`;
 if(/^(price|pricing|cost|how much)$/.test(q)){go('#/book');return 'We do not publish fixed prices. Each project is scoped individually. Book a free 30-minute consultation for a quote.'}
 if(/^(services|service|what do you do)$/.test(q)){go('#/services');return 'Our services and builds include:\n'+BUILDS.map(x=>'• '+x.name+' — '+x.shortDescription).join('\n')}
 if(/^(contact|contact us|email)$/.test(q)){go('#/book');return `Contact ${SITE.brand}:\nEmail: ${SITE.email}\nLocation: ${SITE.city}\nUse the booking form to send an inquiry.`}
 if(q==='dark mode'){setDark(true);return 'Dark theme enabled.'}if(q==='light mode'){setDark(false);return 'Light theme enabled for the chat.'}
 if(q==='help')return 'I can show services, explain pricing, share contact details, open relevant pages, switch chat theme, and calculate simple arithmetic. Enable Smart AI for other questions.';
 const result=calculate(q);return result===null?null:`${q} = ${result}`;
 };
 const send=(value=input)=>{const q=value.trim();if(!q||busy)return;add({role:'user',text:q});setInput('');const answer=local(q);if(answer!==null)add({role:'assistant',text:answer,source:'Local'});else add({role:'assistant',text:'I do not have a local rule for that question.',offerAI:true,question:q})};
 const askAI=async(question:string)=>{if(busy)return;setBusy(true);try{await loadPuter();const catalog=BUILDS.map(x=>x.name+': '+x.shortDescription).join('\n');const prompt=`You are the concise website assistant for ${SITE.brand}. Answer briefly. Verified data: business ${SITE.brand} (${SITE.fullName}); email ${SITE.email}; location ${SITE.city}. Services:\n${catalog}\nPricing: no fixed prices are published. Never invent, estimate, or guess prices; direct visitors to book a free consultation. Use only verified data for business facts. If unknown, say so. Visitor question: ${question}`;const answer=await window.puter!.ai!.chat(prompt);add({role:'assistant',text:getText(answer),source:'Smart AI'})}catch{add({role:'assistant',text:'Sorry, Smart AI could not load or respond. Check your connection and try again.',offerAI:true,question})}finally{setBusy(false)}};
 return <div className={`d4s-chat-root ${dark?'chat-dark':'chat-light'}`}>{open&&<section className="d4s-chat-panel" role="dialog" aria-label="D4S assistant">
 <header className="d4s-chat-header"><div><strong>D4S Assistant</strong><span>Local help · Optional Smart AI</span></div><button type="button" aria-label="Close chat" onClick={()=>setOpen(false)}>×</button></header>
 <div className="d4s-chat-quick">{['Pricing','Services','Contact','Dark mode','Help'].map(x=><button key={x} type="button" onClick={()=>send(x.toLowerCase())}>{x}</button>)}</div>
 <div className="d4s-chat-messages" aria-live="polite">{messages.map(m=><div key={m.id} className={`d4s-chat-message ${m.role}`}><div className="d4s-chat-bubble">{m.text}{m.source&&<span className="d4s-chat-tag">{m.source}</span>}{m.offerAI&&<button className="d4s-chat-ai" type="button" disabled={busy} onClick={()=>askAI(m.question??'')}>{busy?'Loading Smart AI…':'Enable Smart AI'}</button>}</div></div>)}{busy&&<div className="d4s-chat-typing" aria-label="Assistant typing"><i/><i/><i/></div>}<div ref={end}/></div>
 <form className="d4s-chat-compose" onSubmit={e=>{e.preventDefault();send()}}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask a question…" aria-label="Message"/><button type="submit" disabled={!input.trim()||busy}>Send</button></form></section>}
 <button type="button" className="d4s-chat-launcher" aria-label={open?'Close assistant':'Open assistant'} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'×':'✦'}</button></div>
}
