"""Extract all 37 real GPX routes and enriched Rinjani telemetry from GPX sources.

Generates:
1. web/src/data/rinjani-gpx.ts
2. web/src/data/gpx-catalog.ts

With --waypoints, writes only web/src/data/gpx-waypoints.ts and leaves the two files above untouched.
"""

from __future__ import annotations

import glob
import json
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

NS = {
    "g": "http://www.topografix.com/GPX/1/1",
    "gpxx": "http://www.garmin.com/xmlschemas/GpxExtensions/v3",
}

PROVINCE_BOXES: list[tuple[float, float, float, float, str]] = [
    # Jawa (specific zones first)
    (-8.21, 110.00, -7.54, 110.84, "DI Yogyakarta"),
    (-6.40, 106.68, -6.08, 106.98, "DKI Jakarta"),
    (-7.10, 105.05, -5.85, 106.45, "Banten"),
    (-7.85, 106.35, -5.90, 108.85, "Jawa Barat"),
    (-8.25, 108.85, -6.40, 111.25, "Jawa Tengah"),
    (-8.85, 111.18, -6.75, 114.65, "Jawa Timur"),
    # Sumatra
    (2.30, 95.00, 5.95, 98.25, "Aceh"),
    (-0.65, 97.50, 4.30, 100.35, "Sumatera Utara"),
    (-1.65, 98.50, 0.90, 101.60, "Sumatera Barat"),
    (-2.65, 101.10, -1.05, 104.50, "Jambi"),
    (-1.10, 100.05, 2.55, 103.85, "Riau"),
    (-4.95, 102.85, -1.60, 106.20, "Sumatera Selatan"),
    (-5.50, 101.00, -2.25, 103.75, "Bengkulu"),
    (-6.15, 103.55, -3.70, 106.10, "Lampung"),
    # Bali & Nusa Tenggara
    (-8.85, 114.40, -8.00, 115.75, "Bali"),
    (-9.15, 115.75, -8.00, 119.25, "Nusa Tenggara Barat"),
    (-11.05, 119.25, -8.00, 125.20, "Nusa Tenggara Timur"),
    # Kalimantan
    (-3.05, 108.80, 2.10, 114.20, "Kalimantan Barat"),
    (-3.60, 110.70, 0.80, 115.85, "Kalimantan Tengah"),
    (-4.25, 114.20, -1.30, 116.65, "Kalimantan Selatan"),
    (-2.40, 113.80, 2.60, 119.00, "Kalimantan Timur"),
    (1.15, 114.50, 4.45, 118.20, "Kalimantan Utara"),
    # Sulawesi
    (0.30, 123.10, 2.10, 125.45, "Sulawesi Utara"),
    (0.25, 121.10, 1.15, 123.55, "Gorontalo"),
    (-2.40, 119.40, 1.40, 124.20, "Sulawesi Tengah"),
    (-3.60, 118.70, -0.80, 119.90, "Sulawesi Barat"),
    (-5.75, 120.75, -2.75, 124.65, "Sulawesi Tenggara"),
    (-6.10, 118.95, -1.85, 121.85, "Sulawesi Selatan"),
    # Maluku
    (-2.50, 124.20, 2.85, 129.90, "Maluku Utara"),
    (-8.40, 125.45, -2.50, 135.00, "Maluku"),
    # Papua
    (-4.90, 135.00, -2.85, 138.65, "Papua Tengah"),
    (-5.30, 138.00, -3.10, 141.05, "Papua Pegunungan"),
    (-9.20, 137.00, -5.00, 141.05, "Papua Selatan"),
    (-2.55, 130.00, 0.55, 133.20, "Papua Barat Daya"),
    (-4.30, 132.00, -0.70, 135.20, "Papua Barat"),
    (-3.50, 135.00, -0.80, 141.05, "Papua"),
]

