// Logo de la escuela ficticia de la demo (un álamo), dibujado en vector.
// Mismas opciones que el logo original: conTexto, claro y titulo.
export default function LogoEscuela({ className = "", conTexto = true, claro = false, titulo = "Colegio Los Álamos" }) {
  const hoja  = claro ? "#4db699" : "#1c7c67";
  const hoja2 = claro ? "#82d2b8" : "#2a9a7f";
  const tronco = "#e0ac00";
  const texto = claro ? "#ffffff" : "#14423a";
  return (
    <svg viewBox={conTexto ? "0 0 418 274" : "120 6 178 200"} className={className} role="img" aria-label={titulo}>
      <rect x="201" y="140" width="16" height="62" rx="4" fill={tronco}/>
      <ellipse cx="209" cy="92"  rx="52" ry="80" fill={hoja}/>
      <ellipse cx="178" cy="118" rx="34" ry="52" fill={hoja2}/>
      <ellipse cx="240" cy="118" rx="34" ry="52" fill={hoja2}/>
      <path d="M209 30v130M209 80l-22-18M209 105l24-20M209 130l-20-16" stroke={claro ? "#0a2621" : "#effaf6"} strokeWidth="5" strokeLinecap="round" opacity=".55" fill="none"/>
      {conTexto && (
        <text x="209" y="252" textAnchor="middle" fontFamily="'Fraunces', Georgia, serif" fontWeight="700" fontSize="40" fill={texto}>
          {titulo}
        </text>
      )}
    </svg>
  );
}
