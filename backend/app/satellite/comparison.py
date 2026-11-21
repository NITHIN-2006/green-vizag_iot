import json
from datetime import date, timedelta
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from app.satellite.catalog import search_between, tile_of
from app.satellite.reader import BOA_OFFSET, VEG_THRESHOLD, ndvi_for_bbox, read_window, s3_env

LOSS_DELTA = -0.2        # NDVI drop that marks a pixel as a loss candidate
LOSS_PCT_ALERT = 2.0    # alert if >= this % of previous vegetation area is a candidate
MIN_VALID_FRACTION = 0.6 # share of pixels clear in BOTH dates, else insufficient data
STORAGE = Path(__file__).resolve().parents[3] / "storage" / "satellite" / "comparisons"
HA_PER_PIXEL = 100 / 10000   # 10 m x 10 m


def pick_pair(bbox, window_days=30, gap_days=21, tolerance=14, max_cloud=30):
    today = date.today()
    current_items = search_between(bbox, today - timedelta(days=window_days), today, max_cloud)
    if not current_items:
        raise LookupError("No low-cloud current scene found")
    current = current_items[0]
    cur_date = current.datetime.date()
    target = cur_date - timedelta(days=gap_days)

    candidates = search_between(
        bbox, target - timedelta(days=tolerance), target + timedelta(days=tolerance), max_cloud
    )
    candidates = [c for c in candidates
                  if tile_of(c) == tile_of(current) and c.datetime.date() < cur_date]
    if not candidates:
        raise LookupError("No low-cloud previous scene found in the comparison window")
    previous = min(candidates, key=lambda c: abs((c.datetime.date() - target).days))
    return previous, current


def rgb_for_bbox(item, bbox):
    with s3_env():
        bands = [read_window(item.assets[k].href, bbox) for k in ("B04_10m", "B03_10m", "B02_10m")]
    arr = np.stack(bands, axis=-1).astype("float32")
    return np.clip((arr - BOA_OFFSET) / 10000 * 3.5, 0, 1)


def _save(path, arr, cmap=None, vmin=None, vmax=None):
    if cmap:
        cm = plt.get_cmap(cmap).copy()
        cm.set_bad("lightgray")
        plt.imsave(path, arr, cmap=cm, vmin=vmin, vmax=vmax)
    else:
        plt.imsave(path, arr)


def compare(bbox, save_images=True):
    prev, cur = pick_pair(bbox)
    n0, _ = ndvi_for_bbox(prev, bbox)
    n1, _ = ndvi_for_bbox(cur, bbox)
    if n0.shape != n1.shape:
        raise ValueError(f"Grid mismatch {n0.shape} vs {n1.shape}")

    both = ~np.isnan(n0) & ~np.isnan(n1)          # clear in both dates
    valid_fraction = float(both.mean())
    diff = np.where(both, n1 - n0, np.nan)

    veg0 = (n0 > VEG_THRESHOLD) & both
    veg1 = (n1 > VEG_THRESHOLD) & both
    
    # Adjusted for regional NDVI shifts
    shift = float(np.nanmedian(diff[both])) if both.any() else 0.0   # area-wide change
    adj = np.where(both, diff - shift, np.nan)
    loss = veg0 & (adj < LOSS_DELTA)

    veg0_ha = float(veg0.sum() * HA_PER_PIXEL)
    veg1_ha = float(veg1.sum() * HA_PER_PIXEL)
    loss_ha = float(loss.sum() * HA_PER_PIXEL)
    loss_pct = 100 * loss_ha / veg0_ha if veg0_ha > 0 else 0.0

    if valid_fraction < MIN_VALID_FRACTION:
        status = "insufficient_data"
    elif loss_pct >= LOSS_PCT_ALERT:
        status = "suspected_loss"
    else:
        status = "no_significant_change"

    result = {
        "status": status,
        "previous_date": prev.datetime.date().isoformat(),
        "current_date": cur.datetime.date().isoformat(),
        "previous_scene": prev.id,
        "current_scene": cur.id,
        "valid_fraction_both": round(valid_fraction, 3),
        "vegetation_threshold": VEG_THRESHOLD,
        "previous_vegetation_ha": round(veg0_ha, 2),
        "current_vegetation_ha": round(veg1_ha, 2),
        "vegetation_change_ha": round(veg1_ha - veg0_ha, 2),
        "vegetation_change_percent": round(100 * (veg1_ha - veg0_ha) / veg0_ha, 2) if veg0_ha else None,
        "mean_ndvi_previous": round(float(np.nanmean(np.where(both, n0, np.nan))), 3) if both.any() else None,
        "mean_ndvi_current": round(float(np.nanmean(np.where(both, n1, np.nan))), 3) if both.any() else None,
        "regional_ndvi_shift": round(shift, 3),
        "loss_candidate_ha": round(loss_ha, 2),
        "loss_candidate_percent_of_previous": round(loss_pct, 2),
        "note": "NDVI decline is a candidate signal, not proof of deforestation. "
                "Seasonality, harvest, construction and residual cloud can all cause it.",
    }

    if save_images:
        tag = f"{result['previous_date']}_{result['current_date']}_{bbox[0]:.3f}_{bbox[1]:.3f}"
        out = STORAGE / tag
        out.mkdir(parents=True, exist_ok=True)
        _save(out / "rgb_previous.png", rgb_for_bbox(prev, bbox))
        _save(out / "rgb_current.png", rgb_for_bbox(cur, bbox))
        _save(out / "ndvi_previous.png", np.where(both, n0, np.nan), "RdYlGn", -0.2, 0.9)
        _save(out / "ndvi_current.png", np.where(both, n1, np.nan), "RdYlGn", -0.2, 0.9)
        _save(out / "ndvi_difference.png", diff, "RdBu", -0.5, 0.5)
        _save(out / "loss_mask.png", np.where(both, loss.astype("float32"), np.nan), "Reds", 0, 1)
        (out / "metadata.json").write_text(json.dumps(result, indent=2))
        result["output_dir"] = str(out)
    return result


if __name__ == "__main__":
    bbox = (83.30, 17.72, 83.34, 17.76)
    print(json.dumps(compare(bbox), indent=2))