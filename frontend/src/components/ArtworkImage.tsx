import { useState } from "react";

interface Props {
  src?: string;
  title: string;
}

export default function ArtworkImage({ src, title }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return null;

  return <img className="artwork-image" src={src} alt={`${title} album artwork`} onError={() => setFailedSrc(src)} />;
}
