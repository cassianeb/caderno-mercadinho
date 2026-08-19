export function formatarData(timestamp) {
  if (!timestamp?.toDate) return "";
  return timestamp.toDate().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function comprimirImagem(arquivo, larguraMax = 900, qualidade = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const leitor = new FileReader();
    leitor.onload = () => { img.src = leitor.result; };
    leitor.onerror = reject;
    img.onload = () => {
      const escala = Math.min(1, larguraMax / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = img.width * escala;
      canvas.height = img.height * escala;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", qualidade));
    };
    img.onerror = reject;
    leitor.readAsDataURL(arquivo);
  });
}
