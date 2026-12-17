// Applies the last theme before React loads, so the window never flashes the CSS default. Written by Base.jsx.
try {
  const saved = JSON.parse(localStorage.getItem('dokusho-theme'));
  if (saved) {
    const base = saved.mode === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : saved.mode;
    const root = document.documentElement;
    root.classList.add(base);
    root.classList.toggle('glass', !!saved.glass);
    root.style.colorScheme = base;
    for (const [k, v] of Object.entries(saved[base])) root.style.setProperty(k, v);
  }
} catch {}
