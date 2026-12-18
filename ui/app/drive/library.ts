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
export async function api(path="",body?:object){
 const res=await fetch("/api/drive"+path,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
 const data=await res.json().catch(()=>null);
 if(!res.ok||!data)throw new Error(data?.error||"Não foi possível acessar o Drive.");
 return data;
}
export function transfer(file:File,parent:string,replace:string,signal:AbortSignal,progress:(n:number)=>void){
 return new Promise<void>((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  const data=new FormData();
  data.append("file",file);data.append("parent",parent);data.append("replace",replace);
  xhr.open("POST","/api/drive/upload");
  xhr.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.round(e.loaded*100/e.total))};
  xhr.responseType="json";
  xhr.onload=()=>xhr.status===201?resolve():reject(new Error(xhr.response?.error||"Falha no envio."));
  xhr.onerror=()=>reject(new Error("Conexão interrompida."));
  xhr.onabort=()=>reject(new Error("Envio cancelado."));
  signal.addEventListener("abort",()=>xhr.abort(),{once:true});
  xhr.send(data);
 });
}
