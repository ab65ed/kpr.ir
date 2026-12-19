"use client";

import type { RefObject } from "react";
import { Icon } from "./Icon";

/**
 * The luminous dashed drop-zone file picker shared across Upload forms.
 * Transitions to a solid KPRC emerald frame once a file is attached.
 */
export function UploadBox({
  label,
  fileName,
  inputRef,
  onChange,
}: {
  label: string;
  fileName: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (file: File | null) => void;
}) {
  const attached = Boolean(fileName);

  return (
    <div className="flex flex-col relative !h-50">
      <label
        className={`kprc-upload-box flex flex-col justify-center items-center gap-3 cursor-pointer h-full text-center${
          attached ? " kprc-upload-box--attached" : ""
        }`}
      >
        <span
          className={`kprc-service-icon-wrap ${
            attached ? "text-primary-400" : "text-primary-200"
          }`}
        >
          <Icon name={attached ? "checkCircle" : "upload"} className="w-8 h-8" />
        </span>
        <p
          className={`text-xs font-extrabold text-center ${
            attached ? "text-primary-400" : "kprc-text-muted"
          }`}
        >
          {fileName || label}
        </p>
        <input
          ref={inputRef}
          accept=".JPG,.PNG,.GIF,.SVG,.MP4,.WEBM,.MP3,.WAV,.OGG,.GLB,.GLTF,.PDF"
          alt="uploadImage"
          hidden
          type="file"
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  );
}
