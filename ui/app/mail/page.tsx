"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import "./mail.css";

const folders={inbox:"Caixa de entrada",star:"Favoritos",sent:"Enviados",draft:"Rascunhos",archive:"Arquivados",spam:"Spam",trash:"Lixeira"};
type Folder=keyof typeof folders;
type Draft={id:string;to:string;subject:string;body:string};
type Message=Draft & {from:string;date:string;folder:Folder;unread:boolean;starred:boolean};
type Box={email:string;messages:Message[]};
const empty={id:"",to:"",subject:"",body:""};
const date=(s:string)=>new Date(s).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
async function api<T>(id="",data?:object,email=""):Promise<T>{
 const res=await fetch("/api/mail"+(id?"?id="+encodeURIComponent(id):""),{
  cache:"no-store",method:data?"POST":"GET",headers:{"Content-Type":"application/json","X-UW-Mailbox":email},body:data?JSON.stringify(data):undefined
 });
 const result=await res.json();
 if(!res.ok)throw new Error(result.error||"Não foi possível acessar o UW Mail.");
 return result;
}
function reason(e:unknown){return e instanceof Error?e.message:"Falha ao acessar o UW Mail."}

export default function Page(){
 const [box,setBox]=useState<Box>({email:"",messages:[]});
 const [folder,setFolder]=useState<Folder>("inbox");
 const [query,setQuery]=useState("");
 const [current,setCurrent]=useState<Message>();
 const [draft,setDraft]=useState<Draft>();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [loading,setLoading]=useState(true);
 const request=useRef(0);
 const refresh=useCallback(async()=>{
  const n=++request.current;
  try{
   const next=await api<Box>();
   if(n!==request.current)return;
   setBox(next);setError("");
  }catch(e){if(n===request.current){setBox({email:"",messages:[]});setCurrent(undefined);setDraft(undefined);setError(reason(e))}}
  finally{if(n===request.current)setLoading(false)}
 },[]);
 useEffect(()=>{
  const start=setTimeout(refresh,0);
  return ()=>{clearTimeout(start);request.current++};
 },[refresh]);
 useEffect(()=>{
  if(busy||draft||current)return;
  const timer=setInterval(()=>{if(!document.hidden)void refresh()},30000);
  return ()=>clearInterval(timer);
 },[refresh,busy,current,draft]);
 function navigate(f:Folder){
  if(draft&&!confirm("Descartar as alterações da mensagem?"))return;
  setCurrent(undefined);setDraft(undefined);setFolder(f);setQuery("");setNotice("");
 }
 async function act(action:string,data:{id:string}){
  if(busy||!box.email)return;
  if(action==="purge"&&!confirm("Excluir esta cópia definitivamente?"))return;
  setBusy(true);setError("");setNotice("");
  try{
   await api("",{action,...data},box.email);
   if(action!=="star"){setCurrent(undefined);setDraft(undefined)}
   if(action==="send"||action==="draft"){
    setNotice(action==="send"?"Mensagem entregue no Workspace.":"Rascunho salvo.");
    setFolder(action==="send"?"sent":"draft");setQuery("");
   }
   await refresh();
  }catch(e){setError(reason(e))}
  finally{setBusy(false)}
 }
 async function open(m:Message){
  setBusy(true);setNotice("");setError("");
  try{
   const full=await api<Message>(m.id,undefined,box.email);
   if(m.folder==="draft")setDraft({id:m.id,to:full.to,subject:full.subject,body:full.body});
   else {
    if(m.unread){
     await api("",{id:m.id,action:"read"},box.email);
     setBox(prev=>({...prev,messages:prev.messages.map(x=>x.id===m.id?{...x,unread:false}:x)}));
    }
    setCurrent(full);
   }
  }catch(e){setError(reason(e))}
  finally{setBusy(false)}
 }
 const term=query.toLowerCase().trim();
 const messages=box.messages.filter(m=>(folder==="star"?m.starred&&m.folder!=="trash":folder===m.folder)&&[m.from,m.to,m.subject,m.body].some(s=>s.toLowerCase().includes(term)));
 const count=box.messages.filter(m=>m.folder==="inbox"&&m.unread).length;
 return <div className="uwm">
  <header className="uwm-heading">
   <div className="uwm-brand-title"><img src="/icons/uw-mail.svg" alt=""/><h1>UW Mail</h1></div>
   <span>{box.email}</span><strong>Correio interno</strong>
  </header>
  <div className="uwm-shell">
   <nav aria-label="Pastas de correio">
    <button className="uwm-main" disabled={busy||!!draft||!box.email} onClick={()=>{setCurrent(undefined);setNotice("");setDraft(empty)}}>＋ Escrever</button>
    {(Object.keys(folders) as Folder[]).map(f=><button key={f} disabled={busy} aria-current={folder===f?"page":undefined} onClick={()=>navigate(f)}>{folders[f]}{f==="inbox"&&count>0&&<b>{count}</b>}</button>)}
   </nav>
   <section>
    {error&&<p role="alert">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    {draft?<form onSubmit={e=>{e.preventDefault();void act("send",draft)}}>
     <h2>Nova mensagem</h2><p>Entrega exclusiva para outras contas ativas do Workspace e para sua própria caixa.</p>
     <label>Para<input type="email" required autoFocus value={draft.to} maxLength={254} onChange={e=>setDraft({...draft,to:e.target.value})}/></label>
     <label>Assunto<input value={draft.subject} maxLength={200} onChange={e=>setDraft({...draft,subject:e.target.value})}/></label>
     <label>Mensagem<textarea required rows={12} maxLength={25000} value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label>
     <div className="uwm-tools"><button className="uwm-main" disabled={busy}>Enviar</button>
      <button type="button" disabled={busy} onClick={()=>void act("draft",draft)}>Salvar rascunho</button>
      <button type="button" disabled={busy} onClick={()=>navigate(folder)}>Cancelar</button></div>
    </form>:current?<article>
     <div className="uwm-tools">
      <button disabled={busy} onClick={()=>setCurrent(undefined)}>← Voltar</button>
      <button disabled={busy} onClick={()=>{setDraft({...empty,to:current.from===box.email?current.to:current.from,subject:"Re: "+current.subject.slice(0,196)});setCurrent(undefined)}}>Responder</button>
      {(current.folder==="trash"?[["restore","Restaurar"],["purge","Excluir definitivamente"]]:[["unread","Marcar como não lida"],...(current.folder==="archive"||current.folder==="spam"?[["restore","Restaurar"]]:[["archive","Arquivar"],["spam","Spam"]]),["trash","Lixeira"]]).map(([action,title])=><button disabled={busy} key={action} onClick={()=>void act(action,{id:current.id})}>{title}</button>)}
     </div>
     <h2>{current.subject||"Sem assunto"}</h2>
     <p>De {current.from} para {current.to} · {date(current.date)}</p>
     <div className="uwm-body">{current.body}</div>
    </article>:<>
     <div className="uwm-tools"><h2>{folders[folder]}</h2><button disabled={busy} onClick={()=>void refresh()}>↻ Atualizar</button></div>
     <input type="search" placeholder="Pesquisar por pessoa, assunto ou início da mensagem" aria-label="Pesquisar nesta pasta" value={query} onChange={e=>setQuery(e.target.value)}/>
     {loading?<p>Carregando mensagens…</p>:!error&&!messages.length?<div className="uwm-empty"><span>✉</span><h2>{term?"Nenhum resultado":"Nenhuma mensagem nesta pasta"}</h2><p>{term?"Experimente outro termo.":"O UW Mail recebe mensagens de contas do Workspace."}</p></div>:messages.map(m=><div key={m.id} className="uwm-row" data-unread={m.unread}>
      <button disabled={busy} aria-label="Favorito" aria-pressed={m.starred} onClick={()=>void act("star",{id:m.id})}>{m.starred?"★":"☆"}</button>
      <button disabled={busy} onClick={()=>void open(m)}>
       <span>{m.from===box.email?"Para "+m.to:m.from}</span><time>{date(m.date)}</time>
       <strong>{m.subject||"Sem assunto"}</strong><small>{m.body}</small>
      </button>
     </div>)}
    </>}
   </section>
  </div>
 </div>
}
