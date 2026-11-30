// src/data/parkingRates.js
//
// DEMO RATES. These are placeholder slabs, NOT official municipal rates.
// Replace them with the rates notified by each municipality before launch.
//
// Charge = ceil(hours / blockHours) * blockRate, capped at dailyCap.

export const VEHICLE_TYPES = [
  { id: '2-wheeler', label: '2-Wheeler' },
  { id: '4-wheeler', label: '4-Wheeler' },
];

export const PARKING_RATES = {
  kolkata: {
    '2-wheeler': { blockHours: 1, blockRate: 10, dailyCap: 60 },
    '4-wheeler': { blockHours: 1, blockRate: 20, dailyCap: 150 },
  },
  haldia: {
    '2-wheeler': { blockHours: 1, blockRate: 5, dailyCap: 30 },
    '4-wheeler': { blockHours: 1, blockRate: 15, dailyCap: 100 },
  },
  ranchi: {
    '2-wheeler': { blockHours: 1, blockRate: 10, dailyCap: 50 },
    '4-wheeler': { blockHours: 1, blockRate: 20, dailyCap: 120 },
  },
  patna: {
    '2-wheeler': { blockHours: 2, blockRate: 10, dailyCap: 40 },
    '4-wheeler': { blockHours: 2, blockRate: 25, dailyCap: 120 },
  },
};

export function getOfficialRate(municipalityId, vehicleType, hours) {
  const slab = PARKING_RATES[municipalityId]?.[vehicleType];
  if (!slab || !(hours > 0)) return null;
  const blocks = Math.ceil(hours / slab.blockHours);
  return Math.min(blocks * slab.blockRate, slab.dailyCap);
}

export function describeSlab(municipalityId, vehicleType) {
  const slab = PARKING_RATES[municipalityId]?.[vehicleType];
  if (!slab) return '';
  const unit = slab.blockHours === 1 ? 'hr' : `${slab.blockHours} hrs`;
  return `₹${slab.blockRate} per ${unit}, max ₹${slab.dailyCap}/day`;
}
