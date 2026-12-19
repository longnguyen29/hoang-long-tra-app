export const topics = ["Khách hàng", "Đơn hàng", "Nhà cung cấp", "Sản xuất", "Giao nhận", "Tài chính", "Kiến thức", "Cá nhân", "Khác"];

export function digestOf(input) {
  if (!input || typeof input.summary !== "string" || !input.summary.trim()) throw Error("Invalid summary");
  const list = key => Array.isArray(input[key]) ? input[key].filter(v => typeof v === "string" && v.trim()) : [];
  const tags = topics.filter(t => list("tags").includes(t));
  return { summary: input.summary.trim(), tags: tags.length ? tags : ["Khác"],
    decisions: list("decisions"), check: list("check"),
    tasks: list("tasks").map(text => ({ text, done: false })) };
}

export function matches(row, query, topic, pending) {
  const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d");
  const d = row.digest;
  const haystack = fold([row.contact,row.source,row.transcript,d.summary,...d.tags,...d.decisions,...d.check,...d.tasks.map(t => t.text)].join(" "));
  return (!topic || d.tags.includes(topic)) && (!pending || d.tasks.some(t => !t.done))
    && fold(query).trim().split(/\s+/).every(word => haystack.includes(word));
}

// Mono PCM, 16 kHz. Each 90-second upload stays below 3 MB.
export function wav(samples) {
  const data = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const label = (at, s) => [...s].forEach((c,i) => data.setUint8(at+i,c.charCodeAt(0)));
  const u32 = (at,n) => data.setUint32(at,n,true);
  const u16 = (at,n) => data.setUint16(at,n,true);
  label(0,"RIFF"); u32(4,data.byteLength-8); label(8,"WAVEfmt "); u32(16,16);
  u16(20,1); u16(22,1); u32(24,16000); u32(28,32000); u16(32,2); u16(34,16);
  label(36,"data"); u32(40,data.byteLength-44);
  samples.forEach((v,i) => data.setInt16(44+i*2,Math.round(Math.min(1,Math.max(-1,v))*32767),true));
  return new Blob([data.buffer],{type:"audio/wav"});
}
