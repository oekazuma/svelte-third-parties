import type * as Leaflet from 'leaflet';

/** Leaflet 1.9 fails on the server, so nothing but this function may import it. */
export async function loadLeaflet(): Promise<typeof Leaflet> {
  const [L, icon, retinaIcon, shadow] = await Promise.all([
    import('leaflet'),
    import('leaflet/dist/images/marker-icon.png'),
    import('leaflet/dist/images/marker-icon-2x.png'),
    import('leaflet/dist/images/marker-shadow.png')
  ]);

  // Leaflet guesses the folder of these images from its CSS, which fails after a build. What the page has set comes
  // first: a folder, own images, or the usual remedy, which deletes the method.
  const { Default } = L.Icon;
  if (Object.hasOwn(Default.prototype, '_getIconUrl')) {
    const images: Record<string, string> = {
      'marker-icon.png': icon.default,
      'marker-icon-2x.png': retinaIcon.default,
      'marker-shadow.png': shadow.default
    };
    const { _getIconUrl: getUrl } = L.Icon.prototype as unknown as { _getIconUrl: (name: string) => string };
    Object.assign(Default.prototype, {
      _getIconUrl(this: Leaflet.Icon.Default, name: string) {
        const url = getUrl.call(this, name);
        const folder = this.options.imagePath || Default.imagePath;
        return folder ? folder + url : (images[url] ?? url);
      }
    });
  }
  return L;
}
