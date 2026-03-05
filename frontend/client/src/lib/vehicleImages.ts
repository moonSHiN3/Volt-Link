const EV_IMAGES: Record<string, string[]> = {
  "long-range": [
    "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900&q=80",
    "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=900&q=80",
    "https://images.unsplash.com/photo-1617704548623-340376564e68?w=900&q=80",
  ],
  "standard": [
    "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=900&q=80",
    "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=900&q=80",
    "https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900&q=80",
  ],
  "compact": [
    "https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=900&q=80",
    "https://images.unsplash.com/photo-1504222490345-c075b6008014?w=900&q=80",
    "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=900&q=80",
  ],
};

const FALLBACK_IMAGES = [
  ...EV_IMAGES["standard"],
  ...EV_IMAGES["long-range"],
  ...EV_IMAGES["compact"],
];

function numericHash(id: unknown): number {
  const str = String(id ?? "");
  return Math.abs(str.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)) >>> 0;
}

export function getVehicleImageUrl(
  vehicleId: string,
  vehicleType?: string,
  uploadedImageUrl?: string | null
): string {
  if (uploadedImageUrl) return uploadedImageUrl;
  const pool = (vehicleType && EV_IMAGES[vehicleType]) ?? FALLBACK_IMAGES;
  return pool[numericHash(vehicleId) % pool.length];
}
