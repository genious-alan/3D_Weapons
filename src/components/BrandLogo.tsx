import { Box } from 'lucide-react';

/* ---------------------------------------------------------------
   Logo fixe « 3D weapons » conforme à la charte graphique.
   --------------------------------------------------------------- */

interface BrandLogoProps {
  /** Force le texte « weapons » en blanc (ex. sur le pied de page noir). */
  forceLightText?: boolean;
  size?: 'sm' | 'md';
}

export function BrandLogo({ forceLightText = false, size = 'md' }: BrandLogoProps) {
  const textSize = size === 'sm' ? 'text-lg' : 'text-2xl';
  const iconSize = size === 'sm' ? 'size-4' : 'size-5';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <Box className={`${iconSize} shrink-0 text-accent`} strokeWidth={1.75} aria-hidden />
      <span className={`inline-flex items-baseline gap-1 ${textSize} leading-none`}>
        <span className="font-sans font-bold tracking-tight text-accent">3D</span>
        <span
          className={`font-serif font-semibold tracking-wide ${
            forceLightText ? 'text-[#FAFAFA]' : 'text-ink'
          }`}
        >
          weapons
        </span>
      </span>
    </span>
  );
}
