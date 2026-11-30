import type { Coordinates } from "@travel/types";

/** OpenStreetMap embed: no API key, no tracking scripts on our page. */
export function MapEmbed({ coordinates, label, zoom = 0.02 }: { coordinates: Coordinates; label: string; zoom?: number }) {
  const { lat, lng } = coordinates;
  const bbox = [lng - zoom, lat - zoom * 0.6, lng + zoom, lat + zoom * 0.6].join(",");
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <iframe title={`Map of ${label}`} src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`} className="h-72 w-full" loading="lazy" />
      <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`} target="_blank" rel="noreferrer" className="block border-t border-line px-4 py-2.5 text-sm font-semibold text-brand hover:underline">Open larger map</a>
    </div>
  );
}
