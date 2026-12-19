"use client";

import { useState } from "react";
import { Icon } from "./Icon";

/**
 * The original site embeds a Neshan OpenLayers map. Neshan requires a
 * service key that is not exposed publicly, so we render the same framed,
 * interactive map shell using OpenStreetMap tiles and keep the exact overlay
 * controls (zoom + / zoom - / open in maps).
 */
export function MapBox({
  location,
  className,
  geoLabel,
}: {
  location: string;
  className?: string;
  geoLabel?: string;
}) {
  const [latRaw, lngRaw] = (location ?? "").split(",");
  const lat = Number.parseFloat(latRaw);
  const lng = Number.parseFloat(lngRaw);
  const validCoords =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;
  const [zoom, setZoom] = useState(0.02);

  if (!validCoords) {
    return (
      <div className={`relative h-full z-1 flex items-center justify-center rounded-2xl bg-gray-100 text-sm text-gray-500 p-8 ${className ?? ""}`}>
        موقعیت جغرافیایی ثبت نشده است.
      </div>
    );
  }

  const bbox = `${(lng - zoom).toFixed(5)},${(lat - zoom / 2).toFixed(5)},${(
    lng + zoom
  ).toFixed(5)},${(lat + zoom / 2).toFixed(5)}`;

  return (
    <div className={`relative h-full z-1 ${className ?? ""}`}>
      <div className="map pos-relative o-hidden h-100" style={{ fontSize: "1rem" }}>
        <iframe
          title="نقشه موقعیت پتروپالایش کنگان"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
          className="ol-viewport w-full h-full"
          style={{ border: 0 }}
          loading="lazy"
        />
      </div>
      <div className="absolute left-1/50 top-1/40 flex flex-col rounded-2xl gap-1 items-center select-none text-primary-500 children:bg-primary children:w-8 children:h-8 children:p-1 children:flex children:justify-center children:items-center children:rounded-2xl children:cursor-pointer z-[999999]">
        <Icon
          name="plusCircle"
          className="icon text-2xl"
          onClick={() => setZoom((z) => Math.max(0.002, z / 1.6))}
        />
        <Icon
          name="minusCircle"
          className="icon text-2xl"
          onClick={() => setZoom((z) => Math.min(2, z * 1.6))}
        />
        <a href={`geo:${lat},${lng}`} aria-label={geoLabel ?? "باز کردن موقعیت روی نقشه"} rel="noopener noreferrer">
          <Icon name="pin" className="icon text-2xl" />
        </a>
      </div>
    </div>
  );
}
