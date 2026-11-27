import Script from "next/script";

const PALETTE_BOOT = `try{var p=localStorage.getItem("saas-palette");if(p==="forest"||p==="ocean"||p==="zinc")document.documentElement.dataset.palette=p}catch(e){}`;

export function PaletteScript() {
  return (
    <Script id="saas-palette" strategy="beforeInteractive">
      {PALETTE_BOOT}
    </Script>
  );
}
