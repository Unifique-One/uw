"use client";
import { useCallback,useEffect,useRef,useState, type ReactNode } from "react";
import { Icon, FileIcon } from "./Icon";
import { Preview } from "./Preview";
import {api,archive,download,kind,kinds,places,size,trail,transfer,when,type Entry,type Library,type Place} from "./library";
import "./drive.css";

const titles={folder:"Nova pasta",rename:"Renomear",move:"Mover para",share:"Compartilhar",info:"Detalhes",versions:"Histórico de versões",trash:"Mover para a lixeira?",purge:"Excluir para sempre?",menu:"Ações",preview:"Visualizar",accept:"Abrir convite",copy:"Fazer uma cópia"};
type Action=keyof typeof titles;
type Box={action:Action;ids:string[]};
const message=(e:unknown)=>e instanceof Error?e.message:"Ocorreu um erro. Tente novamente.";
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
function Dialog({title,close,children,wide}:{title:string;close:()=>void;children:ReactNode;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current;el?.showModal();return ()=>el?.close()},[]);
 return <dialog ref={ref} className={"dv-dialog"+(wide?" wide":"")} aria-labelledby="dv-title"
  onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <section><header><h2 id="dv-title">{title}</h2><button onClick={close} aria-label="Fechar"><Icon name="close"/></button></header>{children}</section>
 </dialog>;
}

