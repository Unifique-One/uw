"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import "./s3.css";

type Bucket={name:string;createdAt:string};
type ObjectItem={key:string;size:number;modified:string;folder:boolean;contentType:string};
type Session={connected:boolean;endpoint:string};
type Sort="name"|"size"|"modified";
type Transfer={name:string;loaded:number;total:number;status:"sending"|"done"|"error"|"cancelled";error?:string};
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
 const [bucketSearch,setBucketSearch]=useState("");
 const [sort,setSort]=useState<Sort>("name");
 const [ascending,setAscending]=useState(true);
 const [selected,setSelected]=useState<string[]>([]);
 const [detail,setDetail]=useState<ObjectItem|null>(null);
 const [drag,setDrag]=useState(false);
 const [transfers,setTransfers]=useState<Transfer[]>([]);
 const uploadRequest=useRef<XMLHttpRequest|null>(null);
 const [view,setView]=useState<"list"|"grid">("list");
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
  setBusy(true);setError("");setBucket(name);setPrefix(path);setItems([]);setNext("");setSelected([]);setDetail(null);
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
 function sendFile(file:File):Promise<void>{
  return new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();uploadRequest.current=xhr;
   const q=new URLSearchParams({bucket,key:prefix+file.name});xhr.open("POST","/api/s3/objects/upload?"+q);
   xhr.setRequestHeader("Content-Type",file.type||"application/octet-stream");
   xhr.upload.onprogress=e=>setTransfers(v=>v.map(x=>x.name===file.name&&x.status==="sending"?{...x,loaded:e.loaded,total:e.lengthComputable?e.total:file.size}:x));
   xhr.onload=()=>{uploadRequest.current=null;if(xhr.status>=200&&xhr.status<300)resolve();else{try{reject(new Error(JSON.parse(xhr.responseText).error||"O serviço recusou o envio."))}catch{reject(new Error("O serviço recusou o envio."))}}};
   xhr.onerror=()=>{uploadRequest.current=null;reject(new Error("Falha de rede durante o envio."))};
   xhr.onabort=()=>{uploadRequest.current=null;reject(new DOMException("Envio cancelado.","AbortError"))};xhr.send(file);
  });
 }
 async function upload(files:FileList|null){
  if(!files||!bucket||busy)return;const queue=Array.from(files);setBusy(true);setError("");setTransfers(queue.map(f=>({name:f.name,loaded:0,total:f.size,status:"sending" as const})));let ok=0;
  try{
   for(const file of queue){try{await sendFile(file);ok++;setTransfers(v=>v.map(x=>x.name===file.name?{...x,status:"done",loaded:file.size}:x))}catch(e){setTransfers(v=>v.map(x=>x.name===file.name?{...x,status:e instanceof DOMException&&e.name==="AbortError"?"cancelled":"error",error:e instanceof Error?e.message:"Falha no envio."}:x));if(e instanceof DOMException&&e.name==="AbortError")break}}
   if(ok)setNotice(ok+" objeto(s) enviado(s).");const q=new URLSearchParams({bucket,prefix});const data=await api<{objects:ObjectItem[];next:string}>("/objects?"+q);setItems(data.objects);setNext(data.next);
  }catch(e){setError(e instanceof Error?e.message:"Falha ao atualizar os objetos.")}
  finally{setBusy(false);uploadRequest.current=null}
 }

 const shown=items.filter(x=>x.key.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>{
  const value=sort==="size"?a.size-b.size:sort==="modified"?Date.parse(a.modified)-Date.parse(b.modified):a.key.localeCompare(b.key,"pt-BR");
  return ascending?value:-value;
 });
 const visibleBuckets=buckets.filter(b=>b.name.toLowerCase().includes(bucketSearch.toLowerCase()));
 async function copyKey(key:string){try{await navigator.clipboard.writeText(key);setNotice("Chave copiada.")}catch{setNotice("Não foi possível copiar automaticamente. Selecione e copie a chave.")}}
 async function uploadDrop(files:FileList|null){await upload(files)}
 function cancelUpload(){uploadRequest.current?.abort()}
 async function copySelected(){try{await navigator.clipboard.writeText(selected.join("\n"));setNotice(selected.length+" chave(s) copiadas.")}catch{setError("Não foi possível copiar as chaves selecionadas.")}}
 const crumbs=prefix.split("/").filter(Boolean);
 return <div className="uws3">
  <header className="s3-head"><div><div className="s3-title"><img src="/icons/uw-s3.svg" alt=""/><div><h1>UW S3</h1><p>Armazenamento de objetos S3 contratado na Unifique</p></div></div></div>{session.connected&&<div className="s3-session"><span aria-label="Conectado"/> <span>Conectado a {session.endpoint||"s3.unifique.cloud"}</span><button disabled={busy} onClick={()=>void refresh()}>Atualizar</button><button disabled={busy} onClick={()=>void disconnect()}>Desconectar</button></div>}</header>
  {error&&<p className="s3-alert" role="alert">{error}</p>}{notice&&<p className="s3-notice" role="status">{notice}</p>}
  {!session.connected?<form className="s3-connect" onSubmit={connect}>
   <div className="s3-symbol">S3</div><h2>Conecte ao seu armazenamento</h2><p>Use as credenciais do serviço S3 contratado na Unifique.</p>
   <label>Access Key<input autoComplete="off" required value={access} onChange={e=>setAccess(e.target.value)}/></label>
   <label>Secret Key<input autoComplete="new-password" required type={show?"text":"password"} value={secret} onChange={e=>setSecret(e.target.value)}/></label>
   <button type="button" className="s3-show" onClick={()=>setShow(x=>!x)}>{show?"Ocultar":"Mostrar"} Secret Key</button>
   <p className="s3-endpoint"><span>Endpoint de dados</span><strong>s3.unifique.cloud</strong></p>
   <button className="s3-primary" disabled={busy||!access||!secret}>{busy?"Validando…":"Conectar"}</button>
   <small>As chaves são enviadas ao servidor para criar uma sessão temporária. O navegador não as salva.</small>
  </form>:<section className="s3-browser">
   <aside><div className="s3-sidehead"><h2>Buckets</h2><button aria-label="Atualizar buckets" disabled={busy} onClick={()=>void refresh()}>↻</button></div><input className="s3-bucket-search" aria-label="Buscar bucket" placeholder="Buscar buckets" value={bucketSearch} onChange={e=>setBucketSearch(e.target.value)}/>{visibleBuckets.map(b=><button key={b.name} aria-current={bucket===b.name?"page":undefined} onClick={()=>void openBucket(b.name)}><span aria-hidden="true">▰</span>{b.name}</button>)}{!visibleBuckets.length&&<p>{buckets.length?"Nenhum bucket correspondente.":"Nenhum bucket retornado para esta chave."}</p>}<button className="s3-refresh" disabled={busy} onClick={()=>void disconnect()}>Encerrar sessão</button></aside>
   <main className={drag?"s3-main s3-drag":"s3-main"} onDragOver={e=>{e.preventDefault();if(bucket&&!busy)setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);void uploadDrop(e.dataTransfer.files)}}><div className="s3-toolbar"><div className="s3-crumb"><button onClick={()=>{setBucket("");setPrefix("");setItems([]);setSelected([]);setDetail(null)}}>Buckets</button>{bucket&&<button onClick={()=>void openBucket(bucket)}>{bucket}</button>}{crumbs.map((c,i)=><button key={i} onClick={()=>void openBucket(bucket,crumbs.slice(0,i+1).join("/")+"/")}>{c}</button>)}</div><label className="s3-upload">Enviar objetos<input type="file" multiple disabled={busy||!bucket} onChange={e=>{void upload(e.target.files);e.currentTarget.value=""}}/></label><div className="s3-view-switch" role="group" aria-label="Visualização"><button aria-pressed={view==="list"} aria-label="Visualização em lista" onClick={()=>setView("list")}>☷</button><button aria-pressed={view==="grid"} aria-label="Visualização em grade" onClick={()=>setView("grid")}>▦</button></div></div>
    {transfers.length>0&&<section className="s3-transfers" aria-label="Fila de transferências"><header><strong>Transferências</strong><button onClick={()=>setTransfers([])} disabled={busy}>Limpar concluídas</button>{busy&&<button onClick={cancelUpload}>Cancelar envio</button>}</header>{transfers.map((t,i)=><div className="s3-transfer" key={i}><span title={t.name}>{t.name}</span><progress max={t.total||1} value={t.loaded}/><small>{t.status==="done"?"Concluído":t.status==="sending"?bytes(t.loaded)+" de "+bytes(t.total):t.status==="cancelled"?"Cancelado":t.error||"Falhou"}</small></div>)}</section>}
    {bucket&&selected.length>0&&<div className="s3-selection" role="status"><span>{selected.length} objeto(s) selecionado(s)</span><button onClick={()=>void copySelected()}>Copiar chaves</button><button onClick={()=>setSelected([])}>Limpar seleção</button></div>}
    {bucket&&<div className="s3-controls"><input className="s3-search" type="search" aria-label="Filtrar objetos desta página" placeholder="Filtrar objetos carregados" value={search} onChange={e=>setSearch(e.target.value)}/><label>Ordenar por <select value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="name">Nome</option><option value="size">Tamanho</option><option value="modified">Modificação</option></select></label><button onClick={()=>setAscending(x=>!x)} aria-label={ascending?"Ordem crescente":"Ordem decrescente"}>{ascending?"↑":"↓"}</button></div>}
    {!bucket?<div className="s3-empty"><h2>Selecione um bucket</h2><p>Os buckets exibidos respeitam as permissões das suas credenciais.</p></div>:<><div className={"s3-table"+(view==="grid"?" s3-view-grid":"")}><div className="s3-row s3-th"><label><input type="checkbox" aria-label="Selecionar todos os objetos desta página" checked={shown.length>0&&shown.every(o=>selected.includes(o.key))} onChange={()=>setSelected(v=>shown.every(o=>v.includes(o.key))?v.filter(k=>!shown.some(o=>o.key===k)):[...new Set([...v,...shown.map(o=>o.key)])])}/><span>Nome</span></label><span>Tamanho</span><span>Modificado</span><span>Ações</span></div>{shown.map(o=><div className="s3-row" data-selected={selected.includes(o.key)} key={o.key}><input type="checkbox" aria-label={"Selecionar "+o.key} checked={selected.includes(o.key)} onChange={()=>setSelected(v=>v.includes(o.key)?v.filter(k=>k!==o.key):[...v,o.key])}/><button className="s3-object" onClick={()=>o.folder?void openBucket(bucket,o.key):setDetail(o)} title={o.key}><span aria-hidden="true">{o.folder?"▰":"◦"}</span>{o.key.slice(prefix.length)||o.key}</button><span>{o.folder?"—":bytes(o.size)}</span><span>{o.modified?new Date(o.modified).toLocaleDateString("pt-BR"):"—"}</span><div className="s3-actions"><button onClick={()=>void copyKey(o.key)}>Copiar chave</button>{!o.folder&&<a href={"/api/s3/objects/download?"+new URLSearchParams({bucket,key:o.key})}>Baixar</a>}<button onClick={()=>setDetail(o)}>Detalhes</button></div></div>)}</div>{busy&&<p>Carregando…</p>}{next&&<button className="s3-more" disabled={busy} onClick={()=>void more()}>Carregar mais</button>}{!items.length&&!busy&&<p className="s3-empty">Nenhum objeto neste prefixo.</p>}</>}
   </main>
  </section>}
  {detail&&<div className="s3-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDetail(null)}}><section className="s3-modal" role="dialog" aria-modal="true" aria-labelledby="s3-detail-title" onKeyDown={e=>{if(e.key==="Escape")setDetail(null)}} tabIndex={-1}><header><h2 id="s3-detail-title">Detalhes do objeto</h2><button onClick={()=>setDetail(null)} aria-label="Fechar">×</button></header><dl><dt>Chave</dt><dd>{detail.key}</dd><dt>Tipo retornado</dt><dd>{detail.contentType||"Não informado pelo serviço"}</dd><dt>Tamanho</dt><dd>{bytes(detail.size)}</dd><dt>Modificado</dt><dd>{detail.modified?new Date(detail.modified).toLocaleString("pt-BR"):"Não informado"}</dd><dt>Bucket</dt><dd>{bucket}</dd></dl><footer><button onClick={()=>void copyKey(detail.key)}>Copiar chave</button><a href={"/api/s3/objects/download?"+new URLSearchParams({bucket,key:detail.key})}>Baixar objeto</a></footer></section></div>}
 </div>
}