PROVINCE_TO_REGION: dict[str, str] = {
    "Banten": "Jawa",
    "DKI Jakarta": "Jawa",
    "Jawa Barat": "Jawa",
    "DI Yogyakarta": "Jawa",
    "Jawa Tengah": "Jawa",
    "Jawa Timur": "Jawa",
    "Aceh": "Sumatra",
    "Sumatera Utara": "Sumatra",
    "Sumatera Barat": "Sumatra",
    "Jambi": "Sumatra",
    "Riau": "Sumatra",
    "Sumatera Selatan": "Sumatra",
    "Bengkulu": "Sumatra",
    "Lampung": "Sumatra",
    "Bali": "Bali & Nusra",
    "Nusa Tenggara Barat": "Bali & Nusra",
    "Nusa Tenggara Timur": "Bali & Nusra",
    "Kalimantan Barat": "Kalimantan",
    "Kalimantan Tengah": "Kalimantan",
    "Kalimantan Selatan": "Kalimantan",
    "Kalimantan Timur": "Kalimantan",
    "Kalimantan Utara": "Kalimantan",
    "Sulawesi Utara": "Sulawesi",
    "Gorontalo": "Sulawesi",
    "Sulawesi Tengah": "Sulawesi",
    "Sulawesi Barat": "Sulawesi",
    "Sulawesi Tenggara": "Sulawesi",
    "Sulawesi Selatan": "Sulawesi",
    "Maluku": "Maluku",
    "Maluku Utara": "Maluku",
}


def resolve_province(lat: float, lon: float) -> str:
    for south, west, north, east, label in PROVINCE_BOXES:
        if south <= lat <= north and west <= lon <= east:
            return label
    return "Indonesia"


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def moving_average(values: list[float], window: int = 5) -> list[float]:
    if len(values) <= 2 or window <= 1:
        return list(values)
    half = window // 2
    out: list[float] = []
    for i in range(len(values)):
        lo = max(0, i - half)
        hi = min(len(values), i + half + 1)
        seg = values[lo:hi]
        out.append(sum(seg) / len(seg))
    return out


def compute_elevation_stats(
    elevations: list[float],
    threshold_m: float = 2.5,
    smoothing_window: int = 5,
) -> tuple[float, float]:
    if len(elevations) < 2:
        return 0.0, 0.0
    smoothed = moving_average(elevations, smoothing_window)
    anchor = smoothed[0]
    gain = 0.0
    loss = 0.0
    for val in smoothed[1:]:
        diff = val - anchor
        if diff >= threshold_m:
            gain += diff
            anchor = val
        elif diff <= -threshold_m:
            loss += -diff
            anchor = val
    return gain, loss