export default function DrivePage(){
 const [lib,setLib]=useState<Library>({files:[],usage:{used:0,quota:0}});
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [place,setPlace]=useState<Place>("home");
 const [parent,setParent]=useState("");
 const [query,setQuery]=useState("");
 const [type,setType]=useState("");
 const [sort,setSort]=useState("name");
 const [grid,setGrid]=useState(false);
 const [selection,setSelection]=useState<string[]>([]);
 const [box,setBox]=useState<Box>();
 const [name,setName]=useState("");
 const [target,setTarget]=useState("");
 const [drag,setDrag]=useState(false);
 const [progress,setProgress]=useState("");
 const [copied,setCopied]=useState("");
 const [invitation,setInvitation]=useState("");
 const picker=useRef<HTMLInputElement>(null);
 const versionPicker=useRef<HTMLInputElement>(null);
 const search=useRef<HTMLInputElement>(null);
 const cancel=useRef<AbortController|null>(null);
 const seq=useRef(0);
 const load=useCallback(async()=>{
  const id=++seq.current;
  try{
   const data=await api<Library>();
   if(id===seq.current){setLib(data);setError("")}
  }catch(e){if(id===seq.current)setError(message(e))}
  finally{if(id===seq.current)setLoading(false)}
 },[]);
 useEffect(()=>{
  const initial=window.setTimeout(()=>{
   void load();
   try{setGrid(localStorage.getItem("uw-drive-view")==="grid")}catch{}
   invite();
  },0);
  function invite(){
   const m=location.hash.match(/^#convite=([a-f0-9]{32})$/);
   if(m){setInvitation(m[1]);setBox({action:"accept",ids:[]})}
  }
  window.addEventListener("hashchange",invite);
  return ()=>{clearTimeout(initial);window.removeEventListener("hashchange",invite);seq.current++};
 },[load]);
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(box||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;
   if(e.key==="/"){e.preventDefault();search.current?.focus()}
   if(e.key==="Escape")setSelection([]);
  }
  window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);
 },[box]);

 const map=new Map(lib.files.map(f=>[f.key,f]));
 const ancestors=(f:Entry)=>trail(map.get(f.parent),map);
 const active=(f:Entry)=>!f.trash&&!ancestors(f).some(v=>v.trash);
 const path=(f:Entry)=>["Meu Drive",...ancestors(f).map(v=>v.name),f.name].join(" / ");
 const hierarchy=trail(map.get(parent),map);
 const filter=normalize(query.trim());
 const visible=lib.files.filter(f=>{
  if(place==="trash")return f.trash&&!ancestors(f).some(v=>v.trash);
  if(!active(f))return false;
  if(place==="shared")return !!f.owner && (filter||f.parent===parent);
  if(place==="home"&&filter)return true;
  if(f.owner)return false;
  if(place==="star")return f.star;
  if(place==="sent")return !!f.grants?.length;
  if(place==="recent"||place==="storage")return !f.folder;
  return f.parent===parent;
 }).filter(f=>(!filter||normalize(f.name+" "+(f.owner||"")).includes(filter))&&(!type||kind(f)===type));
 visible.sort((a,b)=>Number(b.folder)-Number(a.folder)||(sort==="date"?b.lastModified.localeCompare(a.lastModified):sort==="size"?b.size-a.size:sort==="old"?a.lastModified.localeCompare(b.lastModified):0)||a.name.localeCompare(b.name,"pt-BR",{numeric:true})*(sort==="desc"?-1:1));
 const selected=visible.filter(f=>selection.includes(f.key));
 const ids=selected.map(f=>f.key);
 const chosen=box?.ids.map(id=>map.get(id)).filter((f):f is Entry=>!!f)||[];
 const current=chosen[0];
 const action=box?.action;
 const readonly=place==="shared"||!!map.get(parent)?.owner;
 const usage=lib.usage;
 const percent=usage.quota?Math.min(100,100*usage.used/usage.quota):0;
 const destination=place==="home"&&!readonly?parent:"";
 const allowedFolders=lib.files.filter(f=>f.folder&&!f.owner&&active(f)&&!trail(f,map).some(v=>box?.ids.includes(v.key))).sort((a,b)=>path(a).localeCompare(path(b)));
 const destinationShared=trail(map.get(target),map).some(v=>v.grants?.length);
 const sharedHere=hierarchy.some(v=>v.grants?.length);
 function reset(){setSelection([]);setQuery("");setType("");setNotice("");setError("")}
 function navigate(next:Place,folder=""){
  reset();setPlace(next);setParent(folder);setSort(next==="recent"?"date":next==="storage"?"size":"name");
 }
 function close(){
  if(busy)return;
  if(action==="accept")history.replaceState(null,"",location.pathname+location.search);
  setBox(undefined);setError("");
 }
 function show(next:Action,items:string[]=ids){
  setError("");setNotice("");setCopied("");
  setName(next==="rename"?map.get(items[0])?.name||"":"");
  setTarget(next==="copy"?map.get(items[0])?.parent||"":"");
  setBox({action:next,ids:items});
 }
 function open(f:Entry){
  if(place==="trash"){show("menu",[f.key]);return}
  if(f.folder)navigate(f.owner?"shared":"home",f.key);else show("preview",[f.key]);
 }
 function mark(id:string){setSelection(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id])}
 async function change(op:string,items:string[],values:Record<string,string>={},keep=false){
  if(busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   await api("/action",{action:op,ids:items,...values});
   if(!keep){setBox(undefined);setSelection([])}
   if(op==="accept"){history.replaceState(null,"",location.pathname);navigate("shared")}
   await load();
   setNotice(({trash:"Movido para a lixeira.",restore:"Restaurado.",purge:"Exclusão concluída.",move:"Movido.",copy:"Cópia criada.",version:"Versão restaurada.",revoke:"Acesso revogado.",share:"Convite criado. Copie o link e envie à pessoa indicada."} as Record<string,string>)[op]||"");
  }catch(e){setError(message(e))}
  finally{setBusy(false)}
 }
 async function upload(list:FileList|null,replace=""){
  if(!list?.length||busy)return;
  const files=Array.from(list);
  if(picker.current)picker.current.value="";
  if(versionPicker.current)versionPicker.current.value="";
  const controller=new AbortController();cancel.current=controller;
  setBusy(true);setError("");setNotice("");
  const failures:string[]=[];let done=0;
  for(const [i,file] of files.entries()){
   if(controller.signal.aborted) break;
   const update=(n:number)=>setProgress((i+1)+"/"+files.length+" · "+file.name+" · "+n+"%");
   update(0);
   try{await transfer(file,destination,replace,controller.signal,update);done++}
   catch(e){failures.push(file.name+": "+message(e))}
  }
  setProgress("");cancel.current=null;
  await load();
  if(failures.length)setError(failures.join(" · "));
  if(done)setNotice(done===1?"Arquivo enviado.":done+" arquivos enviados.");
  setBusy(false)
 }
 async function copyLink(code:string){
  try{await navigator.clipboard.writeText(location.origin+"/drive#convite="+code);setCopied(code)}
  catch{setError("Copie o endereço do convite manualmente.");setCopied("manual")}
 }
 function favorite(f:Entry){void change(f.star?"unstar":"star",[f.key])}
 function chooseGrid(value:boolean){setGrid(value);localStorage.setItem("uw-drive-view",value?"grid":"list")}
 const downloadLink=(f:Entry)=><a className="dv-btn" href={download(f)} download><Icon name="download"/>{f.folder?"Baixar pasta em ZIP":"Baixar"}</a>;
 const feedback=<>
  {progress&&<div role="status" className="dv-progress"><span>{progress}</span><button onClick={()=>cancel.current?.abort()}>Cancelar</button></div>}
  {error&&<p className="dv-error" role="alert">{error}</p>}
  {notice&&<p className="dv-notice" role="status">{notice}</p>}
 </>;
 return <div className="dv">
  <input type="file" multiple hidden ref={picker} onChange={e=>void upload(e.target.files)}/>
  <input type="file" hidden ref={versionPicker} onChange={e=>void upload(e.target.files,current?.key)}/>
  <header className="dv-head">
   <h1><span><img className="dv-brand-icon" src="/icons/uw-drive.png" alt=""/></span>UW Drive</h1>
   <label className="dv-search"><Icon name="search"/><input ref={search} aria-label="Pesquisar no Drive" type="search" placeholder="Pesquisar arquivos e pastas" value={query} onChange={e=>{setQuery(e.target.value);setSelection([])}}/><kbd>/</kbd></label>
   <button className="dv-btn" disabled={busy||readonly||place==="trash"} onClick={()=>show("folder",[])}><Icon name="plus"/>Nova pasta</button>
   <button className="dv-primary" disabled={busy||readonly||place==="trash"} onClick={()=>picker.current?.click()}><Icon name="upload"/>Enviar</button>
  </header>
  <div className="dv-shell">
   <nav aria-label="Locais do Drive">
    {(Object.keys(places) as Place[]).map(key=><button key={key} aria-current={place===key?"page":undefined} onClick={()=>navigate(key)}><Icon name={key}/>{places[key]}</button>)}
    <div className="dv-quota"><progress max={100} value={percent} aria-label="Espaço utilizado"/><strong>{size(usage.used)}</strong> de {size(usage.quota)} usados</div>
   </nav>
   <section aria-label="Arquivos" className={"dv-body"+(drag?" dragging":"")} onDragOver={e=>{e.preventDefault();if(!readonly&&place!=="trash"&&!busy)setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);if(!readonly&&place!=="trash"&&!busy)void upload(e.dataTransfer.files)}}>
    <div className="dv-line">
     <div className="dv-path"><button onClick={()=>navigate(place)}>{places[place]}</button>
      {hierarchy.map(f=><span key={f.key}><Icon name="right"/><button onClick={()=>navigate(place,f.key)}>{f.name}</button></span>)}
     </div>
     <button aria-label="Atualizar" title="Atualizar" disabled={busy} onClick={()=>void load()}><Icon name="refresh"/></button>
     <div className="dv-switch"><button aria-label="Lista" aria-pressed={!grid} onClick={()=>chooseGrid(false)}><Icon name="list"/></button><button aria-label="Grade" aria-pressed={grid} onClick={()=>chooseGrid(true)}><Icon name="grid"/></button></div>
    </div>
    <div className="dv-line dv-filters">
     <select aria-label="Tipo de arquivo" value={type} onChange={e=>{setType(e.target.value);setSelection([])}}><option value="">Todos os tipos</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
     <select aria-label="Ordenar" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Nome A a Z</option><option value="desc">Nome Z a A</option><option value="date">Mais recentes</option><option value="old">Mais antigos</option><option value="size">Maior tamanho</option></select>
     <span>{visible.length} {visible.length===1?"item":"itens"}</span>
    </div>
    {!box&&feedback}
    {place==="storage"&&<p className="dv-note">{size(usage.used)} de {size(usage.quota)} usados, incluindo versões e lixeira.</p>}
    {place==="trash"&&<p className="dv-note">Os itens ocupam espaço até a exclusão definitiva. Restaurar não reativa convites.</p>}
    {sharedHere&&<p className="dv-note">Esta pasta tem acesso compartilhado. Novos arquivos também ficarão visíveis.</p>}
    {filter&&place==="home"&&<p className="dv-note">Busca em todo o Drive, incluindo itens compartilhados.</p>}
    {visible.length>0&&<div className="dv-bulk">
     <input type="checkbox" aria-label="Selecionar todos" checked={ids.length===visible.length} onChange={()=>setSelection(ids.length===visible.length?[]:visible.slice(0,500).map(f=>f.key))}/>
     {ids.length?<><strong>{ids.length} selecionados</strong>
      {place==="trash"?<><button disabled={busy} onClick={()=>void change("restore",ids)}>Restaurar</button><button disabled={busy} onClick={()=>show("purge")}>Excluir</button></>:<>
       {ids.length<=200&&<a href={archive(ids)} download title="Baixar ZIP"><Icon name="download"/> ZIP</a>}
       {!selected.some(f=>f.owner)&&<>
        <button disabled={busy} onClick={()=>show("move")}>Mover</button>
        <button disabled={busy} onClick={()=>show("trash")}>Lixeira</button>
       </>}
      </>}
      <button aria-label="Limpar seleção" onClick={()=>setSelection([])}><Icon name="close"/></button></>:<span>Selecionar todos</span>}
    </div>}
    {loading?<p role="status" className="dv-note">Carregando arquivos…</p>:!visible.length&&!error?
     <div className="dv-empty">
      <svg width="140" height="104" viewBox="0 0 140 104" aria-hidden="true"><circle cx="70" cy="52" r="50" fill="var(--uw-brand-soft)"/><path d="M24 28q0-7 7-7h27l12 12h39q7 0 7 7v44H24z" fill="var(--uw-indigo)"/><rect x="42" y="23" width="52" height="54" rx="5" fill="white" transform="rotate(-8 68 50)"/><path d="M51 34l31-4M52 41l22-3" stroke="var(--uw-blue)" strokeWidth="3" strokeLinecap="round"/><path d="M24 84l8-38q1-5 6-5h80q6 0 5 6l-8 37z" fill="var(--uw-cyan)"/><circle cx="106" cy="76" r="16" fill="var(--uw-yellow)"/><path d="M106 83V69m-6 6 6-6 6 6" stroke="var(--uw-indigo)" strokeWidth="2.5" fill="none" strokeLinecap="round"/></svg>
      <h2>{filter||type?"Nenhum resultado":place==="home"?parent?"Esta pasta está vazia":"Seus arquivos começam aqui":"Nenhum item nesta seção"}</h2>
      {filter||type?<button className="dv-btn" onClick={reset}>Limpar busca e filtros</button>:place==="home"?<><p>Arraste arquivos para cá ou escolha no seu dispositivo.</p><button className="dv-primary" onClick={()=>picker.current?.click()}>Escolher arquivos</button></>:<button className="dv-btn" onClick={()=>navigate("home")}>Voltar ao Meu Drive</button>}
     </div>:
     <div className={grid?"dv-grid":"dv-list"}>
      {visible.map(f=><article key={f.key} data-selected={ids.includes(f.key)} onContextMenu={e=>{e.preventDefault();show("menu",[f.key])}}>
       <input type="checkbox" aria-label={"Selecionar "+f.name} checked={ids.includes(f.key)} onChange={()=>mark(f.key)}/>
       <button className="dv-file" onClick={()=>open(f)} title={f.name}>
        {grid&&kind(f)==="image"&&!f.trash&&f.size<8*1024**2?<img loading="lazy" src={"/api/drive/preview/"+f.key} alt=""/>:<FileIcon file={f}/>}
        <span><strong>{f.name}</strong><small>{f.owner||((f.grants?.length||0)>0?"Compartilhado · ":"")+when(f.lastModified)}</small></span>
       </button>
       <span className="dv-size">{f.folder?"Pasta":size(f.size)}</span>
       {!f.owner&&!f.trash&&<button className="dv-star" aria-pressed={f.star} aria-label={"Favorito "+f.name} disabled={busy} onClick={()=>favorite(f)}><Icon name="star" fill={f.star}/></button>}
       <button className="dv-more" aria-label={"Ações de "+f.name} onClick={()=>show("menu",[f.key])}><Icon name="more"/></button>
      </article>)}
     </div>}
   </section>
  </div>
  {box&&action&&<Dialog key={action} title={action==="preview"||action==="menu"?current?.name||titles[action]:titles[action]} close={close} wide={action==="preview"}>
    {feedback}
    {action==="folder"||action==="rename"?<form onSubmit={e=>{e.preventDefault();void change(action,box.ids,{name,parent:destination})}}>
     <label>Nome<input required autoFocus maxLength={200} value={name} onChange={e=>setName(e.target.value)}/></label>
     {action==="folder"&&<p>Destino: {map.get(destination)?.name||"Meu Drive"}</p>}
     <button disabled={busy||!name.trim()} className="dv-primary">{action==="folder"?"Criar pasta":"Salvar"}</button>
    </form>:action==="accept"?<>
     <p>Aceite para adicionar o item a “Compartilhados comigo”. O convite só funciona para a conta indicada pelo proprietário.</p>
     <button className="dv-primary" disabled={busy} onClick={()=>void change("accept",[],{code:invitation})}>Aceitar convite</button>
    </>:!current?<p>O item não está mais disponível.</p>:
    action==="menu"?<div className="dv-actions">
      {current.trash?<><button onClick={()=>void change("restore",box.ids)}><Icon name="restore"/>Restaurar</button><button onClick={()=>show("purge",box.ids)}><Icon name="trash"/>Excluir para sempre</button></>:<>
       <button onClick={()=>{close();open(current)}}><Icon name={current.folder?"folder":"file"}/>{current.folder?"Abrir pasta":"Visualizar"}</button>
       {downloadLink(current)}
       {!current.owner&&<>
        <button onClick={()=>show("share",box.ids)}><Icon name="shared"/>Compartilhar</button>
        <button onClick={()=>show("rename",box.ids)}><Icon name="rename"/>Renomear</button>
        <button onClick={()=>show("move",box.ids)}><Icon name="move"/>Mover</button>
        {!current.folder&&<><button onClick={()=>show("copy",box.ids)}><Icon name="copy"/>Fazer uma cópia</button>
        <button onClick={()=>show("versions",box.ids)}><Icon name="recent"/>Versões ({current.versions?.length})</button></>}
        <button onClick={()=>show("trash",box.ids)}><Icon name="trash"/>Mover para a lixeira</button>
       </>}
       <button onClick={()=>show("info",box.ids)}><Icon name="info"/>Detalhes</button>
      </>}
    </div>:action==="move"||action==="copy"?<>
      <label>Destino<select value={target} onChange={e=>setTarget(e.target.value)}>
       <option value="">Meu Drive</option>
       {allowedFolders.map(f=><option key={f.key} value={f.key}>{path(f)}</option>)}
      </select></label>
      {destinationShared&&<p>Os leitores da pasta poderão acessar os itens adicionados.</p>}
      <button className="dv-primary" disabled={busy} onClick={()=>void change(action,box.ids,{parent:target})}>{action==="move"?"Mover para cá":"Copiar para cá"}</button>
    </>:action==="info"?<>
      <p><strong>{current.name}</strong></p>
      <p>Proprietário: {current.owner||"Você"}</p>
      <p>Local: {[current.owner?"Compartilhados comigo":"Meu Drive",...ancestors(current).map(f=>f.name)].join(" / ")}</p>
      <p>Modificação: {when(current.lastModified)}</p>
      {current.folder?<p>Itens diretos: {lib.files.filter(f=>f.parent===current.key&&!f.trash).length}</p>:<p>Tamanho: {size(current.size)}</p>}
      {current.versions&&<p>Total com versões: {size(current.versions.reduce((n,v)=>n+v.size,0))}</p>}
      {downloadLink(current)}
    </>:action==="versions"?<>
      <p>{current.name} · Todas as versões contam na sua cota.</p>
      <button className="dv-primary" disabled={busy} onClick={()=>versionPicker.current?.click()}>Enviar nova versão</button>
      {current.versions?.map((v,i)=><div className="dv-foot" key={v.object}>
       <span>{i===0?"Atual · ":""}{when(v.date)} · {size(v.size)}</span>
       <a href={download(current)+"?version="+encodeURIComponent(v.object)} download aria-label="Baixar versão"><Icon name="download"/></a>
       {i>0&&<button className="dv-btn" disabled={busy} onClick={()=>void change("version",box.ids,{version:v.object},true)}>Restaurar</button>}
      </div>)}
    </>:action==="share"?<>
      <p><strong>{current.name}</strong></p>
      <p>Leitura e download{current.folder?" de todo o conteúdo atual e futuro da pasta":", incluindo futuras versões"}. Envie o link diretamente à pessoa indicada. Nenhum e-mail é enviado automaticamente.</p>
      {ancestors(current).some(f=>f.grants?.length)&&<p>Este item também herda o acesso da pasta compartilhada.</p>}
      <form onSubmit={e=>{e.preventDefault();void change("share",box.ids,{email:name},true)}}>
       <label>E-mail da conta<input autoFocus type="email" value={name} required onChange={e=>setName(e.target.value)}/></label>
       <button disabled={busy} className="dv-primary">Criar convite</button>
      </form>
      {current.grants?.map(g=><div className="dv-grant" key={g.code}>
       <strong>{g.email}</strong><small>{g.accepted?"Leitor":"Convite pendente"}</small>
       <div className="dv-foot"><button className="dv-btn" onClick={()=>void copyLink(g.code)}>{copied===g.code?"Copiado":"Copiar link"}</button><button className="dv-btn" disabled={busy} onClick={()=>void change("revoke",box.ids,{code:g.code},true)}>Revogar</button></div>
       {copied==="manual"&&<input aria-label="Convite" readOnly value={location.origin+"/drive#convite="+g.code} onFocus={e=>e.target.select()}/>}
      </div>)}
    </>:action==="preview"?<Preview file={current}/>:<>
      <p>{chosen.length>1?chosen.length+" itens":current.name}</p>
      <p>{action==="trash"?"O acesso compartilhado será revogado. Você poderá restaurar os itens pela lixeira.":"Esta ação é irreversível e inclui todas as versões e o conteúdo das pastas selecionadas."}</p>
      <div className="dv-foot"><button className="dv-btn" onClick={close}>Cancelar</button><button className="dv-danger" disabled={busy} onClick={()=>void change(action,box.ids)}>{action==="trash"?"Mover para a lixeira":"Excluir para sempre"}</button></div>
    </>}
  </Dialog>}
 </div>
}
