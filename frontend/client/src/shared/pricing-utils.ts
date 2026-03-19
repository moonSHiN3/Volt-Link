export interface SourceRates {
  coal: number;
  solar: number;
  wind: number;
  hydro: number;
  coalPeak: number;
  solarPeak: number;
  windPeak: number;
  hydroPeak: number;
}

export interface SourceMargins {
  coal: number;
  solar: number;
  wind: number;
  hydro: number;
}

export function calculateNewPricing(config: {
  discomRates: SourceRates;
  sourceMargins: SourceMargins;
  acMultiplier: number;
  dcMultiplier: number;
  fleetDiscount: number;
}) {
  const { discomRates, sourceMargins, acMultiplier, dcMultiplier } = config;

  const coalWithMargin = discomRates.coal * (1 + sourceMargins.coal / 100);
  const solarWithMargin = discomRates.solar * (1 + sourceMargins.solar / 100);
  const windWithMargin = discomRates.wind * (1 + sourceMargins.wind / 100);
  const hydroWithMargin = discomRates.hydro * (1 + sourceMargins.hydro / 100);

  return {
    acCoal: Number((coalWithMargin * acMultiplier).toFixed(2)),
    acSolar: Number((solarWithMargin * acMultiplier).toFixed(2)),
    acWind: Number((windWithMargin * acMultiplier).toFixed(2)),
    acHydro: Number((hydroWithMargin * acMultiplier).toFixed(2)),
    dcCoal: Number((coalWithMargin * dcMultiplier).toFixed(2)),
    dcSolar: Number((solarWithMargin * dcMultiplier).toFixed(2)),
    dcWind: Number((windWithMargin * dcMultiplier).toFixed(2)),
    dcHydro: Number((hydroWithMargin * dcMultiplier).toFixed(2)),
  };
}