def parse_gpx(path: str) -> dict:
    tree = ET.parse(path)
    root = tree.getroot()

    raw_pts: list[tuple[float, float, float | None]] = []
    for p in root.findall(".//g:trkpt", NS):
        lat = float(p.attrib["lat"])
        lon = float(p.attrib["lon"])
        ele_el = p.find("g:ele", NS)
        ele = float(ele_el.text) if ele_el is not None and ele_el.text else None
        if not raw_pts or abs(raw_pts[-1][0] - lat) > 1e-7 or abs(raw_pts[-1][1] - lon) > 1e-7:
            raw_pts.append((lat, lon, ele))

    if not raw_pts:
        for rp in root.findall(".//g:rtept", NS):
            lat = float(rp.attrib["lat"])
            lon = float(rp.attrib["lon"])
            ele_el = rp.find("g:ele", NS)
            ele = float(ele_el.text) if ele_el is not None and ele_el.text else None
            if raw_pts and abs(raw_pts[-1][0] - lat) <= 1e-7 and abs(raw_pts[-1][1] - lon) <= 1e-7:
                if raw_pts[-1][2] is None and ele is not None:
                    raw_pts[-1] = (lat, lon, ele)
            else:
                raw_pts.append((lat, lon, ele))
            for sub in rp.findall(".//gpxx:rpt", NS):
                slat = float(sub.attrib["lat"])
                slon = float(sub.attrib["lon"])
                if not raw_pts or abs(raw_pts[-1][0] - slat) > 1e-7 or abs(raw_pts[-1][1] - slon) > 1e-7:
                    raw_pts.append((slat, slon, None))

    wpts: list[dict] = []
    for w in root.findall("g:wpt", NS):
        name_el = w.find("g:name", NS)
        ele_el = w.find("g:ele", NS)
        wpts.append({
            "name": name_el.text.strip() if name_el is not None and name_el.text else "Pos",
            "lat": float(w.attrib["lat"]),
            "lon": float(w.attrib["lon"]),
            "eleM": round(float(ele_el.text)) if ele_el is not None and ele_el.text else None,
        })

    # Cumulative distances along full curve
    cum_dists = [0.0]
    for i in range(len(raw_pts) - 1):
        d = haversine_m(raw_pts[i][0], raw_pts[i][1], raw_pts[i + 1][0], raw_pts[i + 1][1])
        cum_dists.append(cum_dists[-1] + d)

    # For <rte> files with sparse elevations (e.g. SAGARA has only start/end <rtept>),
    # inject closest track indices from <wpt> elevations so profiles reflect real pos heights.
    known_ele_pts: list[tuple[int, float]] = [
        (i, p[2]) for i, p in enumerate(raw_pts) if p[2] is not None
    ]
    if len(known_ele_pts) <= 3 and wpts:
        injected: dict[int, float] = {i: e for i, e in known_ele_pts}
        for w in wpts:
            if w["eleM"] is None:
                continue
            best_i = min(
                range(len(raw_pts)),
                key=lambda idx: haversine_m(w["lat"], w["lon"], raw_pts[idx][0], raw_pts[idx][1]),
            )
            injected[best_i] = float(w["eleM"])
        known_ele_pts = sorted(injected.items(), key=lambda kv: kv[0])

    # Interpolate missing elevations linearly by cumulative distance
    pts: list[tuple[float, float, float]] = []
    if known_ele_pts:
        ele_map = {idx: val for idx, val in known_ele_pts}
        known_indices = [idx for idx, _ in known_ele_pts]
        for i, (lat, lon, _) in enumerate(raw_pts):
            if i in ele_map:
                e_val = ele_map[i]
            elif i < known_indices[0]:
                e_val = ele_map[known_indices[0]]
            elif i > known_indices[-1]:
                e_val = ele_map[known_indices[-1]]
            else:
                prev_idx = max(k for k in known_indices if k < i)
                next_idx = min(k for k in known_indices if k > i)
                span_d = max(1e-6, cum_dists[next_idx] - cum_dists[prev_idx])
                t = (cum_dists[i] - cum_dists[prev_idx]) / span_d
                e_val = ele_map[prev_idx] + (ele_map[next_idx] - ele_map[prev_idx]) * t
            pts.append((lat, lon, e_val))
    else:
        pts = [(lat, lon, 0.0) for lat, lon, _ in raw_pts]

    dist_m = cum_dists[-1]
    eles = [p[2] for p in pts]
    gain_m, loss_m = compute_elevation_stats(eles, threshold_m=2.5, smoothing_window=5)

    wpt_eles = [w["eleM"] for w in wpts if w["eleM"] is not None]
    max_ele = max(max(eles) if eles else 0.0, max(wpt_eles) if wpt_eles else 0.0)
    min_ele = min(eles) if eles else 0.0

    # Peak coordinate: highest trackpoint (or highest waypoint if closer to true summit)
    peak_idx = max(range(len(pts)), key=lambda i: pts[i][2])
    peak_lat, peak_lon = pts[peak_idx][0], pts[peak_idx][1]
    start_lat, start_lon = pts[0][0], pts[0][1]

    # 28-sample normalized elevation profile (0..100)
    profile_bins = 28
    smooth_eles = moving_average(eles, 5)
    e_lo = min(smooth_eles) if smooth_eles else 0.0
    e_hi = max(smooth_eles) if smooth_eles else 1.0
    e_span = max(1.0, e_hi - e_lo)
    total_d = max(1.0, dist_m)
    norm_profile: list[int] = []
    ptr = 0
    for b in range(profile_bins):
        target_d = (b / (profile_bins - 1)) * total_d
        while ptr + 1 < len(cum_dists) and cum_dists[ptr + 1] < target_d:
            ptr += 1
        if ptr + 1 < len(cum_dists):
            seg_len = max(1e-6, cum_dists[ptr + 1] - cum_dists[ptr])
            t = max(0.0, min(1.0, (target_d - cum_dists[ptr]) / seg_len))
            val = smooth_eles[ptr] + (smooth_eles[ptr + 1] - smooth_eles[ptr]) * t
        else:
            val = smooth_eles[-1]
        norm_profile.append(round(((val - e_lo) / e_span) * 100))

    # 14 simplified [lat, lng] coordinates along the trail for globe path rendering
    coord_count = min(14, len(pts))
    trail_coords: list[list[float]] = []
    if len(pts) <= 14:
        trail_coords = [[round(p[0], 5), round(p[1], 5)] for p in pts]
    else:
        for k in range(coord_count):
            idx = round(k * (len(pts) - 1) / (coord_count - 1))
            trail_coords.append([round(pts[idx][0], 5), round(pts[idx][1], 5)])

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
        "peakLat": round(peak_lat, 5),
        "peakLng": round(peak_lon, 5),
        "startLat": round(start_lat, 5),
        "startLng": round(start_lon, 5),
        "elevationProfile": norm_profile,
        "trailCoords": trail_coords,
    }


