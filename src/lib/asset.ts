/**
 * Prefixo de publicação. Vazio na Netlify/domínio próprio.
 * No GitHub Pages (site em subpasta), o build define NEXT_PUBLIC_BASE_PATH=/nome-do-repositorio.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefixa caminhos absolutos de arquivos de /public com o BASE_PATH. */
export const asset = (path: string) => (path.startsWith('/') ? `${BASE_PATH}${path}` : path);
