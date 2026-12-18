import { kind, type Entry } from "./library";
const paths={
 home:"M3 10 12 3l9 7v10H3zM9 20v-7h6v7",folder:"M2 7V5a1 1 0 011-1h6l3 3h9a1 1 0 011 1v11a1 1 0 01-1 1H3a1 1 0 01-1-1zM2 10h20",
 shared:"M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M13 7a4 4 0 11-8 0 4 4 0 018 0M17 4a4 4 0 010 7m1 3q4 1 4 6",
 recent:"M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 6v6l4 2",
 star:"m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
 sent:"M21 3 3 10l8 3 3 8zM11 13 21 3",
 trash:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
 storage:"M6 19a5 5 0 01-1-10 7 7 0 0114 1 4.5 4.5 0 010 9z",
 search:"M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6",
 upload:"M12 16V3M6 9l6-6 6 6M3 15v5h18v-5",download:"M12 3v13m-6-6 6 6 6-6M3 16v5h18v-5",
 plus:"M12 4v16M4 12h16",grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 list:"M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12",
 more:"M5 12h.1m6.9 0h.1m6.9 0h.1",close:"M6 6l12 12M6 18 18 6",
 refresh:"M20 10a8 8 0 10-1 7M20 4v6h-6",right:"m9 6 6 6-6 6",
 file:"M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5",image:"M3 3h18v18H3zM3 17l5-5 4 4 5-6 4 5M9 8a1 1 0 11-2 0 1 1 0 012 0",
 video:"M2 5h14v14H2zM16 10l6-4v12l-6-4",audio:"M9 17V5l11-2v12M9 17a3 3 0 11-6 0 3 3 0 016 0m11-2a3 3 0 11-6 0 3 3 0 016 0",
 sheet:"M3 4h18v16H3zM3 9h18M3 15h18M9 4v16",slides:"M3 4h18v13H3zM12 17v4m-4 0h8",
 move:"M3 18V5h6l3 3h9v10H3M8 13h8m-3-3 3 3-3 3",
 copy:"M8 8h13v13H8zM16 5V3H3v13h2",rename:"m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4",
 info:"M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 11v6m0-10v.4",
 restore:"M4 4v6h6M4 10a8 8 0 118 10m0-13v5l4 2",sort:"M7 4v16l-4-4m4 4 4-4m6 4V4l-4 4m4-4 4 4"
};
export function Icon({name,fill=false}:{name:string;fill?:boolean}){
 return <svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill={fill?"currentColor":"none"} stroke="currentColor" strokeWidth={name==="more"?3.8:1.8} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name as keyof typeof paths]||paths.file}/></svg>;
}
export function FileIcon({file}:{file:Entry}){
 const type=kind(file);
 return <span className={"drive-icon k-"+type}><Icon name={type} fill={file.folder}/></span>;
}
