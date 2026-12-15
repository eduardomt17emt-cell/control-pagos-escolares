export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Verde de la escuela ficticia de la demo
        brand: {
          50:"#effaf6",100:"#d8f3e8",200:"#b4e6d3",300:"#82d2b8",400:"#4db699",
          500:"#2a9a7f",600:"#1c7c67",700:"#186454",800:"#165045",900:"#14423a",950:"#0a2621",
        },
        // Amarillo (acento)
        oro: {
          50:"#fffce8",100:"#fff7c2",200:"#ffec87",300:"#ffdc43",400:"#fac903",
          500:"#e0ac00",600:"#b88400",700:"#935f04",800:"#794b0b",900:"#663e0f",
        },
        papel: "#f6f5f1",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ['"Fraunces"', "Georgia", "serif"],
        mono: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        suave: "0 1px 2px rgba(17,26,51,.04), 0 4px 16px -4px rgba(17,26,51,.08)",
        flota: "0 10px 40px -10px rgba(17,26,51,.35)",
      },
      keyframes: {
        entra: { "0%": { opacity: 0, transform: "translateY(6px)" }, "100%": { opacity: 1, transform: "none" } },
        aparece: { "0%": { opacity: 0, transform: "scale(.97)" }, "100%": { opacity: 1, transform: "none" } },
      },
      animation: {
        entra: "entra .35s ease-out backwards",
        aparece: "aparece .2s ease-out backwards",
      },
    },
  },
  plugins: [],
}
