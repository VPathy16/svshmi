import '../../builder/assets.js';

export const BUNDLED_ASSETS: Record<string, string> =
  (typeof window !== 'undefined' && window.GB_ASSETS) || {};
