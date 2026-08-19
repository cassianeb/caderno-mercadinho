export default function Logo({ size = 48 }) {
  return (
    <img
      src="/icons/mark-v2.png"
      alt="Mercadinho da Granja"
      width={size}
      height={size}
      style={{ borderRadius: 14, display: "block", margin: "0 auto" }}
    />
  );
}
