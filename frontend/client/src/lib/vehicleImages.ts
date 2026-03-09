import evNexon from "@/assets/ev-nexon.png";
import evMgZs from "@/assets/ev-mg-zs.png";
import evTiago from "@/assets/ev-tiago.png";

const EV_IMAGES = [evNexon, evMgZs, evTiago];

function numericHash(id: unknown): number {
  const str = String(id ?? "");
  return Math.abs(str.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)) >>> 0;
}

export function getVehicleImageUrl(
  vehicleId: string,
  _vehicleType?: string,
  uploadedImageUrl?: string | null
): string {
  if (uploadedImageUrl) return uploadedImageUrl;
  return EV_IMAGES[numericHash(vehicleId) % EV_IMAGES.length];
}
