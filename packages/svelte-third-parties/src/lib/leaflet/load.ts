import type * as Leaflet from 'leaflet';

/** Leaflet 1.9 fails on the server, so nothing but this function may import it. */
export async function loadLeaflet(): Promise<typeof Leaflet> {
  const [L, icon, retinaIcon, shadow] = await Promise.all([
    import('leaflet'),
    import('leaflet/dist/images/marker-icon.png'),
    import('leaflet/dist/images/marker-icon-2x.png'),
    import('leaflet/dist/images/marker-shadow.png')
  ]);

  // Leaflet guesses the folder of these images from its CSS, which fails after a build. Pages with their own remedy
  // delete the method or set the folder.
  const { Default } = L.Icon;
  if (Object.hasOwn(Default.prototype, '_getIconUrl') && !Default.imagePath) {
    delete (Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
    Default.mergeOptions({ iconUrl: icon.default, iconRetinaUrl: retinaIcon.default, shadowUrl: shadow.default });
  }
  return L;
}
