"use client";

import {useCallback,useEffect,useState} from "react";
import "./s3.css";

type Bucket={name:string;createdAt:string};
type ObjectItem={key:string;size:number;modified:string;folder:boolean;contentType:string};
type Session={connected:boolean;endpoint:string};
async function api<T>(path:string,init?:RequestInit):Promise<T>{
 const res=await fetch("/api/s3"+path,{...init,cache:"no-store"});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(data.error||"Não foi possível acessar o UW S3.");
 return data as T;
}
const bytes=(n:number)=>n<1024?n+" B":(n/1024**(n<1024**2?1:n<1024**3?2:3)).toLocaleString("pt-BR",{maximumFractionDigits:1})+" "+(n<1024**2?"KB":n<1024**3?"MB":"GB");
export default function Page(){
 const [session,setSession]=useState<Session>({connected:false,endpoint:""});
 const [buckets,setBuckets]=useState<Bucket[]>([]);
 const [bucket,setBucket]=useState("");
 const [prefix,setPrefix]=useState("");
 const [items,setItems]=useState<ObjectItem[]>([]);
 const [next,setNext]=useState("");
 const [access,setAccess]=useState("");
 const [secret,setSecret]=useState("");
 const [show,setShow]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [search,setSearch]=useState("");
 const refresh=useCallback(async()=>{
  try{const s=await api<Session>("/session");setSession(s);if(s.connected){const b=await api<{buckets:Bucket[]}>("/buckets");setBuckets(b.buckets)}}
  catch(e){setError(e instanceof Error?e.message:"Falha ao consultar sessão.")}
 },[]);
 useEffect(()=>{const t=setTimeout(()=>void refresh(),0);return()=>clearTimeout(t)},[refresh]);
 async function connect(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError("");setNotice("");
  try{const s=await api<Session>("/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({accessKey:access,secretKey:secret})});setSession(s);setSecret("");setAccess("");const b=await api<{buckets:Bucket[]}>("/buckets");setBuckets(b.buckets);setNotice("Conexão validada.")}
  catch(e){setError(e instanceof Error?e.message:"Não foi possível conectar.")}
  finally{setBusy(false)}
 }
 async function openBucket(name:string,path=""){
  setBusy(true);setError("");setBucket(name);setPrefix(path);setItems([]);setNext("");
  try{const q=new URLSearchParams({bucket:name,prefix:path});const data=await api<{objects:ObjectItem[];next:string}>("/objects?"+q);setItems(data.objects);setNext(data.next)}
  catch(e){setError(e instanceof Error?e.message:"Falha ao listar objetos.")}
  finally{setBusy(false)}
 }
 async function more(){
  if(!next)return;setBusy(true);
  try{const q=new URLSearchParams({bucket,prefix,after:next});const data=await api<{objects:ObjectItem[];next:string}>("/objects?"+q);setItems(x=>[...x,...data.objects]);setNext(data.next)}
  catch(e){setError(e instanceof Error?e.message:"Falha ao carregar mais objetos.")}
  finally{setBusy(false)}
 }
 async function disconnect(){
  setBusy(true);try{await api("/session",{method:"DELETE"});setSession({connected:false,endpoint:""});setBuckets([]);setItems([]);setBucket("");setNotice("Sessão encerrada.")}catch(e){setError(e instanceof Error?e.message:"Falha ao desconectar.")}finally{setBusy(false)}
 }
 async function upload(files:FileList|null){
  if(!files||!bucket)return;setBusy(true);setError("");let ok=0;
  try{for(const file of Array.from(files)){const key=prefix+file.name;const q=new URLSearchParams({bucket,key});await api("/objects/upload?"+q,{method:"POST",headers:{"Content-Type":file.type||"application/octet-stream"},body:file});ok++}setNotice(ok+" objeto(s) enviado(s).");await openBucket(bucket,prefix)}
  catch(e){setError((e instanceof Error?e.message:"Falha no envio.")+" "+ok+" envio(s) concluído(s).")}
  finally{setBusy(false)}
 }
 const shown=items.filter(x=>x.key.toLowerCase().includes(search.toLowerCase()));
 const crumbs=prefix.split("/").filter(Boolean);
 return <div className="uws3">
  <header className="s3-head"><div><div className="s3-title"><img src="/icons/uw-s3.svg" alt=""/><div><h1>UW S3</h1><p>Armazenamento de objetos Dell ECS</p></div></div></div>{session.connected&&<button disabled={busy} onClick={()=>void disconnect()}>Desconectar</button>}</header>
  {error&&<p className="s3-alert" role="alert">{error}</p>}{notice&&<p className="s3-notice" role="status">{notice}</p>}
  {!session.connected?<form className="s3-connect" onSubmit={connect}>
   <div className="s3-symbol">S3</div><h2>Conecte ao seu armazenamento</h2><p>Use as credenciais do serviço S3 contratado na Unifique.</p>
   <label>Access Key<input autoComplete="off" required value={access} onChange={e=>setAccess(e.target.value)}/></label>
   <label>Secret Key<input autoComplete="new-password" required type={show?"text":"password"} value={secret} onChange={e=>setSecret(e.target.value)}/></label>
   <button type="button" className="s3-show" onClick={()=>setShow(x=>!x)}>{show?"Ocultar":"Mostrar"} Secret Key</button>
   <p className="s3-endpoint">Endpoint seguro <strong>s3.unifique.cloud</strong></p>
   <button className="s3-primary" disabled={busy||!access||!secret}>{busy?"Validando…":"Conectar"}</button>
   <small>As chaves são usadas temporariamente no servidor e não ficam salvas no navegador.</small>
  </form>:<section className="s3-browser">
   <aside><h2>Buckets</h2>{buckets.map(b=><button key={b.name} aria-current={bucket===b.name?"page":undefined} onClick={()=>void openBucket(b.name)}>{b.name}</button>)}{!buckets.length&&<p>Nenhum bucket retornado para esta chave.</p>}<button className="s3-refresh" disabled={busy} onClick={()=>void refresh()}>Atualizar</button></aside>
   <main><div className="s3-toolbar"><div className="s3-crumb"><button onClick={()=>{setBucket("");setItems([])}}>Buckets</button>{bucket&&<button onClick={()=>void openBucket(bucket)}>{bucket}</button>}{crumbs.map((c,i)=><button key={i} onClick={()=>void openBucket(bucket,crumbs.slice(0,i+1).join("/")+"/")}>{c}</button>)}</div><label className="s3-upload">Enviar objetos<input type="file" multiple disabled={busy||!bucket} onChange={e=>{void upload(e.target.files);e.currentTarget.value=""}}/></label></div>
    {bucket&&<input className="s3-search" type="search" aria-label="Filtrar objetos desta página" placeholder="Filtrar objetos carregados" value={search} onChange={e=>setSearch(e.target.value)}/>}
    {!bucket?<div className="s3-empty"><h2>Selecione um bucket</h2><p>Os buckets exibidos respeitam as permissões das suas credenciais.</p></div>:<><div className="s3-table"><div className="s3-row s3-th"><span>Nome</span><span>Tamanho</span><span>Modificado</span></div>{shown.map(o=><div className="s3-row" key={o.key}><button onClick={()=>o.folder?void openBucket(bucket,o.key):undefined} title={o.key}>{o.folder?"📁":"◻"} {o.key.slice(prefix.length)||o.key}</button><span>{o.folder?"—":bytes(o.size)}</span><span>{o.modified?new Date(o.modified).toLocaleDateString("pt-BR"):"—"}</span>{!o.folder&&<a href={"/api/s3/objects/download?"+new URLSearchParams({bucket,key:o.key})}>Baixar</a>}</div>)}</div>{busy&&<p>Carregando…</p>}{next&&<button disabled={busy} onClick={()=>void more()}>Carregar mais</button>}{!items.length&&!busy&&<p className="s3-empty">Nenhum objeto neste prefixo.</p>}</>}
   </main>
  </section>}
 </div>
}
