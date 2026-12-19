"use client";

import {useCallback,useEffect,useRef,useState,Fragment} from "react";
import "./s3.css";

type Bucket={name:string;createdAt:string};
type ObjectItem={key:string;size:number;modified:string;folder:boolean;contentType:string};
type Session={connected:boolean;endpoint:string};
type Sort="name"|"size"|"modified";
type Capabilities={createBucket:boolean;deleteBucket:boolean;versioning:boolean;objectVersions:boolean;lifecycle:boolean;cors:boolean;policy:boolean;objectLock:boolean;objectTags:boolean;deleteObjects:boolean;metadata:boolean;preview:boolean;downloadZip:boolean;presign:boolean;publicAccess:boolean;encryption:boolean;bucketTags:boolean};
type BucketTab="overview"|"versioning"|"lifecycle"|"cors"|"policy"|"objectLock"|"encryption"|"bucketTags";
type ObjectMetadata={contentType:string;etag:string;metadata:Record<string,string>;lastModified:string;size:number};
type ObjectVersion={versionId:string;modified:string;size:number;latest:boolean;deleteMarker:boolean};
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
 const [metadata,setMetadata]=useState<ObjectMetadata|null>(null);
 const [publicObject,setPublicObject]=useState<{url:string;public:boolean}|null>(null);
 const [objectPreview,setObjectPreview]=useState<{url:string;type:string;name:string}|null>(null);
 const [drag,setDrag]=useState(false);
 const [transfers,setTransfers]=useState<Transfer[]>([]);
 const uploadRequest=useRef<XMLHttpRequest|null>(null);
 const folderPicker=useRef<HTMLInputElement>(null);
 const [view,setView]=useState<"list"|"grid">("list");
 const [capabilities,setCapabilities]=useState<Capabilities>({createBucket:false,deleteBucket:false,versioning:false,objectVersions:false,lifecycle:false,cors:false,policy:false,objectLock:false,objectTags:false,deleteObjects:false,metadata:false,preview:false,downloadZip:false,presign:false,publicAccess:false,encryption:false,bucketTags:false});
 const [settings,setSettings]=useState(false);
 const [settingsTab,setSettingsTab]=useState<BucketTab>("overview");
 const [bucketForm,setBucketForm]=useState(false);
 const [bucketName,setBucketName]=useState("");
 const [confirmDelete,setConfirmDelete]=useState(false);
 const [confirmBucketName,setConfirmBucketName]=useState("");
 const [versionsFor,setVersionsFor]=useState<ObjectItem|null>(null);
 const [versions,setVersions]=useState<ObjectVersion[]>([]);
 const [versioningStatus,setVersioningStatus]=useState<"Enabled"|"Suspended"|"Unknown">("Unknown");
 const [configText,setConfigText]=useState("");
 useEffect(()=>{folderPicker.current?.setAttribute("webkitdirectory","");folderPicker.current?.setAttribute("directory","")},[]);
 const refresh=useCallback(async()=>{
  try{const s=await api<Session>("/session");setSession(s);if(s.connected){const b=await api<{buckets:Bucket[]}>("/buckets");setBuckets(b.buckets);try{const c=await api<Capabilities>("/capabilities");setCapabilities(c)}catch{setCapabilities({createBucket:false,deleteBucket:false,versioning:false,objectVersions:false,lifecycle:false,cors:false,policy:false,objectLock:false,objectTags:false,deleteObjects:false,metadata:false,preview:false,downloadZip:false,presign:false,publicAccess:false,encryption:false,bucketTags:false})}}}
  catch(e){setError(e instanceof Error?e.message:"Falha ao consultar sessão.")}
 },[]);
 useEffect(()=>{const t=setTimeout(()=>void refresh(),0);return()=>clearTimeout(t)},[refresh]);
 async function connect(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError("");setNotice("");
  try{const s=await api<Session>("/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({accessKey:access,secretKey:secret})});const b=await api<{buckets:Bucket[]}>("/buckets");setBuckets(b.buckets);try{setCapabilities(await api<Capabilities>("/capabilities"))}catch{setCapabilities({createBucket:false,deleteBucket:false,versioning:false,objectVersions:false,lifecycle:false,cors:false,policy:false,objectLock:false,objectTags:false,deleteObjects:false,metadata:false,preview:false,downloadZip:false,presign:false,publicAccess:false,encryption:false,bucketTags:false})}setSession(s);setSecret("");setAccess("");setNotice("Conexão validada.")}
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
   const relative=(file as File&{webkitRelativePath?:string}).webkitRelativePath||file.name;const q=new URLSearchParams({bucket,key:prefix+relative});xhr.open("POST","/api/s3/objects/upload?"+q);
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
 async function createBucket(e:React.FormEvent){e.preventDefault();if(!capabilities.createBucket)return;setBusy(true);try{await api("/buckets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:bucketName})});setBucketForm(false);setBucketName("");await refresh();setNotice("Bucket criado.")}catch(e){setError(e instanceof Error?e.message:"Falha ao criar bucket.")}finally{setBusy(false)}}
 async function deleteBucket(){if(!bucket||!capabilities.deleteBucket)return;setBusy(true);try{await api("/bucket?"+new URLSearchParams({bucket}),{method:"DELETE"});setConfirmDelete(false);setSettings(false);setBucket("");setItems([]);await refresh();setNotice("Bucket excluído.")}catch(e){setError(e instanceof Error?e.message:"Falha ao excluir bucket.")}finally{setBusy(false)}}
 async function loadSettings(tab:BucketTab){setSettingsTab(tab);if(tab==="overview")return;setBusy(true);try{const data=await api<{status?:"Enabled"|"Suspended";configuration?:unknown}>("/bucket-settings?"+new URLSearchParams({bucket,section:tab}));if(tab==="versioning")setVersioningStatus(data.status||"Unknown");else setConfigText(JSON.stringify(data.configuration??{},null,2))}catch(e){setError(e instanceof Error?e.message:"Configuração indisponível.")}finally{setBusy(false)}}
 async function saveSettings(){setBusy(true);try{const body=settingsTab==="versioning"?{status:versioningStatus}:{configuration:JSON.parse(configText)};await api("/bucket-settings?"+new URLSearchParams({bucket,section:settingsTab}),{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});setNotice("Configuração salva.")}catch(e){setError(e instanceof Error?e.message:"Configuração inválida.")}finally{setBusy(false)}}
 async function loadVersions(item:ObjectItem){setVersionsFor(item);setBusy(true);try{const data=await api<{versions:ObjectVersion[]}>("/object-versions?"+new URLSearchParams({bucket,key:item.key}));setVersions(data.versions)}catch(e){setError(e instanceof Error?e.message:"Versões indisponíveis.")}finally{setBusy(false)}}
 async function loadMetadata(item:ObjectItem){setDetail(item);setMetadata(null);if(!capabilities.metadata)return;try{setMetadata(await api<ObjectMetadata>("/objects/metadata?"+new URLSearchParams({bucket,key:item.key})))}catch(e){setError(e instanceof Error?e.message:"Metadados indisponíveis.")}}
 async function checkPublic(item:ObjectItem){try{setPublicObject(await api<{public:boolean;url?:string}>("/objects/public?"+new URLSearchParams({bucket,key:item.key}) ).then(x=>({public:x.public,url:x.url||""})))}catch(e){setError(e instanceof Error?e.message:"Não foi possível verificar o acesso público.")}}
 async function makeLink(item:ObjectItem){try{const x=await api<{url:string}>("/objects/presign?"+new URLSearchParams({bucket,key:item.key}),{method:"POST"});await navigator.clipboard.writeText(x.url);setNotice("Link temporário copiado.")}catch(e){setError(e instanceof Error?e.message:"Link temporário indisponível.")}}
 async function deleteSelected(){if(!selected.length||!capabilities.deleteObjects||!confirm("Excluir definitivamente "+selected.length+" objeto(s) selecionado(s)?"))return;setBusy(true);try{await api("/objects/bulk?"+new URLSearchParams({bucket}),{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({keys:selected})});setSelected([]);await openBucket(bucket,prefix);setNotice("Objetos excluídos.")}catch(e){setError(e instanceof Error?e.message:"Falha ao excluir objetos.")}finally{setBusy(false)}}
 async function preview(item:ObjectItem){if(!capabilities.preview)return;try{const response=await fetch("/api/s3/objects/preview?"+new URLSearchParams({bucket,key:item.key}),{cache:"no-store"});if(!response.ok)throw new Error("Pré-visualização indisponível.");const blob=await response.blob();setObjectPreview({url:URL.createObjectURL(blob),type:blob.type,name:item.key})}catch(e){setError(e instanceof Error?e.message:"Falha na pré-visualização.")}}
 async function copySelected(){try{await navigator.clipboard.writeText(selected.join("\n"));setNotice(selected.length+" chave(s) copiadas.")}catch{setError("Não foi possível copiar as chaves selecionadas.")}}
 const crumbs=prefix.split("/").filter(Boolean);
 return <div className="uws3">
  <header className="s3-head"><div><div className="s3-title"><img src="/icons/uw-s3.svg" alt=""/><div><h1>UW S3</h1><p>Armazenamento de objetos S3 contratado na Unifique</p></div></div></div>{session.connected&&<div className="s3-session"><span aria-label="Conectado"/> <span>Conectado a {session.endpoint||"s3.unifique.cloud"}</span><button disabled={busy} onClick={()=>void refresh()}>Atualizar</button><button disabled={busy} onClick={()=>void disconnect()}>Desconectar</button></div>}</header>
  {error&&<p className="s3-alert" role="alert">{error}</p>}{notice&&<p className="s3-notice" role="status">{notice}</p>}
  {!session.connected?<form className="s3-connect s3-connect-layout" onSubmit={connect}>
   <section className="s3-connect-intro" aria-labelledby="s3-connect-title">
    <div className="s3-connect-brand"><img src="/icons/uw-s3.svg" alt=""/><span>UNIFIQUE CLOUD</span></div>
    <p className="s3-connect-eyebrow">ARMAZENAMENTO DE OBJETOS</p>
    <h2 id="s3-connect-title">Seus arquivos. Seus buckets. Seu controle.</h2>
    <p className="s3-connect-description">Acesse o armazenamento S3 contratado na Unifique em um espaço seguro e organizado.</p>
    <div className="s3-connect-benefits">
     <div><span aria-hidden="true">⌁</span><p><strong>Acesso direto aos buckets</strong><small>Navegue pelo conteúdo autorizado à sua chave.</small></p></div>
     <div><span aria-hidden="true">◈</span><p><strong>Transfira com simplicidade</strong><small>Envie e baixe arquivos pelo Workspace.</small></p></div>
     <div><span aria-hidden="true">▣</span><p><strong>Conexão HTTPS</strong><small>Suas chaves ficam somente na sessão temporária.</small></p></div>
    </div>
    <div className="s3-connect-endpoint"><span className="s3-endpoint-dot"/><span><small>ENDPOINT S3 · HTTPS</small><strong>s3.unifique.cloud</strong></span><code>us-east-1</code></div>
   </section>
   <section className="s3-connect-fields" aria-label="Credenciais de acesso">
    <span className="s3-connect-step">CONECTAR À SUA CONTA</span>
    <h3>Acesse seus buckets</h3>
    <p>Use as credenciais do serviço S3 contratado na Unifique.</p>
    <label>Access Key<input autoComplete="off" required value={access} onChange={e=>setAccess(e.target.value)}/></label>
    <label>Secret Key<input autoComplete="new-password" required type={show?"text":"password"} value={secret} onChange={e=>setSecret(e.target.value)}/></label>
    <button type="button" className="s3-show" onClick={()=>setShow(x=>!x)}>{show?"Ocultar":"Mostrar"} Secret Key</button>
    <button type="submit" className="s3-primary s3-connect-button" disabled={busy||!access||!secret}>{busy?<><span className="s3-spinner" aria-hidden="true"/>Validando…</>:"Conectar ao UW S3"}</button>
    <small>As chaves são enviadas ao servidor para criar uma sessão temporária. O navegador não as salva.</small>
   </section>
  </form>:<section className="s3-browser">
   <aside><div className="s3-sidehead"><h2>Buckets</h2><button aria-label="Criar bucket" disabled={!capabilities.createBucket||busy} title={capabilities.createBucket?"Criar bucket":"Recurso aguardando suporte no backend"} onClick={()=>setBucketForm(true)}>＋</button><button aria-label="Atualizar buckets" disabled={busy} onClick={()=>void refresh()}>↻</button></div><input className="s3-bucket-search" aria-label="Buscar bucket" placeholder="Buscar buckets" value={bucketSearch} onChange={e=>setBucketSearch(e.target.value)}/>{visibleBuckets.map(b=><button key={b.name} aria-current={bucket===b.name?"page":undefined} onClick={()=>void openBucket(b.name)}><span aria-hidden="true">▰</span>{b.name}</button>)}{!visibleBuckets.length&&<p>{buckets.length?"Nenhum bucket correspondente.":"Nenhum bucket retornado para esta chave."}</p>}<button className="s3-refresh" disabled={busy} onClick={()=>void disconnect()}>Encerrar sessão</button></aside>
   <main className={drag?"s3-main s3-drag":"s3-main"} onDragOver={e=>{e.preventDefault();if(bucket&&!busy)setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);void uploadDrop(e.dataTransfer.files)}}><div className="s3-toolbar"><div className="s3-crumb"><button onClick={()=>{setBucket("");setPrefix("");setItems([]);setSelected([]);setDetail(null)}}>Buckets</button>{bucket&&<button onClick={()=>void openBucket(bucket)}>{bucket}</button>}{crumbs.map((c,i)=><button key={i} onClick={()=>void openBucket(bucket,crumbs.slice(0,i+1).join("/")+"/")}>{c}</button>)}</div><label className="s3-upload">Enviar objetos<input type="file" multiple disabled={busy||!bucket} onChange={e=>{void upload(e.target.files);e.currentTarget.value=""}}/></label><button disabled={busy||!bucket} onClick={()=>folderPicker.current?.click()}>Enviar pasta</button><input ref={folderPicker} type="file" multiple hidden disabled={busy||!bucket} onChange={e=>{void upload(e.target.files);e.currentTarget.value=""}}/><div className="s3-view-switch" role="group" aria-label="Visualização"><button aria-pressed={view==="list"} aria-label="Visualização em lista" onClick={()=>setView("list")}>☷</button><button aria-pressed={view==="grid"} aria-label="Visualização em grade" onClick={()=>setView("grid")}>▦</button></div></div>
    {transfers.length>0&&<section className="s3-transfers" aria-label="Fila de transferências"><header><strong>Transferências</strong><button onClick={()=>setTransfers([])} disabled={busy}>Limpar concluídas</button>{busy&&<button onClick={cancelUpload}>Cancelar envio</button>}</header>{transfers.map((t,i)=><div className="s3-transfer" key={i}><span title={t.name}>{t.name}</span><progress max={t.total||1} value={t.loaded}/><small>{t.status==="done"?"Concluído":t.status==="sending"?bytes(t.loaded)+" de "+bytes(t.total):t.status==="cancelled"?"Cancelado":t.error||"Falhou"}</small></div>)}</section>}
    {bucket&&selected.length>0&&<div className="s3-selection" role="status"><span>{selected.length} objeto(s) selecionado(s)</span><button onClick={()=>void copySelected()}>Copiar chaves</button><button onClick={()=>setSelected([])}>Limpar seleção</button>{capabilities.downloadZip&&<a href={"/api/s3/objects/archive?"+new URLSearchParams({bucket,keys:selected.join("\n")})}>Baixar ZIP</a>}{capabilities.deleteObjects&&<button className="s3-danger" onClick={()=>void deleteSelected()}>Excluir selecionados</button>}</div>}
    {bucket&&<div className="s3-controls"><button disabled={!Object.values(capabilities).some(Boolean)} title={Object.values(capabilities).some(Boolean)?"Configurações do bucket":"Configurações aguardando suporte no backend"} onClick={()=>setSettings(true)}>Configurações do bucket</button><button disabled={!capabilities.deleteBucket} title={capabilities.deleteBucket?"Excluir bucket":"Exclusão aguardando suporte no backend"} onClick={()=>{setConfirmBucketName("");setConfirmDelete(true)}}>Excluir bucket</button><input className="s3-search" type="search" aria-label="Filtrar objetos desta página" placeholder="Filtrar objetos carregados" value={search} onChange={e=>setSearch(e.target.value)}/><label>Ordenar por <select value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="name">Nome</option><option value="size">Tamanho</option><option value="modified">Modificação</option></select></label><button onClick={()=>setAscending(x=>!x)} aria-label={ascending?"Ordem crescente":"Ordem decrescente"}>{ascending?"↑":"↓"}</button></div>}
    {!bucket?<div className="s3-empty"><h2>Selecione um bucket</h2><p>Os buckets exibidos respeitam as permissões das suas credenciais.</p></div>:<><div className={"s3-table"+(view==="grid"?" s3-view-grid":"")}><div className="s3-row s3-th"><label><input type="checkbox" aria-label="Selecionar todos os objetos desta página" checked={shown.length>0&&shown.every(o=>selected.includes(o.key))} onChange={()=>setSelected(v=>shown.every(o=>v.includes(o.key))?v.filter(k=>!shown.some(o=>o.key===k)):[...new Set([...v,...shown.map(o=>o.key)])])}/><span>Nome</span></label><span>Tamanho</span><span>Modificado</span><span>Ações</span></div>{shown.map(o=><div className="s3-row" data-selected={selected.includes(o.key)} key={o.key}><input type="checkbox" aria-label={"Selecionar "+o.key} checked={selected.includes(o.key)} onChange={()=>setSelected(v=>v.includes(o.key)?v.filter(k=>k!==o.key):[...v,o.key])}/><button className="s3-object" onClick={()=>o.folder?void openBucket(bucket,o.key):setDetail(o)} title={o.key}><span aria-hidden="true">{o.folder?"▰":"◦"}</span>{o.key.slice(prefix.length)||o.key}</button><span>{o.folder?"—":bytes(o.size)}</span><span>{o.modified?new Date(o.modified).toLocaleDateString("pt-BR"):"—"}</span><div className="s3-actions"><button onClick={()=>void copyKey(o.key)}>Copiar chave</button>{!o.folder&&<a href={"/api/s3/objects/download?"+new URLSearchParams({bucket,key:o.key})}>Baixar</a>}<button onClick={()=>void loadMetadata(o)}>Metadados</button>{capabilities.preview&&<button onClick={()=>void preview(o)}>Prévia</button>}{capabilities.presign&&<button onClick={()=>void makeLink(o)}>Link temporário</button>}{capabilities.publicAccess&&<button onClick={()=>void checkPublic(o)}>Acesso público</button>}{capabilities.objectVersions&&!o.folder&&<button onClick={()=>void loadVersions(o)}>Versões</button>}</div></div>)}</div>{busy&&<p>Carregando…</p>}{next&&<button className="s3-more" disabled={busy} onClick={()=>void more()}>Carregar mais</button>}{!items.length&&!busy&&<p className="s3-empty">Nenhum objeto neste prefixo.</p>}</>}
   </main>
  </section>}
  {bucketForm&&<div className="s3-modal-backdrop"><form className="s3-modal" onSubmit={e=>void createBucket(e)}><header><h2>Criar bucket</h2><button type="button" onClick={()=>setBucketForm(false)}>×</button></header><label>Nome do bucket<input required pattern="[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]" value={bucketName} onChange={e=>setBucketName(e.target.value)}/></label><p>O nome deve respeitar as regras do Dell ECS e ser exclusivo no namespace.</p><footer><button type="button" onClick={()=>setBucketForm(false)}>Cancelar</button><button className="s3-primary" disabled={busy||!capabilities.createBucket}>Criar bucket</button></footer>{!capabilities.createBucket&&<small>Criação ficará disponível quando o backend confirmar suporte.</small>}</form></div>}
  {settings&&bucket&&<div className="s3-modal-backdrop"><section className="s3-modal s3-settings" role="dialog" aria-modal="true"><header><div><h2>Configurações do bucket</h2><small>{bucket}</small></div><button onClick={()=>setSettings(false)} aria-label="Fechar">×</button></header><nav>{(["overview","versioning","lifecycle","cors","policy","objectLock","encryption","bucketTags"] as BucketTab[]).map(t=><button key={t} aria-current={settingsTab===t?"page":undefined} disabled={t!=="overview"&&!capabilities[t as keyof Capabilities]} onClick={()=>void loadSettings(t)}>{({overview:"Geral",versioning:"Versionamento",lifecycle:"Ciclo de vida",cors:"CORS",policy:"Política",objectLock:"Object Lock",encryption:"Criptografia",bucketTags:"Tags"} as Record<BucketTab,string>)[t]}</button>)}</nav>{settingsTab==="overview"?<div className="s3-settings-overview"><p>Bucket <strong>{bucket}</strong></p><p>Endpoint S3 <strong>s3.unifique.cloud</strong></p><p>O gateway de API direciona as chamadas para o Dell ECS.</p><div className="s3-cap-grid">{(["versioning","lifecycle","cors","policy","objectLock","encryption","bucketTags"] as BucketTab[]).map(t=><span key={t} data-ready={capabilities[t as keyof Capabilities]}>{({versioning:"Versionamento",lifecycle:"Ciclo de vida",cors:"CORS",policy:"Política de acesso",objectLock:"Object Lock",encryption:"Criptografia",bucketTags:"Tags"} as Record<BucketTab,string>)[t]} · {capabilities[t as keyof Capabilities]?"Disponível":"Aguardando backend"}</span>)}</div></div>:settingsTab==="versioning"?<div><p>Versionamento preserva versões anteriores. Suspender não apaga as versões existentes.</p><label>Status<select value={versioningStatus} onChange={e=>setVersioningStatus(e.target.value as "Enabled"|"Suspended")}><option value="Enabled">Ativado</option><option value="Suspended">Suspenso</option></select></label><button className="s3-primary" disabled={busy||!capabilities.versioning} onClick={()=>void saveSettings()}>Salvar versionamento</button></div>:<div><p>Edite a configuração {settingsTab} em JSON conforme os recursos homologados do gateway S3.</p><textarea className="s3-json" spellCheck={false} rows={12} value={configText} onChange={e=>setConfigText(e.target.value)}/><button className="s3-primary" disabled={busy||!capabilities[settingsTab as keyof Capabilities]} onClick={()=>void saveSettings()}>Salvar configuração</button></div>}</section></div>}
  {confirmDelete&&<div className="s3-modal-backdrop"><section className="s3-modal" role="dialog" aria-modal="true"><h2>Excluir bucket?</h2><p>A operação pode remover todo o conteúdo ou falhar se o bucket não estiver vazio, conforme as permissões do ECS. Esta ação é irreversível.</p><label>Digite o nome do bucket para confirmar<input value={confirmBucketName} onChange={e=>setConfirmBucketName(e.target.value)}/></label><footer><button onClick={()=>setConfirmDelete(false)}>Cancelar</button><button className="s3-danger" disabled={busy||!capabilities.deleteBucket||confirmBucketName!==bucket} onClick={()=>void deleteBucket()}>Excluir definitivamente</button></footer>{!capabilities.deleteBucket&&<small>Exclusão ficará disponível após homologação do backend.</small>}</section></div>}
  {versionsFor&&<div className="s3-modal-backdrop"><section className="s3-modal s3-settings" role="dialog" aria-modal="true"><header><h2>Versões do objeto</h2><button onClick={()=>setVersionsFor(null)}>×</button></header><p>{versionsFor.key}</p>{versions.map(v=><article className="s3-version" key={v.versionId}><strong>{v.latest?"Atual":"Anterior"}{v.deleteMarker?" · Marcador de exclusão":""}</strong><code>{v.versionId}</code><span>{bytes(v.size)} · {new Date(v.modified).toLocaleString("pt-BR")}</span><button disabled={!capabilities.objectVersions||v.deleteMarker} onClick={()=>{const q=new URLSearchParams({bucket,key:versionsFor.key,versionId:v.versionId});location.href="/api/s3/objects/download?"+q}}>Baixar versão</button><button disabled={!capabilities.objectVersions||v.latest||v.deleteMarker} onClick={()=>void api("/objects/restore-version",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bucket,key:versionsFor.key,versionId:v.versionId})}).then(()=>setNotice("Versão restaurada como nova versão.")).catch(e=>setError(e.message))}>Restaurar</button></article>)}{!versions.length&&<p>Nenhuma versão retornada.</p>}</section></div>}
  {publicObject&&<div className="s3-modal-backdrop"><section className="s3-modal" role="dialog" aria-modal="true"><header><h2>Acesso público do objeto</h2><button onClick={()=>setPublicObject(null)}>×</button></header><p>{publicObject.public?"O endpoint informa acesso público.":"O endpoint não informa acesso público para este objeto."}</p>{publicObject.public&&<p className="s3-url">{publicObject.url}</p>}<footer><button onClick={()=>setPublicObject(null)}>Fechar</button>{publicObject.public&&<button onClick={()=>void navigator.clipboard.writeText(publicObject.url).then(()=>setNotice("Link público copiado."))}>Copiar link</button>}</footer></section></div>}
  {objectPreview&&<div className="s3-modal-backdrop"><section className="s3-modal s3-preview-modal" role="dialog" aria-modal="true"><header><h2>{objectPreview.name}</h2><button onClick={()=>{URL.revokeObjectURL(objectPreview.url);setObjectPreview(null)}}>×</button></header>{objectPreview.type.startsWith("image/")?<img src={objectPreview.url} alt={objectPreview.name}/>:objectPreview.type.startsWith("video/")?<video controls src={objectPreview.url}/>:objectPreview.type.startsWith("audio/")?<audio controls src={objectPreview.url}/>:objectPreview.type==="application/pdf"?<iframe title={objectPreview.name} src={objectPreview.url}/>:<p>Este formato não tem pré-visualização no navegador.</p>}</section></div>}
  {detail&&<div className="s3-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDetail(null)}}><section className="s3-modal" role="dialog" aria-modal="true" aria-labelledby="s3-detail-title" onKeyDown={e=>{if(e.key==="Escape")setDetail(null)}} tabIndex={-1}><header><h2 id="s3-detail-title">Detalhes do objeto</h2><button onClick={()=>setDetail(null)} aria-label="Fechar">×</button></header><dl><dt>Chave</dt><dd>{detail.key}</dd><dt>Tipo retornado</dt><dd>{detail.contentType||"Não informado pelo serviço"}</dd><dt>Tamanho</dt><dd>{bytes(detail.size)}</dd><dt>Modificado</dt><dd>{detail.modified?new Date(detail.modified).toLocaleString("pt-BR"):"Não informado"}</dd><dt>Bucket</dt><dd>{bucket}</dd>{metadata&&<><dt>ETag</dt><dd>{metadata.etag}</dd>{Object.entries(metadata.metadata||{}).map(([k,v])=><Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</>}</dl><footer><button onClick={()=>void copyKey(detail.key)}>Copiar chave</button><a href={"/api/s3/objects/download?"+new URLSearchParams({bucket,key:detail.key})}>Baixar objeto</a></footer></section></div>}
 </div>
}
