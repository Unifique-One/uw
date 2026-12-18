import assert from "node:assert/strict";
import test from "node:test";
import {appendChat,decodeChat,maxLength} from "../app/components/chatProtocol.ts";
const bytes = value => new TextEncoder().encode(JSON.stringify(value));
test("Aceita clientes antigos e ignora nome enviado pelo remetente",()=>{
 const m=decodeChat(bytes({t:" Olá ",n:"Outro"}),"Ana");
 assert.equal(m.text,"Olá");assert.equal(m.sender,"Ana");
});
test("Descarta mensagens inválidas ou grandes",()=>{
 for (const data of [new Uint8Array([255]),bytes({}),bytes({t:"  "}),bytes({t:"a".repeat(maxLength+1)}),bytes({t:5})]) assert.equal(decodeChat(data,"Ana"),null);
});
test("Mantém referência, evita duplicatas e limita histórico",()=>{
 const a=decodeChat(bytes({t:"a",id:crypto.randomUUID()}),"Ana");
 const b=decodeChat(bytes({t:"b",id:crypto.randomUUID(),reply:a.id}),"Bia");
 assert.equal(b.reply,a.id);
 let list=appendChat([a],b);
 assert.equal(appendChat(list,b),list);
 for(let i=0;i<500;i++) list=appendChat(list,{...a,id:crypto.randomUUID()});
 assert.equal(list.length,500);assert(!list.includes(a));
});
