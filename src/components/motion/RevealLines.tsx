import { createElement, type ReactNode } from 'react';

type Props = {
  lines: readonly string[];
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  className?: string;
  /** atraso inicial em ms */
  delay?: number;
  children?: ReactNode;
  id?: string;
};

/**
 * Título com quebras de linha projetadas e revelação por máscara, linha a linha.
 * As linhas vêm do conteúdo (não de quebra automática) para manter o desenho tipográfico.
 */
export default function RevealLines({ lines, as = 'h2', className, delay = 0, id }: Props) {
  return createElement(
    as,
    { className: ['reveal-lines', className].filter(Boolean).join(' '), 'data-reveal': '', id, style: { '--d': `${delay}ms` } as React.CSSProperties },
    lines.map((l, i) => (
      <span className="line" key={i}>
        <span className="line__inner" style={{ '--i': i } as React.CSSProperties}>
          {l}
        </span>
        {i < lines.length - 1 ? ' ' : null}
      </span>
    )),
  );
}
