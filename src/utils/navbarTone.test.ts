import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveActiveSectionHref,
  resolveNavbarSurfaceTone,
} from './navbarTone';

test('resolveNavbarSurfaceTone selects light ink on gray studio and obsidian dark scenes', () => {
  assert.equal(
    resolveNavbarSurfaceTone({
      heroWhiteBloom: false,
      phosphorBrightFlash: false,
      satinadeLightActive: false,
    }),
    'light'
  );
});

test('resolveNavbarSurfaceTone switches to dark ink on white bloom, strobe flash, or Silk Room', () => {
  assert.equal(
    resolveNavbarSurfaceTone({
      heroWhiteBloom: true,
      phosphorBrightFlash: false,
      satinadeLightActive: false,
    }),
    'dark'
  );
  assert.equal(
    resolveNavbarSurfaceTone({
      heroWhiteBloom: false,
      phosphorBrightFlash: true,
      satinadeLightActive: false,
    }),
    'dark'
  );
  assert.equal(
    resolveNavbarSurfaceTone({
      heroWhiteBloom: false,
      phosphorBrightFlash: false,
      satinadeLightActive: false,
      paperSurfaceActive: true,
    }),
    'dark'
  );
  assert.equal(
    resolveNavbarSurfaceTone({
      heroWhiteBloom: false,
      phosphorBrightFlash: false,
      satinadeLightActive: true,
    }),
    'dark'
  );
});

test('resolveActiveSectionHref tracks top Showcase, About, and Projects thresholds', () => {
  const args = {
    viewportHeight: 900,
    phosphorTop: 2500,
    projectsTop: 7200,
  };
  assert.equal(resolveActiveSectionHref({ ...args, scrollY: 0 }), '#top');
  assert.equal(resolveActiveSectionHref({ ...args, scrollY: 2200 }), '#phosphor-statement');
  assert.equal(resolveActiveSectionHref({ ...args, scrollY: 6900 }), '#world-portal');
});

