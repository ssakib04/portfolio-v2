import { shareImage, SHARE_SIZE } from "@/lib/share-image";

export const alt = "Kaji Sadman Sakib — Curiosity into creation.";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage({ eyebrow: "Portfolio", title: "Curiosity into creation." });
}
