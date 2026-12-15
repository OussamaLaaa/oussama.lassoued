export type NavbarSurfaceTone = 'light' | 'dark';
export type NavSectionHref = '#top' | '#phosphor-statement' | '#world-portal';

/**
 * Computes whether the persistent global navbar needs dark ink (#1E1B1A)
 * over bright scenes (CRT white eye bloom, the light manifesto, or The Silk Room gallery)
 * versus crisp white ink (#ffffff) over studio gray and obsidian dark stages.
 */
export function resolveNavbarSurfaceTone(opts: {
  heroWhiteBloom: boolean;
  phosphorBrightFlash: boolean;
  satinadeLightActive: boolean;
  paperSurfaceActive?: boolean;
}): NavbarSurfaceTone {
  if (
    opts.satinadeLightActive ||
    opts.heroWhiteBloom ||
    opts.phosphorBrightFlash ||
    opts.paperSurfaceActive
  ) {
    return 'dark';
  }
  return 'light';
}

/**
 * Determines which section link in the Liquid Glass navbar should carry the active pill.
 */
export function resolveActiveSectionHref(opts: {
  scrollY: number;
  viewportHeight: number;
  phosphorTop: number | null;
  projectsTop: number | null;
}): NavSectionHref {
  const probeY = opts.scrollY + Math.max(1, opts.viewportHeight) * 0.35;
  if (opts.projectsTop !== null && probeY >= opts.projectsTop) {
    return '#world-portal';
  }
  if (opts.phosphorTop !== null && probeY >= opts.phosphorTop) {
    return '#phosphor-statement';
  }
  return '#top';
}