def slugify_token(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_") or "jalur"


def clean_waypoint_name(name: str) -> str:
    # "PUNCAK" and "ALas" are typing slips in the sources; short all-caps words such as "HP" stay.
    return re.sub(r"\b[A-Z]{3,}\b|\b[A-Z]{2,}[a-z]+\b", lambda m: m.group().capitalize(), " ".join(name.split()))


def trail_waypoints(parsed: dict) -> list[dict]:
    """Named posts in walking order, with their distance from the start of the track."""
    pts, cum_dists = parsed["pts"], parsed["cum_dists"]
    posts: dict[tuple[str, float], dict] = {}
    for w in parsed["wpts"]:
        gaps = [haversine_m(w["lat"], w["lon"], p[0], p[1]) for p in pts]
        i = min(range(len(gaps)), key=gaps.__getitem__)
        if gaps[i] > 300:  # Too far off the track for a distance along it to mean anything.
            continue
        track_ele = round(pts[i][2])
        # Some posts were typed by hand; beyond 50 m the recorded track is the believable value.
        ele = w["eleM"] if w["eleM"] is not None and abs(w["eleM"] - track_ele) <= 50 else track_ele
        name, km = clean_waypoint_name(w["name"]), round(cum_dists[i] / 1000.0, 2)
        posts[(name, km)] = {"name": name, "km": km, "eleM": ele}
    return sorted(posts.values(), key=lambda p: p["km"])


def write_waypoints(gpx_files: list[str], web_root: str) -> None:
    assert clean_waypoint_name("PUNCAK  WELIRANG") == "Puncak Welirang"
    assert clean_waypoint_name("Camp Sungai ALas") == "Camp Sungai Alas"
    assert clean_waypoint_name("Korong HP") == "Korong HP"

    data = {}
    for fp in gpx_files:
        mountain, via = re.split(r"\s+via\s+", os.path.splitext(os.path.basename(fp))[0], maxsplit=1, flags=re.IGNORECASE)
        posts = trail_waypoints(parse_gpx(fp))
        assert posts, f"No waypoints left for {fp}"
        data[f"{slugify_token(mountain)}_via_{slugify_token(via)}"] = posts

    rows = "\n".join(
        f"  {json.dumps(key)}: [\n" + "".join(f"    {json.dumps(p, ensure_ascii=False)},\n" for p in posts) + "  ],"
        for key, posts in data.items()
    )
    out = os.path.join(web_root, "src", "data", "gpx-waypoints.ts")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(
            "// Auto-generated by web/scripts/extract-gpx-data.py --waypoints. Import it from server code only.\n"
            "export interface TrailPost {\n  name: string;\n  km: number;\n  eleM: number;\n}\n\n"
            f"export const GPX_WAYPOINTS: Readonly<Record<string, readonly TrailPost[]>> = {{\n{rows}\n}};\n"
        )
    print(f"Wrote {sum(map(len, data.values()))} waypoints for {len(data)} trails to {out}")


def main() -> None:
    web_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    app_root = os.path.dirname(web_root)
    candidate_dirs = [
        os.path.join(os.path.dirname(app_root), "data_pipeline", "gpx"),
        os.path.join(app_root, "assets", "gpx"),
    ]
    gpx_dir = next((d for d in candidate_dirs if glob.glob(os.path.join(d, "*.gpx"))), None)
    if not gpx_dir:
        raise RuntimeError("No GPX files found in data_pipeline/gpx or assets/gpx")

    gpx_files = sorted(glob.glob(os.path.join(gpx_dir, "*.gpx")))
    if "--waypoints" in sys.argv[1:]:
        write_waypoints(gpx_files, web_root)
        return
    catalog = []
    rinjani_parsed = None

    for fp in gpx_files:
        fname = os.path.basename(fp)
        stem = os.path.splitext(fname)[0]
        parts = re.split(r"\s+via\s+", stem, maxsplit=1, flags=re.IGNORECASE)
        mountain = parts[0].strip().title()
        via = parts[1].strip().title() if len(parts) > 1 else "Jalur Utama"
        if len(parts) > 1:
            slug = f"{slugify_token(parts[0])}_via_{slugify_token(parts[1])}"
        else:
            slug = slugify_token(stem)

        parsed = parse_gpx(fp)
        lat = parsed["peakLat"]
        lng = parsed["peakLng"]
        province = resolve_province(lat, lng)
        region = PROVINCE_TO_REGION.get(province, "Jawa")

        # Validate every route sits inside Indonesia archipelago bounds
        assert -11.0 <= lat <= 6.0, f"Latitude out of Indonesia bounds for {fname}: {lat}"
        assert 95.0 <= lng <= 141.5, f"Longitude out of Indonesia bounds for {fname}: {lng}"
        assert len(parsed["elevationProfile"]) == 28
        assert len(parsed["trailCoords"]) >= 2

        est_ascent_min = max(
            30,
            min(
                1440,
                round(((parsed["distanceKm"] / 5.0) + (parsed["gainM"] / 600.0)) * 60.0),
            ),
        )

        entry = {
            "id": slug,
            "mountain": mountain,
            "via": via,
            "fileName": fname,
            "province": province,
            "region": region,
            "lat": lat,
            "lng": lng,
            "startLat": parsed["startLat"],
            "startLng": parsed["startLng"],
            "distanceKm": parsed["distanceKm"],
            "startEleM": parsed["startEleM"],
            "maxEleM": parsed["maxEleM"],
            "gainM": parsed["gainM"],
            "estAscentMin": est_ascent_min,
            "trackpointCount": parsed["trackpointCount"],
            "waypointCount": len(parsed["wpts"]),
            "elevationProfile": parsed["elevationProfile"],
            "trailCoords": parsed["trailCoords"],
        }
        catalog.append(entry)
        if stem.upper() == "RINJANI VIA SEMBALUN":
            rinjani_parsed = parsed

    if rinjani_parsed is None:
        raise RuntimeError("RINJANI VIA SEMBALUN.gpx missing")

    # Rinjani enriched visual telemetry for /eksplorasi
    pts = rinjani_parsed["pts"]
    wpts = rinjani_parsed["wpts"]
    cum_dists = rinjani_parsed["cum_dists"]

    lats = [p[0] for p in pts]
    lons = [p[1] for p in pts]
    lat_min, lat_max = min(lats), max(lats)
    lon_min, lon_max = min(lons), max(lons)

    # Center Rinjani trail in an 800x380 viewBox with wide open flanks for clean callouts
    svg_w, svg_h = 800.0, 380.0
    pad_l, pad_r, pad_t, pad_b = 205.0, 205.0, 44.0, 44.0
    usable_w = svg_w - pad_l - pad_r
    usable_h = svg_h - pad_t - pad_b
    cos_lat = math.cos(math.radians((lat_min + lat_max) / 2.0))
    geo_w = max(1e-6, (lon_max - lon_min) * cos_lat)
    geo_h = max(1e-6, lat_max - lat_min)
    scale = min(usable_w / geo_w, usable_h / geo_h)
    offset_x = pad_l + (usable_w - geo_w * scale) / 2.0
    offset_y = pad_t + (usable_h - geo_h * scale) / 2.0

    def project(la: float, lo: float) -> tuple[float, float]:
        x = offset_x + (lo - lon_min) * cos_lat * scale
        y = offset_y + (lat_max - la) * scale
        return round(x, 1), round(y, 1)

    step = max(1, len(pts) // 90)
    sampled_idx = list(range(0, len(pts), step))
    if sampled_idx[-1] != len(pts) - 1:
        sampled_idx.append(len(pts) - 1)
    trail_svg_points = [project(pts[i][0], pts[i][1]) for i in sampled_idx]
    trail_polyline = " ".join(f"{x},{y}" for x, y in trail_svg_points)

    total_d = max(1.0, cum_dists[-1])
    start_ele = rinjani_parsed["startEleM"]

    projected_wpts = []
    bx, by = project(pts[0][0], pts[0][1])
    projected_wpts.append({
        "name": "Basecamp Sembalun",
        "eleM": start_ele,
        "x": bx,
        "y": by,
        "distKm": 0.0,
        "distFraction": 0.0,
        "gainFromStartM": 0,
        "isSummit": False,
    })
    for w in wpts:
        wx, wy = project(w["lat"], w["lon"])
        best_i = min(
            range(len(pts)),
            key=lambda idx: haversine_m(w["lat"], w["lon"], pts[idx][0], pts[idx][1]),
        )
        ele_val = w["eleM"] if w["eleM"] is not None else round(pts[best_i][2])
        projected_wpts.append({
            "name": w["name"],
            "eleM": ele_val,
            "x": wx,
            "y": wy,
            "distKm": round(cum_dists[best_i] / 1000.0, 2),
            "distFraction": round(cum_dists[best_i] / total_d, 4),
            "gainFromStartM": max(0, ele_val - start_ele),
            "isSummit": "puncak" in w["name"].lower(),
        })

    # Grade distribution across real Rinjani track
    up_d = flat_d = down_d = 0.0
    for i in range(len(pts) - 1):
        seg_d = cum_dists[i + 1] - cum_dists[i]
        if seg_d < 1.0:
            continue
        grade = (pts[i + 1][2] - pts[i][2]) / seg_d
        if grade > 0.03:
            up_d += seg_d
        elif grade < -0.03:
            down_d += seg_d
        else:
            flat_d += seg_d

    # 48-point elevation & slope series for interactive profile & telemetry
    series_bins = 48
    min_e = min(p[2] for p in pts)
    max_e = max(p[2] for p in pts)
    e_span = max(1.0, max_e - min_e)
    smooth_rinjani_eles = moving_average([p[2] for p in pts], 7)
    elevation_series = []
    bin_indices = [round(k * (len(pts) - 1) / (series_bins - 1)) for k in range(series_bins)]
    for k, idx in enumerate(bin_indices):
        ele_val = smooth_rinjani_eles[idx]
        if k == 0:
            grade_pct = 4.0
        else:
            prev_idx = bin_indices[k - 1]
            dd = max(1.0, cum_dists[idx] - cum_dists[prev_idx])
            grade_pct = ((smooth_rinjani_eles[idx] - smooth_rinjani_eles[prev_idx]) / dd) * 100.0
        zone = "uphill" if grade_pct > 3.0 else ("downhill" if grade_pct < -3.0 else "flat")
        elevation_series.append({
            "distKm": round(cum_dists[idx] / 1000.0, 2),
            "frac": round(cum_dists[idx] / total_d, 4),
            "eleM": round(ele_val),
            "gradePct": round(grade_pct, 1),
            "zone": zone,
        })

    # Sparkline (600x96 coordinates for crisp full-width Tab 1 profile)
    spark_w, spark_h = 600.0, 96.0
    spark_pts = []
    for k, idx in enumerate(bin_indices):
        sx = round((cum_dists[idx] / total_d) * spark_w, 1)
        sy = round(84.0 - ((smooth_rinjani_eles[idx] - min_e) / e_span) * 72.0, 1)
        spark_pts.append((sx, sy))
    spark_line = "M " + " L ".join(f"{x},{y}" for x, y in spark_pts)
    spark_area = f"{spark_line} L {int(spark_w)},{int(spark_h)} L 0,{int(spark_h)} Z"

    avg_grade = round((rinjani_parsed["gainM"] / (rinjani_parsed["distanceKm"] * 1000.0)) * 100)

    out_rinjani = os.path.join(web_root, "src", "data", "rinjani-gpx.ts")
    out_catalog = os.path.join(web_root, "src", "data", "gpx-catalog.ts")
    os.makedirs(os.path.dirname(out_rinjani), exist_ok=True)

    rinjani_payload = {
        "routeName": "Rinjani via Sembalun",
        "distanceKm": rinjani_parsed["distanceKm"],
        "distanceLabel": f"{rinjani_parsed['distanceKm']:.1f}".replace(".", ",") + " km",
        "startElevationM": start_ele,
        "summitElevationM": rinjani_parsed["maxEleM"],
        "elevationGainM": rinjani_parsed["gainM"],
        "elevationLossM": rinjani_parsed["lossM"],
        "averageGradientPct": avg_grade,
        "trackpointCount": rinjani_parsed["trackpointCount"],
        "totalCatalogRoutes": len(catalog),
        "trailPolyline": trail_polyline,
        "trailPoints": [[x, y] for x, y in trail_svg_points],
        "waypoints": projected_wpts,
        "gradeBreakdownPct": {
            "uphill": round((up_d / total_d) * 100.0, 1),
            "flat": round((flat_d / total_d) * 100.0, 1),
            "downhill": round((down_d / total_d) * 100.0, 1),
        },
        "elevationSeries": elevation_series,
        "sparklineLine": spark_line,
        "sparklineArea": spark_area,
    }

    with open(out_rinjani, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from RINJANI VIA SEMBALUN.gpx by web/scripts/extract-gpx-data.py\n")
        f.write("export const RINJANI_GPX_DATA = ")
        f.write(json.dumps(rinjani_payload, indent=2))
        f.write(" as const;\n")

    with open(out_catalog, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from GPX routes by web/scripts/extract-gpx-data.py\n")
        f.write("export type IndonesiaIslandRegion =\n")
        f.write("  | 'Jawa'\n")
        f.write("  | 'Sumatra'\n")
        f.write("  | 'Bali & Nusra'\n")
        f.write("  | 'Kalimantan'\n")
        f.write("  | 'Sulawesi'\n")
        f.write("  | 'Maluku';\n\n")
        f.write("export interface GpxCatalogItem {\n")
        f.write("  id: string;\n")
        f.write("  mountain: string;\n")
        f.write("  via: string;\n")
        f.write("  fileName: string;\n")
        f.write("  province: string;\n")
        f.write("  region: IndonesiaIslandRegion;\n")
        f.write("  lat: number;\n")
        f.write("  lng: number;\n")
        f.write("  startLat: number;\n")
        f.write("  startLng: number;\n")
        f.write("  distanceKm: number;\n")
        f.write("  startEleM: number;\n")
        f.write("  maxEleM: number;\n")
        f.write("  gainM: number;\n")
        f.write("  estAscentMin: number;\n")
        f.write("  trackpointCount: number;\n")
        f.write("  waypointCount: number;\n")
        f.write("  elevationProfile: readonly number[];\n")
        f.write("  trailCoords: readonly (readonly [number, number])[];\n")
        f.write("}\n\n")
        f.write("export const GPX_CATALOG: readonly GpxCatalogItem[] = ")
        f.write(json.dumps(catalog, indent=2))
        f.write(";\n")

    print(f"Extracted {len(catalog)} GPX routes from {gpx_dir}")
    for row in catalog:
        print(
            f"  {row['id']:32s} | {row['province']:20s} | {row['region']:12s} | "
            f"({row['lat']:8.4f}, {row['lng']:9.4f}) | {row['maxEleM']:4d}m | gain=+{row['gainM']}m"
        )


if __name__ == "__main__":
    main()
