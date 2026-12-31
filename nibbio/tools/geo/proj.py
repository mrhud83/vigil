"""Local metric projection (docs/CONTRACT.md): equirectangular on the WGS84 ellipsoid at the city origin.
x = east, z = SOUTH, metres.  x = (lon-lon0)*cos(lat0)*N,  z = -(lat-lat0)*M.   Same maths as src/world/proj.js."""
import math
A = 6378137.0
F = 1 / 298.257223563
E2 = F * (2 - F)
CITIES = {
    'florence': dict(lat=43.7731, lon=11.2560, core=(11.235, 43.757, 11.275, 43.785)),
    'rome': dict(lat=41.8986, lon=12.4769, core=(12.445, 41.882, 12.500, 41.912)),
    'venice': dict(lat=45.4341, lon=12.3388, core=(12.315, 45.425, 12.365, 45.448)),
}


class Proj:
    def __init__(self, city):
        c = CITIES[city]
        self.city, self.lat0, self.lon0, self.core = city, c['lat'], c['lon'], c['core']
        s = math.sin(math.radians(self.lat0))
        w = 1 - E2 * s * s
        self.N = A / math.sqrt(w)
        self.M = A * (1 - E2) / w ** 1.5
        self.kx = math.radians(1) * math.cos(math.radians(self.lat0)) * self.N   # metres per degree of longitude
        self.kz = math.radians(1) * self.M                                       # metres per degree of latitude

    def fwd(self, lon, lat):
        """lon, lat in degrees (scalars or arrays) -> x, z"""
        return (lon - self.lon0) * self.kx, -(lat - self.lat0) * self.kz

    def inv(self, x, z):
        """x, z -> lon, lat"""
        return self.lon0 + x / self.kx, self.lat0 - z / self.kz

    def core_xz(self):
        """xmin, zmin, xmax, zmax of the core box (zmin = north edge)"""
        w, s, e, n = self.core
        x0, z1 = self.fwd(w, s)
        x1, z0 = self.fwd(e, n)
        return x0, z0, x1, z1


if __name__ == '__main__':
    for c in CITIES:
        p = Proj(c)
        print(c, 'kx %.4f kz %.4f core' % (p.kx, p.kz), [round(v, 2) for v in p.core_xz()])
