import { asset } from '@/lib/asset';

type Props = {
  /** caminho sem extensão: gera {src}.webp e {src}-sm.webp */
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  width: number;
  height: number;
};

/** Imagem responsiva (srcset) com lazy loading e proporção reservada (sem CLS). */
export default function Img({ src: path, alt, sizes = '100vw', className, priority, width, height }: Props) {
  const src = asset(path);
  return (
    <img
      className={className}
      src={`${src}.webp`}
      srcSet={`${src}-sm.webp ${Math.round(width / 2)}w, ${src}.webp ${width}w`}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}
