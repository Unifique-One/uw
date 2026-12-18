"use client";
import { useEffect,useState } from "react";
import {kind,download,size,type Entry} from "./library";
import {FileIcon, Icon} from "./Icon";

export function Preview({file}:{file:Entry}){
 const type=kind(file);
 const src="/api/drive/preview/"+file.key;
 const [error,setError]=useState(false);
 const [text,setText]=useState("");
 const [pdf,setPdf]=useState("");
 const inline=type==="text" || type==="pdf";
 const tooBig=inline && file.size>(type==="text"?2:40)*1024**2;
 useEffect(()=>{
  if(!inline||tooBig)return;
  const controller=new AbortController();
  let url="";
  (async()=>{
   try {
    const res=await fetch(src,{signal:controller.signal});
    if(!res.ok) throw Error();
    if(type==="text") setText(await res.text());
    else {
     const blob=await res.blob();
     if(controller.signal.aborted)return;
     url=URL.createObjectURL(new Blob([blob],{type:"application/pdf"}));setPdf(url);
    }
   }catch{if(!controller.signal.aborted)setError(true)}
  })();
  return ()=>{controller.abort();if(url)URL.revokeObjectURL(url)};
 },[src,inline,tooBig,type]);
 const fail=()=>setError(true);
 return <>
  <div className="dv-preview">
   {error||tooBig||!["image","audio","video","pdf","text"].includes(type)?
    <div><FileIcon file={file}/><p>Baixe o arquivo para abrir no seu dispositivo.</p></div>:
    type==="image" ? <img src={src} onError={fail} alt={file.name}/> :
    type==="audio"?<audio controls src={src} onError={fail}/>:
    type==="video"?<video controls playsInline src={src} onError={fail}/>:
    type==="text"?<pre>{text || (file.size?"Carregando…":"Arquivo vazio")}</pre>:
    pdf?<iframe src={pdf} title={file.name}/>:"Carregando…"}
  </div>
  <div className="dv-foot"><span>{size(file.size)}</span><a className="dv-primary" href={download(file)} download><Icon name="download"/>Baixar</a></div>
 </>;
}
