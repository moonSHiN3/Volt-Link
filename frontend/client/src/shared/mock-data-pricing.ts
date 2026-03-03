export const mockPricingData = {
  current: {
    acGrid: 9.5,
    acRenewable: 8.2,
    dcGrid: 14.0,
    dcRenewable: 12.5,
  },
};

export function calculateNewPricing(config: {
  discomRates: { grid: number; renewable: number; peakSurcharge: number };
  baseMargin: number;
  acMultiplier: number;
  dcMultiplier: number;
  reDiscount: number;
  fleetDiscount: number;
}) {
  const { discomRates, baseMargin, acMultiplier, dcMultiplier, reDiscount } = config;

  const gridWithMargin = discomRates.grid * (1 + baseMargin / 100);
  const renewableWithMargin = discomRates.renewable * (1 + baseMargin / 100);

  const acGrid = gridWithMargin * acMultiplier;
  const acRenewable = renewableWithMargin * acMultiplier * (1 - reDiscount / 100);
  const dcGrid = gridWithMargin * dcMultiplier;
  const dcRenewable = renewableWithMargin * dcMultiplier * (1 - reDiscount / 100);

  return {
    acGrid: Number(acGrid.toFixed(2)),
    acRenewable: Number(acRenewable.toFixed(2)),
    dcGrid: Number(dcGrid.toFixed(2)),
    dcRenewable: Number(dcRenewable.toFixed(2)),
  };
}
