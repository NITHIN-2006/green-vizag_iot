import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from datetime import date
from app.auth import require_api_key
from app.satellite.catalog import search_scenes
from app.satellite.reader import ndvi_for_bbox, VEG_THRESHOLD
from starlette.concurrency import run_in_threadpool
from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.satellite.comparison import compare
from app.security.permissions import require_roles

router = APIRouter(
    prefix="/satellite",
    tags=["Satellite Imagery"],
    dependencies=[Depends(require_roles("GVMC_AUTHORITY", "ADMIN"))],
)
# router = APIRouter(
#     prefix="/satellite",
#     tags=["Satellite Imagery"],
#     dependencies=[Depends(require_api_key)],
# )

MAX_SPAN_DEG = 0.1  # ~11 km; keeps memory and S3 reads bounded


class BoundingBoxRequest(BaseModel):
    min_lon: float = Field(ge=-180, le=180)
    min_lat: float = Field(ge=-90, le=90)
    max_lon: float = Field(ge=-180, le=180)
    max_lat: float = Field(ge=-90, le=90)

    @model_validator(mode="after")
    def _check(self):
        if self.min_lon >= self.max_lon or self.min_lat >= self.max_lat:
            raise ValueError("min values must be smaller than max values")
        if (self.max_lon - self.min_lon) > MAX_SPAN_DEG or (self.max_lat - self.min_lat) > MAX_SPAN_DEG:
            raise ValueError(f"bbox too large (max {MAX_SPAN_DEG} degrees per side)")
        return self


@router.post("/ndvi")
def get_vegetation_cover(bbox: BoundingBoxRequest):   # plain def: runs in threadpool
    box = (bbox.min_lon, bbox.min_lat, bbox.max_lon, bbox.max_lat)

    scenes = search_scenes(box, days_back=45)
    if not scenes:
        raise HTTPException(404, "No low-cloud imagery found for this area in the last 45 days.")
    scene = scenes[0]

    try:
        ndvi, valid = ndvi_for_bbox(scene, box)
    except Exception as e:
        raise HTTPException(502, f"Failed to process satellite data: {e}")

    ok = ~np.isnan(ndvi)
    valid_px = int(ok.sum())
    if valid_px == 0:
        raise HTTPException(422, "No valid (cloud-free) pixels in this area for the selected scene.")

    veg_px = int(((ndvi > VEG_THRESHOLD) & ok).sum())
    return {
        "scene_id": scene.id,
        "date_captured": scene.datetime.date().isoformat(),
        "scene_cloud_cover_percent": round(scene.properties["eo:cloud_cover"], 2),
        "valid_pixel_percent": round(100 * valid_px / ndvi.size, 1),
        "mean_ndvi": round(float(np.nanmean(ndvi)), 3),
        "vegetation_threshold": VEG_THRESHOLD,
        "green_cover_hectares": round(veg_px * 100 / 10000, 2),
        "green_cover_percentage": round(100 * veg_px / valid_px, 2),
    }
class ComparisonRequest(BoundingBoxRequest):
    area_name: str = Field(min_length=1, max_length=128)


@router.post("/comparison")
async def run_comparison(req: ComparisonRequest, repo: BaseRepository = Depends(get_repository)):
    box = (req.min_lon, req.min_lat, req.max_lon, req.max_lat)
    try:
        r = await run_in_threadpool(compare, box)   # heavy work off the event loop
    except LookupError as e:
        raise HTTPException(404, str(e))
    except Exception as e:
        raise HTTPException(502, f"Satellite processing failed: {e}")

    obs_id = await repo.save_observation({
        "area_name": req.area_name,
        "min_lon": box[0], "min_lat": box[1], "max_lon": box[2], "max_lat": box[3],
        "baseline_date": date.fromisoformat(r["previous_date"]),
        "observed_date": date.fromisoformat(r["current_date"]),
        "status": r["status"], "valid_fraction": r["valid_fraction_both"],
        "prev_veg_ha": r["previous_vegetation_ha"], "cur_veg_ha": r["current_vegetation_ha"],
        "change_ha": r["vegetation_change_ha"], "change_pct": r["vegetation_change_percent"],
        "loss_ha": r["loss_candidate_ha"], "loss_pct": r["loss_candidate_percent_of_previous"],
        "regional_shift": r.get("regional_ndvi_shift"),
        "baseline_scene": r["previous_scene"], "observed_scene": r["current_scene"],
        "output_dir": r.get("output_dir"),
    })
    alert_id = None
    if r["status"] == "suspected_loss":
        alert_id = await repo.create_alert(obs_id, req.area_name, r)
    return {**r, "observation_id": obs_id, "alert_id": alert_id}