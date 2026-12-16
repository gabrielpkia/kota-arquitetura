import { placeholderMode } from '@/config/site';

/** Selo discreto de conteúdo provisório (desligue em src/config/site.ts → placeholderMode). */
export default function Provisional({ children = 'Conteúdo provisório' }: { children?: string }) {
  if (!placeholderMode) return null;
  return <span className="provisional">{children}</span>;
}
