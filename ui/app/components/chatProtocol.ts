export type ChatMessage = {
  id: string; sender: string; text: string; ts: number; self?: boolean; reply?: string;
};
export const maxLength = 2000;
const uuid = /^[a-f0-9-]{36}$/i;
export function decodeChat(data: Uint8Array, sender: string): ChatMessage | null {
  if (!data.length || data.length > 14000) return null;
  try {
    const packet = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(data));
    if (typeof packet?.t !== "string" || !packet.t.trim() || packet.t.length > maxLength) return null;
    const id = typeof packet.id === "string" && uuid.test(packet.id) ? packet.id : crypto.randomUUID();
    const reply = typeof packet.reply === "string" && uuid.test(packet.reply) ? packet.reply : undefined;
    return {id, reply, text:packet.t.trim(), sender:sender.slice(0,80), ts:Date.now()};
  } catch { return null; }
}
export function appendChat(list: ChatMessage[], message: ChatMessage) {
  if (list.some(m => m.id === message.id)) return list;
  return [...list.slice(-499), message];
}
