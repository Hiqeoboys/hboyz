"""Fetch real AWS Terrarium DEM tiles for Mount Rinjani and build:
1. public/terrain/rinjani-dem.png (512x512 calibrated 8-bit grayscale heightmap)
2. src/data/rinjani-terrain.ts (metadata, 128x128 normalized elevation grid, and 5 real Rinjani pin coordinates)
"""

from __future__ import annotations

import json
import math
import os
import urllib.request
from io import BytesIO
from PIL import Image, ImageFilter

ZOOM = 13
LAT_MIN = -8.473
LAT_MAX = -8.337
LON_MIN = 116.360
LON_MAX = 116.496
PLANE_SIZE = 14.0
HEIGHT_SCALE = 3.2
GRID_SIZE = 128


def latlon_to_frac_tile(lat: float, lon: float, zoom: int) -> tuple[float, float]:
    n = 2 ** zoom
    x = (lon + 180.0) / 360.0 * n
    lat_rad = math.radians(lat)
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return x, y


def decode_terrarium_rgb(r: int, g: int, b: int) -> float:
    return (r * 256.0 + g + b / 256.0) - 32768.0


def fetch_tile(z: int, x: int, y: int) -> Image.Image:
    url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    req = urllib.request.Request(url, headers={"User-Agent": "HiqeoTerrainBuilder/2.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return Image.open(BytesIO(resp.read())).convert("RGB")


def ridged_multifractal_fallback(u: float, v: float) -> float:
    """Deterministic fallback generator with caldera and ridges if offline."""
    cx, cy = (u - 0.5) * 2.0, (v - 0.5) * 2.0
    r = math.hypot(cx * 1.15, cy * 1.05)
    rim = math.exp(-((r - 0.34) ** 2) / 0.032) * 0.85
    caldera_bowl = -0.42 * math.exp(-(r ** 2) / 0.055)
    barujari = 0.35 * math.exp(-((cx + 0.05) ** 2 + (cy - 0.03) ** 2) / 0.006)
    summit = 0.52 * math.exp(-((cx - 0.28) ** 2 + (cy - 0.08) ** 2) / 0.018)
    ridge = 0.0
    freq = 4.2
    amp = 0.14
    for i in range(4):
        n = abs(math.sin(u * freq + math.cos(v * freq * 0.9 + i)) * math.cos(v * freq - math.sin(u * freq * 0.7)))
        ridge += (1.0 - n) ** 2 * amp
        freq *= 2.05
        amp *= 0.5
    val = 0.2 + rim + caldera_bowl + barujari + summit + ridge
    return max(0.0, min(1.0, val / 1.45))


def build_dem() -> None:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_png = os.path.join(root, "public", "terrain", "rinjani-dem.png")
    out_ts = os.path.join(root, "src", "data", "rinjani-terrain.ts")
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    os.makedirs(os.path.dirname(out_ts), exist_ok=True)

    x_min_f, y_min_f = latlon_to_frac_tile(LAT_MAX, LON_MIN, ZOOM)
    x_max_f, y_max_f = latlon_to_frac_tile(LAT_MIN, LON_MAX, ZOOM)

    tx0, tx1 = int(math.floor(x_min_f)), int(math.floor(x_max_f))
    ty0, ty1 = int(math.floor(y_min_f)), int(math.floor(y_max_f))

    source_mode = "aws-terrarium-z13"
    elevations: list[float] = []

    try:
        tile_w = 256
        mosaic_w = (tx1 - tx0 + 1) * tile_w
        mosaic_h = (ty1 - ty0 + 1) * tile_w
        mosaic = Image.new("RGB", (mosaic_w, mosaic_h))
        for ty in range(ty0, ty1 + 1):
            for tx in range(tx0, tx1 + 1):
                tile = fetch_tile(ZOOM, tx, ty)
                mosaic.paste(tile, ((tx - tx0) * tile_w, (ty - ty0) * tile_w))

        px0 = (x_min_f - tx0) * tile_w
        py0 = (y_min_f - ty0) * tile_w
        px1 = (x_max_f - tx0) * tile_w
        py1 = (y_max_f - ty0) * tile_w

        crop = mosaic.crop((px0, py0, px1, py1)).resize((512, 512), Image.Resampling.BICUBIC)
        rgb = list(crop.getdata())
        elevations = [max(0.0, decode_terrarium_rgb(r, g, b)) for (r, g, b) in rgb]
    except Exception as exc:
        print(f"Terrarium fetch failed ({exc}), using ridged multifractal fallback")
        source_mode = "ridged-multifractal-fallback"
        elevations = []
        for row in range(512):
            v = row / 511.0
            for col in range(512):
                u = col / 511.0
                elevations.append(600.0 + ridged_multifractal_fallback(u, v) * 3126.0)

    min_ele = min(elevations)
    max_ele = max(elevations)
    span = max(1.0, max_ele - min_ele)

    norm_u8 = [int(round(max(0.0, min(1.0, (e - min_ele) / span)) * 255.0)) for e in elevations]
    img = Image.new("L", (512, 512))
    img.putdata(norm_u8)
    # Very gentle blur eliminates 8-bit terrarium contour stepping artifacts while keeping sharp rims
    img = img.filter(ImageFilter.GaussianBlur(radius=0.85))
    img.save(out_png, format="PNG", optimize=True)

    # Read back smoothed 512x512 values and build 128x128 normalized integer grid (0..1000)
    smoothed = list(img.getdata())
    grid_img = img.resize((GRID_SIZE, GRID_SIZE), Image.Resampling.BILINEAR)
    grid_vals = [int(round((px / 255.0) * 1000.0)) for px in grid_img.getdata()]

    def latlon_to_xz(lat: float, lon: float) -> tuple[float, float]:
        u = (lon - LON_MIN) / (LON_MAX - LON_MIN)
        v = (LAT_MAX - lat) / (LAT_MAX - LAT_MIN)
        x = (u - 0.5) * PLANE_SIZE
        z = (v - 0.5) * PLANE_SIZE
        return round(x, 4), round(z, 4)

    def sample_ele_m(x: float, z: float) -> int:
        u = max(0.0, min(1.0, (x / PLANE_SIZE) + 0.5))
        v = max(0.0, min(1.0, (z / PLANE_SIZE) + 0.5))
        col = min(511, max(0, int(round(u * 511))))
        row = min(511, max(0, int(round(v * 511))))
        val = smoothed[row * 512 + col] / 255.0
        return int(round(min_ele + val * span))

    raw_pins = [
        ("01", "Peta Offline & 3D Terrain", -8.388052, 116.442749),
        ("02", "Cuaca Rute Per Pos", -8.411681, 116.458116),
        ("03", "Estimasi & Logistik", -8.375609, 116.457930),
        ("04", "Tracking & Backtracking", -8.407500, 116.418500),
        ("05", "SOS Hybrid 5 km & 112", -8.427000, 116.404000),
    ]

    pin_coords = []
    for pid, label, lat, lon in raw_pins:
        x, z = latlon_to_xz(lat, lon)
        ele = sample_ele_m(x, z)
        r = math.hypot(x, z)
        pin_coords.append({
            "id": pid,
            "label": label,
            "lat": lat,
            "lon": lon,
            "x": x,
            "z": z,
            "elevationM": ele,
            "radiusFromCenter": round(r, 3),
        })

    ts_content = f"""// Auto-generated by scripts/fetch-rinjani-dem.py ({source_mode})
export interface RinjaniDemPinAnchor {{
  id: string;
  label: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
  elevationM: number;
  radiusFromCenter: number;
}}

export const RINJANI_DEM_META = {{
  source: {json.dumps(source_mode)},
  minElevationM: {round(min_ele, 1)},
  maxElevationM: {round(max_ele, 1)},
  planeSize: {PLANE_SIZE},
  heightScale: {HEIGHT_SCALE},
  gridSize: {GRID_SIZE},
  bounds: {{
    latMin: {LAT_MIN},
    latMax: {LAT_MAX},
    lonMin: {LON_MIN},
    lonMax: {LON_MAX},
  }},
}} as const;

export const RINJANI_PIN_ANCHORS: readonly RinjaniDemPinAnchor[] = {json.dumps(pin_coords, indent=2)};

// 128x128 normalized elevation samples (0..1000) matching /terrain/rinjani-dem.png row-major (North->South, West->East)
export const RINJANI_GRID_128: readonly number[] = {json.dumps(grid_vals)};
"""
    with open(out_ts, "w", encoding="utf-8") as f:
        f.write(ts_content)

    png_kb = round(os.path.getsize(out_png) / 1024.0, 1)
    print(f"DEM built ({source_mode}): {out_png} ({png_kb} KB), ele={min_ele:.1f}..{max_ele:.1f}m")
    for p in pin_coords:
        print(f"  Pin {p['id']} ({p['label']}): xz=({p['x']}, {p['z']}), r={p['radiusFromCenter']}, ele={p['elevationM']}m")


if __name__ == "__main__":
    build_dem()
