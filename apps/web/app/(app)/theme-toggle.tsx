"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  const dark = (theme === "system" ? resolvedTheme : theme) === "dark";
  return (
    <button type="button" className="ghost" onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? "Claro" : "Escuro"}
    </button>
  );
}
