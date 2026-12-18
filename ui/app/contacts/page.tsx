"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Contact = { id:string; name:string; email:string; phone:string; company:string; notes:string; updatedAt:string };
type Draft = Omit<Contact,"id"|"updatedAt">;
const empty:Draft={name:"",email:"",phone:"",company:"",notes:""};

async function request<T>(path:string,init?:RequestInit):Promise<T>{
  const r=await fetch("/api/contacts"+path,{...init,credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json",...init?.headers}});
  const d=await r.json().catch(()=>({})); if(!r.ok)throw new Error(d.error||"UW Contacts indisponível"); return d as T;
}

export default function Page(){
  const [contacts,setContacts]=useState<Contact[]>([]);const [draft,setDraft]=useState<Draft>(empty);const [editing,setEditing]=useState<string|null>(null);
  const [query,setQuery]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
  const load=useCallback(async()=>{try{const d=await request<{contacts:Contact[]}>("");setContacts(d.contacts)}catch(e){setError(e instanceof Error?e.message:"Falha ao carregar contatos")}},[]);
  useEffect(()=>{void load()},[load]);
  const visible=useMemo(()=>contacts.filter(c=>(c.name+" "+c.email+" "+c.phone+" "+c.company).toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))),[contacts,query]);
  function edit(c:Contact){setEditing(c.id);setDraft({name:c.name,email:c.email,phone:c.phone,company:c.company,notes:c.notes});setError("");setNotice("")}
  function reset(){setEditing(null);setDraft(empty)}
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{const d=await request<{contact:Contact}>(editing?`/${encodeURIComponent(editing)}`:"",{method:editing?"PUT":"POST",body:JSON.stringify({...draft,id:editing||undefined})});setContacts(v=>editing?v.map(c=>c.id===d.contact.id?d.contact:c):[d.contact,...v]);setNotice(editing?"Contato atualizado e salvo no UW Contacts.":"Contato salvo no UW Contacts.");reset()}catch(e){setError(e instanceof Error?e.message:"Falha ao salvar contato")}finally{setBusy(false)}}
  async function remove(c:Contact){if(!window.confirm(`Excluir ${c.name} dos seus contatos?`))return;setBusy(true);try{await request(`/${encodeURIComponent(c.id)}`,{method:"DELETE"});setContacts(v=>v.filter(x=>x.id!==c.id));setNotice("Contato removido.")}catch(e){setError(e instanceof Error?e.message:"Falha ao excluir contato")}finally{setBusy(false)}}
  return <div className="space-y-5">
    <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-6 shadow-[0_2px_10px_var(--uw-shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4"><div className="w-12 h-12 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0"><img src="/icons/uw-contacts.svg" alt="" className="w-6 h-6" /></div><div><h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Contacts</h1><p className="text-xs text-[var(--uw-muted)] mt-1">Sua lista pessoal de contatos, salva e sincronizada na sua conta.</p></div></div>
      <Link href="/apps" className="self-start sm:self-center px-4 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-medium hover:bg-[var(--uw-surface-2)] transition">Todos os apps</Link>
    </div>
    {error&&<p role="alert" className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-sm text-rose-600">{error}</p>}{notice&&<p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="grid xl:grid-cols-[minmax(0,1fr)_350px] gap-5 items-start">
      <section className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl shadow-[0_2px_10px_var(--uw-shadow-soft)] overflow-hidden">
        <header className="p-5 border-b border-[var(--uw-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h2 className="font-bold text-[var(--uw-brand-text)]">Seus contatos</h2><p className="text-xs text-[var(--uw-muted)] mt-1">{contacts.length} contato{contacts.length===1?"":"s"} salvo{contacts.length===1?"":"s"}</p></div><input type="search" aria-label="Buscar contatos" placeholder="Buscar por nome, e-mail ou empresa" value={query} onChange={e=>setQuery(e.target.value)} className="w-full sm:max-w-xs rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm text-[var(--uw-text)]" /></header>
        {visible.length?<ul className="divide-y divide-[var(--uw-border)]">{visible.map(c=><li key={c.id} className="p-4 sm:p-5 flex items-start gap-3"><span className="w-10 h-10 rounded-full bg-[var(--uw-brand-soft)] text-[var(--uw-brand-text)] font-bold flex items-center justify-center shrink-0">{c.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div className="min-w-0 flex-1"><strong className="block text-sm text-[var(--uw-text)] truncate">{c.name}</strong><p className="text-xs text-[var(--uw-muted)] mt-1 truncate">{[c.email,c.phone,c.company].filter(Boolean).join(" · ")||"Sem dados adicionais"}</p>{c.notes&&<p className="text-xs text-[var(--uw-muted)] mt-2 whitespace-pre-wrap">{c.notes}</p>}</div><div className="flex gap-1"><button onClick={()=>edit(c)} className="rounded-lg border border-[var(--uw-border)] px-3 py-2 text-xs hover:bg-[var(--uw-surface-2)]">Editar</button><button disabled={busy} onClick={()=>void remove(c)} className="rounded-lg px-3 py-2 text-xs text-rose-600 hover:bg-rose-500/10">Excluir</button></div></li>)}</ul>:<div className="p-10 text-center"><div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--uw-brand-soft)] flex items-center justify-center"><img src="/icons/uw-contacts.svg" alt="" className="w-6 h-6"/></div><h3 className="mt-4 font-semibold text-[var(--uw-brand-text)]">{query?"Nenhum contato encontrado":"Sua lista começa aqui"}</h3><p className="mt-1 text-sm text-[var(--uw-muted)]">{query?"Tente outro termo de busca.":"Adicione pessoas para manter seus dados e convites organizados em um só lugar."}</p></div>}
      </section>
      <form onSubmit={e=>void save(e)} className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-5 shadow-[0_2px_10px_var(--uw-shadow-soft)] space-y-4">
        <div><h2 className="font-bold text-[var(--uw-brand-text)]">{editing?"Editar contato":"Novo contato"}</h2><p className="text-xs text-[var(--uw-muted)] mt-1">Os dados ficam vinculados à sua conta.</p></div>
        <label className="block text-xs font-semibold text-[var(--uw-text-2)]">Nome *<input required maxLength={160} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} className="mt-1.5 w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm" /></label>
        <label className="block text-xs font-semibold text-[var(--uw-text-2)]">E-mail<input type="email" maxLength={254} value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})} className="mt-1.5 w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-[var(--uw-text-2)]">Telefone<input maxLength={80} value={draft.phone} onChange={e=>setDraft({...draft,phone:e.target.value})} className="mt-1.5 w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm" /></label><label className="block text-xs font-semibold text-[var(--uw-text-2)]">Empresa<input maxLength={160} value={draft.company} onChange={e=>setDraft({...draft,company:e.target.value})} className="mt-1.5 w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm" /></label></div>
        <label className="block text-xs font-semibold text-[var(--uw-text-2)]">Observações<textarea maxLength={2000} rows={3} value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})} className="mt-1.5 w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm resize-y" /></label>
        <div className="flex gap-2"><button disabled={busy} className="flex-1 rounded-xl bg-[var(--uw-brand)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy?"Salvando…":editing?"Salvar alterações":"Salvar contato"}</button>{editing&&<button type="button" onClick={reset} className="rounded-xl border border-[var(--uw-border)] px-4 py-2.5 text-sm">Cancelar</button>}</div>
      </form>
    </div>
  </div>;
}
