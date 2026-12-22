"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { GIFT_STORIES } from "@/lib/gift-stories";
import styles from "./GiftBoxes.module.css";

export default function GiftPhotos({ box, lang }) {
  const vi = lang === "vi";
  const viewer = useRef(null);
  const touch = useRef(null);
  const [index, setIndex] = useState(1);
  const photos = [
    { src: `/gifts/${box.id}.webp`, alt: box.alt[lang] },
    { src: `/gifts/${box.id}-detail.webp`, alt: box.detailAlt[lang] },
  ];

  function move(step) {
    setIndex(current => (current + step + photos.length) % photos.length);
  }

  function onSwipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return <>
    <div className={styles.photo}>
      <img src={photos[0].src} alt={photos[0].alt} fetchPriority="high"/>
      <div aria-live="polite" aria-atomic="true">
        <h1 id="gift-heading" className={styles.label}>{vi ? "Hộp quà trà" : "Tea gift boxes"}</h1>
        <h2>{box.name[lang]}</h2>
        <span>{GIFT_STORIES[box.id][lang].recipient}</span>
      </div>
      <button type="button" className={styles.morePhotos} aria-haspopup="dialog"
        onClick={() => { setIndex(1); viewer.current.showModal(); }}>
        <span><img src={photos[1].src} alt="" fetchPriority="low"/>
          {vi ? "Xem thêm ảnh" : "More photos"}
        </span>
      </button>
    </div>
    <dialog ref={viewer} className={styles.viewer} aria-label={vi ? `Ảnh hộp ${box.name.vi}` : `${box.name.en} photos`}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}>
      <header>
        <strong>{box.name[lang]}</strong>
        <button type="button" onClick={() => viewer.current.close()} aria-label={vi ? "Đóng ảnh" : "Close photos"}><X/></button>
      </header>
      <div className={styles.frame} onTouchEnd={onSwipe} onTouchCancel={() => { touch.current = null; }}
        onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onClick={event => { if (event.target === event.currentTarget) viewer.current.close(); }}>
        <img key={index} src={photos[index].src} alt={photos[index].alt}/>
      </div>
      <footer>
        <button type="button" onClick={() => move(-1)} aria-label={vi ? "Ảnh trước" : "Previous photo"}><ChevronLeft/></button>
        <span aria-live="polite" aria-atomic="true">{index + 1} / {photos.length}</span>
        <button type="button" onClick={() => move(1)} aria-label={vi ? "Ảnh sau" : "Next photo"}><ChevronRight/></button>
      </footer>
    </dialog>
  </>;
}
