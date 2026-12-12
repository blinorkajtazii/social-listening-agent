/** Shared Tailwind class strings, so buttons look the same everywhere. */
const base =
  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50";

export const buttonPrimary = `${base} bg-indigo-600 text-white hover:bg-indigo-700`;
export const buttonSecondary = `${base} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
export const buttonLink = "text-sm font-medium text-indigo-700 underline-offset-2 hover:underline";
