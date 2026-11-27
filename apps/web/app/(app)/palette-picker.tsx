"use client";

import { useEffect, useState } from "react";

const PALETTES = [
  { id: "zinc", label: "Zinco" },
  { id: "forest", label: "Floresta" },
  { id: "ocean", label: "Oceano" },
] as const;

type PaletteId = (typeof PALETTES)[number]["id"];

function readPalette(): PaletteId {
  const value = document.documentElement.dataset.palette;
  if (value === "forest" || value === "ocean" || value === "zinc") return value;
  return "zinc";
}

export function PalettePicker() {
  const [palette, setPalette] = useState<PaletteId>("zinc");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPalette(readPalette());
    setMounted(true);
  }, []);

  function onChange(next: string) {
    const value: PaletteId = next === "forest" || next === "ocean" ? next : "zinc";
    document.documentElement.dataset.palette = value;
    window.localStorage.setItem("saas-palette", value);
    setPalette(value);
  }

  if (!mounted) return null;

  return (
    <label className="switcher">
      <span className="muted">Tema</span>
      <select aria-label="Tema" value={palette} onChange={(event) => onChange(event.target.value)}>
        {PALETTES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
