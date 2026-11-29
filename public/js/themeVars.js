// Theme variables of the player's switched-on cosmetic plugins (DESIGN §34.14).
// Applied on this page only, with element.style.setProperty — no stylesheet, so a page's CSP stays as it is.
// A value is checked again here (shared/plugins/theme.js tokenWrites) before it is written, under the role it names,
// with its -rgb channel twin. Switching a plugin off removes
// the properties it was the last to set, and the interface theme's value under it shows again. Nothing here is sent to the server or to another player.

import { tokenWrites } from '../../shared/plugins/theme.js';
import { setThemeLayer } from '../../shared/themeLayers.js';

/**
 * Write `winners` as the plugin layer of `root` (shared/themeLayers.js): above the interface theme, so a name no
 * longer set shows the selected theme or preset again, not the built-in default.
 * A missing root, or a root without a style, applies nothing and returns an empty set.
 * @param {HTMLElement | null | undefined} root
 * @param {{ name?: string, value?: string }[]} winners
 * @param {Set<string> | null | undefined} [_previous] kept for callers; the layer remembers what it wrote
 * @returns {Set<string>} the names now set
 */
export function applyThemeProperties(root, winners, _previous) {
  if (!root?.style?.setProperty || !root.style.removeProperty) return new Set();
  /** @type {Record<string, string>} */
  const props = {};
  for (const w of Array.isArray(winners) ? winners : []) {
    if (typeof w?.name !== 'string') continue;
    for (const [name, value] of tokenWrites(w.name, w.value)) props[name] = value;
  }
  return setThemeLayer(/** @type {any} */ (root), 'plugins', props);
}
