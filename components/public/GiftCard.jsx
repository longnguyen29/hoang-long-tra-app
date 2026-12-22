"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Mail, X } from "lucide-react";
import { GIFT_STORIES } from "@/lib/gift-stories";
import styles from "./GiftExperience.module.css";

// Keep the preview and the downloaded card identical, including wrapped Vietnamese text.
function wrap(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width <= width) { line = next; continue; }
      if (line) lines.push(line);
      line = "";
      for (const letter of word) {
        if (ctx.measureText(line + letter).width > width) { lines.push(line); line = ""; }
        line += letter;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawCard(canvas, color, message, sender) {
  const ctx = canvas.getContext("2d");
  const gold = "#e5bc78";
  const cream = "#fff4db";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(825, 1120, 114, 0, 2 * Math.PI);
  ctx.fill();
  // Overlapping tea hills in engraved contour lines.
  for (const [start, crest, end] of [[1120, 1410, 1000], [1240, 905, 1350], [1410, 1320, 1120]]) {
    for (let n = 0; n < 38; n++) {
      ctx.beginPath();
      ctx.moveTo(0, start + n * 10);
      ctx.bezierCurveTo(470, crest + n * 14, 750, end + n * 7, 1200, end + n * 12);
      ctx.strokeStyle = n ? "#e5bc7866" : gold;
      ctx.lineWidth = n ? 1.5 : 3;
      ctx.stroke();
      if (!n) {
        ctx.lineTo(1200, 1500);
        ctx.lineTo(0, 1500);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(45, 45, 1110, 1410);
  ctx.textAlign = "center";
  ctx.fillStyle = gold;
  ctx.font = '600 30px "Inter Tight", sans-serif';
  ctx.fillText("T R À   H O À N G   L O N G", 600, 157);
  ctx.fillRect(529, 212, 142, 2);
  let lines;
  let size = 76;
  do {
    ctx.font = '500 ' + size + 'px Newsreader, Georgia, serif';
    lines = wrap(ctx, message, 932);
    if (lines.length * size * 1.34 <= 575) break;
    size -= 2;
  } while (size >= 28);
  if (lines.length * size * 1.34 > 575) return false;
  ctx.fillStyle = cream;
  const first = (sender ? 565 : 610) - (lines.length - 1) * size * .67;
  lines.forEach((line, i) => ctx.fillText(line, 600, first + i * size * 1.34));
  if (sender) {
    ctx.font = '500 42px "Inter Tight", sans-serif';
    ctx.fillStyle = gold;
    ctx.fillText(sender, 600, 955, 935);
  }
  return true;
}

export default function GiftCard({ box, lang, trigger }) {
  const vi = lang === "vi";
  const dialog = useRef(null);
  const canvas = useRef(null);
  const [drafts, setDrafts] = useState({});
  const [open, setOpen] = useState(false);
  const [fits, setFits] = useState(true);
  const { color, [lang]: copy } = GIFT_STORIES[box.id];
  const key = box.id + "-" + lang;
  const { message = copy.wish, sender = "" } = drafts[key] || {};
  function edit(fields) {
    setDrafts(previous => ({ ...previous, [key]: { ...previous[key], ...fields } }));
  }
  const title = vi ? "Viết thiệp tặng" : "Write a card";

  useEffect(() => {
    if (!open) return;
    const paint = () => setFits(drawCard(canvas.current, color, message.trim(), sender.trim()));
    paint();
    let active = true;
    document.fonts.ready.then(() => { if (active) paint(); });
    return () => { active = false; };
  }, [open, color, message, sender]);

  function save() {
    const link = document.createElement("a");
    link.download = `Hoang-Long-${box.id}.png`;
    link.href = canvas.current.toDataURL("image/png");
    link.click();
  }

  return <>
    <button ref={trigger} type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current.showModal(); }}>
      <Mail size={18} aria-hidden="true"/>{title}
    </button>
    <dialog ref={dialog} aria-label={title} className={styles.dialog} onClose={() => setOpen(false)}>
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label={vi ? "Đóng thiệp" : "Close card"} onClick={() => dialog.current.close()}><X/></button>
      </header>
      {open && <div className={styles.editor}>
        <canvas ref={canvas} width="1200" height="1500" aria-label={vi ? "Bản xem trước thiệp" : "Card preview"}/>
        <div>
          <p>{vi ? "Thiệp điện tử để bạn tải về và tự gửi. Lời chúc chỉ ở trên thiết bị này, không in kèm hộp." : "Download a digital card to send yourself. Your note stays on this device. No printed card is included."}</p>
          <label>{vi ? "Lời chúc" : "Message"}
            <textarea maxLength={200} rows={5} value={message} onChange={e => edit({ message: e.target.value })}/>
          </label>
          <label>{vi ? "Ký tên (tuỳ chọn)" : "Signature (optional)"}
            <input maxLength={36} value={sender} onChange={e => edit({ sender: e.target.value })}/>
          </label>
          {!fits && <p role="alert">{vi ? "Bớt dòng trống để lời chúc vừa thiệp." : "Please remove some line breaks to fit your message."}</p>}
          <button type="button" disabled={!fits || !message.trim()} onClick={save}>
            <Download size={18} aria-hidden="true"/>{vi ? "Tải thiệp PNG" : "Download PNG"}
          </button>
        </div>
      </div>}
    </dialog>
  </>;
}
