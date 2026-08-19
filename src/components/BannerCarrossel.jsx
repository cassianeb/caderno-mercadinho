import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";

export default function BannerCarrossel() {
  const [banners, setBanners] = useState([]);
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const q = query(collection(db, "banners"), orderBy("criadoEm", "desc"));
    return onSnapshot(q, (snap) => setBanners(snap.docs.map((d) => d.data())));
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setIndice((i) => (i + 1) % banners.length), 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <div className="carrossel">
      <div className="carrossel-trilho" style={{ transform: `translateX(-${indice * 100}%)` }}>
        {banners.map((b, i) => (
          <img key={i} src={b.url} alt="Promoção" className="carrossel-img" />
        ))}
      </div>
      {banners.length > 1 && (
        <div className="carrossel-pontos">
          {banners.map((_, i) => (
            <span key={i} className={i === indice ? "ponto ativo" : "ponto"} onClick={() => setIndice(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
