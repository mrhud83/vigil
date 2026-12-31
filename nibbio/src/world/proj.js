// Local metric projection (docs/CONTRACT.md). Identical maths to tools/geo/proj.py: x = east, z = SOUTH, metres.
const A = 6378137.0, F = 1 / 298.257223563, E2 = F * (2 - F), RAD = Math.PI / 180;
export const CITIES = {
  florence: { lat: 43.7731, lon: 11.2560, core: [11.235, 43.757, 11.275, 43.785] },
  rome: { lat: 41.8986, lon: 12.4769, core: [12.445, 41.882, 12.500, 41.912] },
  venice: { lat: 45.4341, lon: 12.3388, core: [12.315, 45.425, 12.365, 45.448] },
};
export function createProj(city) {
  const c = CITIES[city]; if (!c) throw new Error('unknown city ' + city);
  const s = Math.sin(c.lat * RAD), w = 1 - E2 * s * s, N = A / Math.sqrt(w), M = A * (1 - E2) / Math.pow(w, 1.5);
  const kx = RAD * Math.cos(c.lat * RAD) * N, kz = RAD * M;
  return {
    city, lat0: c.lat, lon0: c.lon, kx, kz, core: c.core,
    fwd: (lon, lat) => ({ x: (lon - c.lon) * kx, z: -(lat - c.lat) * kz }),
    inv: (x, z) => ({ lon: c.lon + x / kx, lat: c.lat - z / kz }),
    coreXZ: () => [(c.core[0] - c.lon) * kx, -(c.core[3] - c.lat) * kz, (c.core[2] - c.lon) * kx, -(c.core[1] - c.lat) * kz], // xmin zmin xmax zmax
  };
}
