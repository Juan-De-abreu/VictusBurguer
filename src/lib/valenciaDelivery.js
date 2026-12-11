export const ACTIVE_BRANCHES = Object.freeze([
  {
    id: "valencia_centro",
    name: "Central Valencia",
    city: "Valencia",
    state: "Carabobo",
    isIsland: false,
    lat: 10.18283,
    lng: -68.0033,
    maxRadiusKm: 22.0,
    baseKm: 2.0,
    baseFeeUsd: 1.5,
    perExtraKmUsd: 0.45,
  },
]);

export const VALENCIA_CENTER = Object.freeze({
  lat: 10.18283,
  lng: -68.0033,
});

const VENEZUELAN_ISLANDS = [
  {
    name: "Isla de Margarita / Coche / Cubagua (Nueva Esparta)",
    minLat: 10.72,
    maxLat: 11.2,
    minLng: -64.45,
    maxLng: -63.75,
  },
  {
    name: "Archipiélago Los Roques",
    minLat: 11.7,
    maxLat: 12.0,
    minLng: -66.95,
    maxLng: -66.55,
  },
  {
    name: "Isla La Tortuga",
    minLat: 10.88,
    maxLat: 11.02,
    minLng: -65.45,
    maxLng: -65.18,
  },
  {
    name: "Isla La Orchila",
    minLat: 11.75,
    maxLat: 11.86,
    minLng: -66.25,
    maxLng: -66.08,
  },
  {
    name: "Isla de Aves",
    minLat: 15.64,
    maxLat: 15.7,
    minLng: -63.65,
    maxLng: -63.6,
  },
];

const toRad = (deg) => (Number(deg) * Math.PI) / 180;

export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const nLat1 = Number(lat1);
  const nLng1 = Number(lng1);
  const nLat2 = Number(lat2);
  const nLng2 = Number(lng2);

  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLng1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLng2)
  ) {
    return null;
  }

  const R = 6371;
  const dLat = toRad(nLat2 - nLat1);
  const dLng = toRad(nLng2 - nLng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) *
      Math.cos(toRad(nLat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return R * c;
};

const detectVenezuelanIsland = (lat, lng) => {
  const found = VENEZUELAN_ISLANDS.find(
    (island) =>
      lat >= island.minLat &&
      lat <= island.maxLat &&
      lng >= island.minLng &&
      lng <= island.maxLng
  );
  return found ? found.name : null;
};

const isInsideVenezuelaBounds = (lat, lng) =>
  lat >= 0.6 && lat <= 12.3 && lng >= -73.4 && lng <= -59.7;

export const calculateValenciaDelivery = (
  lat,
  lng,
  currency = "USD",
  exchangeRate = 38.5
) => {
  const normalizedCurrency =
    String(currency || "USD").toUpperCase() === "VES" ? "VES" : "USD";
  const rate = Number(exchangeRate) > 0 ? Number(exchangeRate) : 38.5;

  const nLat = Number(lat);
  const nLng = Number(lng);

  if (!lat || !lng || !Number.isFinite(nLat) || !Number.isFinite(nLng)) {
    return {
      available: false,
      reason: null,
      branchId: null,
      branchName: null,
      distanceKm: null,
      deliveryFee: 0,
      deliveryFeeUsd: 0,
      currency: normalizedCurrency,
    };
  }

  if (!isInsideVenezuelaBounds(nLat, nLng)) {
    return {
      available: false,
      reason: "La ubicación seleccionada está fuera de Venezuela.",
      branchId: null,
      branchName: null,
      distanceKm: null,
      deliveryFee: 0,
      deliveryFeeUsd: 0,
      currency: normalizedCurrency,
    };
  }

  const islandName = detectVenezuelanIsland(nLat, nLng);

  let nearestBranch = null;
  let nearestStraightKm = Infinity;

  for (const branch of ACTIVE_BRANCHES) {
    if (islandName && !branch.isIsland) continue;
    if (!islandName && branch.isIsland) continue;

    const km = haversineKm(branch.lat, branch.lng, nLat, nLng);
    if (km !== null && km < nearestStraightKm) {
      nearestStraightKm = km;
      nearestBranch = branch;
    }
  }

  if (!nearestBranch) {
    return {
      available: false,
      reason: islandName
        ? `Aún no tenemos una central activa en ${islandName}.`
        : "No hay centrales activas para esta ubicación.",
      branchId: null,
      branchName: null,
      distanceKm: null,
      deliveryFee: 0,
      deliveryFeeUsd: 0,
      currency: normalizedCurrency,
    };
  }

  const roadDistanceKm = Number((nearestStraightKm * 1.28).toFixed(2));

  if (roadDistanceKm > nearestBranch.maxRadiusKm) {
    return {
      available: false,
      reason: `La dirección está a ${roadDistanceKm} km de ${nearestBranch.name} (máximo ${nearestBranch.maxRadiusKm} km).`,
      branchId: nearestBranch.id,
      branchName: nearestBranch.name,
      distanceKm: roadDistanceKm,
      deliveryFee: 0,
      deliveryFeeUsd: 0,
      currency: normalizedCurrency,
    };
  }

  const extraKm = Math.max(0, roadDistanceKm - nearestBranch.baseKm);
  const rawUsd =
    nearestBranch.baseFeeUsd + extraKm * nearestBranch.perExtraKmUsd;
  const feeUsd = Number((Math.ceil(rawUsd * 4) / 4).toFixed(2));
  const fee =
    normalizedCurrency === "VES"
      ? Number((feeUsd * rate).toFixed(2))
      : feeUsd;

  return {
    available: true,
    reason: null,
    branchId: nearestBranch.id,
    branchName: nearestBranch.name,
    distanceKm: roadDistanceKm,
    deliveryFee: fee,
    deliveryFeeUsd: feeUsd,
    currency: normalizedCurrency,
  };
};