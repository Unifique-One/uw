export type Entry = {
 key:string; parent:string; name:string; size:number; lastModified:string;
 star:boolean; trash:boolean; folder:boolean; owner?:string;
 versions?:{object:string;size:number;date:string}[];
 grants?:{email:string;code:string;accepted:boolean}[];
};
export type Library={files:Entry[];usage:{used:number;quota:number}};
export const places={home:"Meu Drive",shared:"Compartilhados comigo",recent:"Recentes",star:"Favoritos",sent:"Compartilhei",trash:"Lixeira",storage:"Armazenamento"};
export type Place=keyof typeof places;
export const kinds={folder:"Pastas",image:"Imagens",pdf:"PDF",video:"Vídeos",audio:"Áudio",sheet:"Planilhas",slides:"Apresentações",doc:"Documentos",text:"Texto",zip:"Compactados",file:"Outros"};
export type Kind=keyof typeof kinds;
export function kind(f:Entry):Kind {
 if(f.folder)return "folder";
 const ext=f.name.split(".").pop()?.toLowerCase()||"";
 const groups:Partial<Record<Kind,string>>={image:"png jpg jpeg webp gif",pdf:"pdf",video:"mp4 webm",audio:"mp3 wav ogg",sheet:"xls xlsx ods",slides:"odp ppt pptx",doc:"doc docx odt rtf",text:"md txt csv json",zip:"zip 7z tar gz rar"};
 return Object.entries(groups).find(([,extensions])=>extensions.split(" ").includes(ext))?.[0] as Kind||"file";
}
export function size(n:number){
 const unit=Math.min(4,Math.floor(Math.log(Math.max(1,n))/Math.log(1024)));
 return (n/1024**unit).toLocaleString("pt-BR",{maximumFractionDigits:1})+" "+["B","KB","MB","GB","TB"][unit];
}
export function when(date:string){return new Date(date).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}
export function trail(f:Entry|undefined, map:Map<string,Entry>){
 const result:Entry[]=[];
 while(f && result.length<=map.size){result.unshift(f);f=map.get(f.parent)}
 return result;
}
export function download(f:Entry){return f.folder?archive([f.key]):"/api/drive/download/"+f.key}
export function archive(ids:string[]){return "/api/drive/archive?ids="+ids.join(",")}
export async function api<T=unknown>(path="",body?:object,signal?:AbortSignal):Promise<T>{
 const res=await fetch("/api/drive"+path,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal}:{cache:"no-store",signal});
 const data=await res.json().catch(()=>null);
 if(!res.ok||!data)throw new Error(data?.error||"Não foi possível acessar o Drive.");
 return data as T;
}
export function transfer(file:File,parent:string,replace:string,signal:AbortSignal,progress:(n:number)=>void){
 return (async()=>{
  if(file.size===0){
   await new Promise<void>((resolve,reject)=>{
    const xhr=new XMLHttpRequest();const data=new FormData();data.append("file",file);data.append("parent",parent);data.append("replace",replace);
    xhr.open("POST","/api/drive/upload");xhr.responseType="json";
    xhr.onload=()=>xhr.status===201?resolve():reject(new Error(xhr.response?.error||"Falha no envio."));
    xhr.onerror=()=>reject(new Error("Conexão interrompida."));
    xhr.onabort=()=>reject(new DOMException("Envio cancelado.","AbortError"));
    signal.addEventListener("abort",()=>xhr.abort(),{once:true});xhr.send(data);
   });
   return;
  }
  const session=await api<{id:string;partSize:number}>("/upload/start",{name:file.name,parent,replace,size:file.size,contentType:file.type},signal);
  try{
   const parts=Math.ceil(file.size/session.partSize);
   for(let index=0;index<parts;index++){
    const start=index*session.partSize;
    const chunk=file.slice(start,Math.min(file.size,start+session.partSize));
    let failure:unknown;
    for(let attempt=0;attempt<3;attempt++){
     try{
      await new Promise<void>((resolve,reject)=>{
       const xhr=new XMLHttpRequest();
       const abort=()=>xhr.abort();
       const cleanup=()=>signal.removeEventListener("abort",abort);
       xhr.open("PUT",`/api/drive/upload/part/${session.id}?number=${index+1}`);
       xhr.responseType="json";
       xhr.setRequestHeader("Content-Type","application/octet-stream");
       xhr.timeout=15*60*1000;
       xhr.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.floor(((start+e.loaded)/file.size)*100))};
       xhr.onload=()=>{cleanup();if(xhr.status>=200&&xhr.status<300)resolve();else reject(Object.assign(new Error(xhr.response?.error||"Falha ao enviar um bloco."),{status:xhr.status}))};
       xhr.onerror=()=>{cleanup();reject(new Error("Conexão interrompida ao enviar um bloco."))};
       xhr.ontimeout=()=>{cleanup();reject(new Error("O envio do bloco excedeu o tempo limite."))};
       xhr.onabort=()=>{cleanup();reject(new DOMException("Envio cancelado.","AbortError"))};
       signal.addEventListener("abort",abort,{once:true});
       xhr.send(chunk);
      });
      failure=undefined;
      break;
     }catch(error){
      failure=error;
      if(signal.aborted)throw error;
      const status=(error as Error&{status?:number}).status;
      if(status&&![408,425,429,500,502,503,504].includes(status))throw error;
      if(attempt<2)await new Promise(resolve=>window.setTimeout(resolve,500*2**attempt));
     }
    }
    if(failure)throw failure;
    progress(Math.floor(Math.min(file.size,start+chunk.size)/file.size*100));
   }
   await api(`/upload/complete/${session.id}`,{},signal);
  }catch(error){
   try{await fetch(`/api/drive/upload/session/${session.id}`,{method:"DELETE",keepalive:true})}catch{}
   throw error;
  }
 })();
}
