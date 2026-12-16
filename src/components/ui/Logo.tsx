import KotaLogo from './KotaLogo';

/** Assinatura da marca usada no header e no rodapé. */
export default function Logo({ className, variant = 'horizontal' }: { className?: string; variant?: 'stacked' | 'horizontal' | 'symbol' }) {
  return <KotaLogo variant={variant} className={['logo', `logo--${variant}`, className].filter(Boolean).join(' ')} />;
}
