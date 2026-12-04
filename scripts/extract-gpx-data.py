"""Extract real Rinjani Sembalun GPX metrics + all 29 GPX routes from ../assets/gpx/.
Generates:
1. src/data/rinjani-gpx.ts
2. src/data/gpx-catalog.ts
"""

from __future__ import annotations

import glob
import json
import math
import os
import re
import xml.etree.ElementTree as ET

NS = {
    "g": "http://www.topografix.com/GPX/1/1",
    "gpxx": "http://www.garmin.com/xmlschemas/GpxExtensions/v3",
}


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def parse_gpx(path: str) -> dict:
    tree = ET.parse(path)
    root = tree.getroot()
    pts: list[tuple[float, float, float]] = []
    for p in root.findall(".//g:trkpt", NS):
        lat = float(p.attrib["lat"])
        lon = float(p.attrib["lon"])
        ele_el = p.find("g:ele", NS)
        ele = float(ele_el.text) if ele_el is not None and ele_el.text else 0.0
        pts.append((lat, lon, ele))
    if not pts:
        for rp in root.findall(".//g:rtept", NS):
            lat = float(rp.attrib["lat"])
            lon = float(rp.attrib["lon"])
            ele_el = rp.find("g:ele", NS)
            ele = float(ele_el.text) if ele_el is not None and ele_el.text else 0.0
            pts.append((lat, lon, ele))
            for sub in rp.findall(".//gpxx:rpt", NS):
                pts.append((float(sub.attrib["lat"]), float(sub.attrib["lon"]), ele))

    wpts: list[dict] = []
    for w in root.findall("g:wpt", NS):
        name_el = w.find("g:name", NS)
        ele_el = w.find("g:ele", NS)
        wpts.append({
            "name": name_el.text.strip() if name_el is not None and name_el.text else "Pos",
            "lat": float(w.attrib["lat"]),
            "lon": float(w.attrib["lon"]),
            "eleM": round(float(ele_el.text)) if ele_el is not None and ele_el.text else 0,
        })

    dist_m = 0.0
    gain_m = 0.0
    loss_m = 0.0
    cum_dists = [0.0]
    for i in range(len(pts) - 1):
        d = haversine_m(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
        dist_m += d
        cum_dists.append(dist_m)
        de = pts[i + 1][2] - pts[i][2]
        if de > 0:
            gain_m += de
        else:
            loss_m += -de

    eles = [p[2] for p in pts] if pts else [0.0]
    wpt_eles = [w["eleM"] for w in wpts] if wpts else []
    max_ele = max(max(eles), max(wpt_eles) if wpt_eles else 0)
    min_ele = min(eles)

    return {
        "pts": pts,
        "wpts": wpts,
        "cum_dists": cum_dists,
        "distanceKm": round(dist_m / 1000.0, 2),
        "startEleM": round(pts[0][2]) if pts else 0,
        "minEleM": round(min_ele),
        "maxEleM": round(max_ele),
        "gainM": round(gain_m),
        "lossM": round(loss_m),
        "trackpointCount": len(pts),
    }


def main() -> None:
    web_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    gpx_dir = os.path.join(os.path.dirname(web_root), "assets", "gpx")
    gpx_files = sorted(glob.glob(os.path.join(gpx_dir, "*.gpx")))
    if not gpx_files:
        raise RuntimeError(f"No GPX files found in {gpx_dir}")

    catalog = []
    rinjani_parsed = None

    for fp in gpx_files:
        fname = os.path.basename(fp)
        stem = os.path.splitext(fname)[0]
        parts = re.split(r"\s+via\s+", stem, maxsplit=1, flags=re.IGNORECASE)
        mountain = parts[0].strip().title()
        via = parts[1].strip().title() if len(parts) > 1 else "Jalur Utama"
        slug = re.sub(r"[^a-z0-9]+", "_", f"{parts[0]}_via_{parts[1]}" if len(parts) > 1 else stem).strip("_")
        parsed = parse_gpx(fp)
        entry = {
            "id": slug,
            "mountain": mountain,
            "via": via,
            "fileName": fname,
            "distanceKm": parsed["distanceKm"],
            "startEleM": parsed["startEleM"],
            "maxEleM": parsed["maxEleM"],
            "gainM": parsed["gainM"],
            "trackpointCount": parsed["trackpointCount"],
            "waypointCount": len(parsed["wpts"]),
        }
        catalog.append(entry)
        if stem.upper() == "RINJANI VIA SEMBALUN":
            rinjani_parsed = parsed

    if rinjani_parsed is None:
        raise RuntimeError("RINJANI VIA SEMBALUN.gpx missing")

    pts = rinjani_parsed["pts"]
    wpts = rinjani_parsed["wpts"]
    cum_dists = rinjani_parsed["cum_dists"]

    lats = [p[0] for p in pts]
    lons = [p[1] for p in pts]
    lat_min, lat_max = min(lats), max(lats)
    lon_min, lon_max = min(lons), max(lons)

    # Project into 800x500 SVG frame with margin preserving aspect ratio
    svg_w, svg_h = 800.0, 500.0
    pad_l, pad_r, pad_t, pad_b = 110.0, 120.0, 72.0, 130.0
    usable_w = svg_w - pad_l - pad_r
    usable_h = svg_h - pad_t - pad_b
    cos_lat = math.cos(math.radians((lat_min + lat_max) / 2.0))
    geo_w = max(1e-6, (lon_max - lon_min) * cos_lat)
    geo_h = max(1e-6, lat_max - lat_min)
    scale = min(usable_w / geo_w, usable_h / geo_h)
    offset_x = pad_l + (usable_w - geo_w * scale) / 2.0
    offset_y = pad_t + (usable_h - geo_h * scale) / 2.0

    def project(lat: float, lon: float) -> tuple[float, float]:
        x = offset_x + (lon - lon_min) * cos_lat * scale
        y = offset_y + (lat_max - lat) * scale
        return round(x, 1), round(y, 1)

    # Downsample ~90 points cleanly keeping endpoints
    step = max(1, len(pts) // 90)
    sampled_idx = list(range(0, len(pts), step))
    if sampled_idx[-1] != len(pts) - 1:
        sampled_idx.append(len(pts) - 1)
    trail_svg_points = [project(pts[i][0], pts[i][1]) for i in sampled_idx]
    trail_polyline = " ".join(f"{x},{y}" for x, y in trail_svg_points)

    projected_wpts = []
    # Include Basecamp start point first
    bx, by = project(pts[0][0], pts[0][1])
    projected_wpts.append({
        "name": "Basecamp Sembalun",
        "eleM": rinjani_parsed["startEleM"],
        "x": bx,
        "y": by,
        "isSummit": False,
    })
    for w in wpts:
        wx, wy = project(w["lat"], w["lon"])
        projected_wpts.append({
            "name": w["name"],
            "eleM": w["eleM"],
            "x": wx,
            "y": wy,
            "isSummit": "puncak" in w["name"].lower(),
        })

    # Elevation sparkline (240x36)
    total_d = max(1.0, cum_dists[-1])
    min_e = min(p[2] for p in pts)
    max_e = max(p[2] for p in pts)
    e_span = max(1.0, max_e - min_e)
    spark_step = max(1, len(pts) // 60)
    spark_idx = list(range(0, len(pts), spark_step))
    if spark_idx[-1] != len(pts) - 1:
        spark_idx.append(len(pts) - 1)
    spark_pts = []
    for i in spark_idx:
        sx = round((cum_dists[i] / total_d) * 240.0, 1)
        sy = round(32.0 - ((pts[i][2] - min_e) / e_span) * 28.0, 1)
        spark_pts.append((sx, sy))
    spark_line = "M " + " L ".join(f"{x},{y}" for x, y in spark_pts)
    spark_area = f"{spark_line} L 240,36 L 0,36 Z"

    # Compute average gradient (gain / horizontal distance * 100)
    avg_grade = round((rinjani_parsed["gainM"] / (rinjani_parsed["distanceKm"] * 1000.0)) * 100)

    out_rinjani = os.path.join(web_root, "src", "data", "rinjani-gpx.ts")
    out_catalog = os.path.join(web_root, "src", "data", "gpx-catalog.ts")
    os.makedirs(os.path.dirname(out_rinjani), exist_ok=True)

    rinjani_payload = {
        "routeName": "Rinjani via Sembalun",
        "distanceKm": rinjani_parsed["distanceKm"],
        "distanceLabel": f"{rinjani_parsed['distanceKm']:.1f}".replace(".", ",") + " km",
        "startElevationM": rinjani_parsed["startEleM"],
        "summitElevationM": rinjani_parsed["maxEleM"],
        "elevationGainM": rinjani_parsed["gainM"],
        "elevationLossM": rinjani_parsed["lossM"],
        "averageGradientPct": avg_grade,
        "trackpointCount": rinjani_parsed["trackpointCount"],
        "totalCatalogRoutes": len(catalog),
        "trailPolyline": trail_polyline,
        "waypoints": projected_wpts,
        "sparklineLine": spark_line,
        "sparklineArea": spark_area,
    }

    with open(out_rinjani, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from ../assets/gpx/RINJANI VIA SEMBALUN.gpx\n")
        f.write("export const RINJANI_GPX_DATA = ")
        f.write(json.dumps(rinjani_payload, indent=2))
        f.write(" as const;\n")

    with open(out_catalog, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from ../assets/gpx/*.gpx\n")
        f.write("export interface GpxCatalogItem {\n")
        f.write("  id: string;\n  mountain: string;\n  via: string;\n  fileName: string;\n")
        f.write("  distanceKm: number;\n  startEleM: number;\n  maxEleM: number;\n")
        f.write("  gainM: number;\n  trackpointCount: number;\n  waypointCount: number;\n}\n\n")
        f.write("export const GPX_CATALOG: readonly GpxCatalogItem[] = ")
        f.write(json.dumps(catalog, indent=2))
        f.write(";\n")

    print(f"Extracted {len(catalog)} GPX routes. Rinjani: {rinjani_payload['distanceLabel']}, +{rinjani_payload['elevationGainM']}m, max {rinjani_payload['summitElevationM']}m")


if __name__ == "__main__":
    main()
