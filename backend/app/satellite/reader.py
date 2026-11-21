import os
from pathlib import Path

import numpy as np
import rasterio
from rasterio.session import AWSSession
from dotenv import load_dotenv
from rasterio.enums import Resampling
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds

from app.satellite.catalog import search_scenes

load_dotenv(Path(__file__).resolve().parents[3] / ".env")

VALID_SCL = (4, 5, 6, 7)   # veg, bare, water, unclassified; rest = cloud/shadow/snow/nodata
BOA_OFFSET = 1000          # baseline >= 04.00
VEG_THRESHOLD = 0.3        # configurable later


def s3_env():
    # 1. Initialize the AWS session using boto3 under the hood
    aws_session = AWSSession(
        aws_access_key_id=os.environ["CDSE_S3_ACCESS_KEY"],
        aws_secret_access_key=os.environ["CDSE_S3_SECRET_KEY"],
        endpoint_url=os.environ["CDSE_S3_ENDPOINT"],
        region_name="default"
    )
    
    # 2. Pass the session into the rasterio Environment
    return rasterio.Env(
        session=aws_session,
        AWS_VIRTUAL_HOSTING="FALSE",
        AWS_HTTPS="YES",
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
    )

def read_window(href, bbox, out_shape=None):
    """bbox = (minx, miny, maxx, maxy) in lon/lat."""
    with rasterio.open(href) as ds:
        b = transform_bounds("EPSG:4326", ds.crs, *bbox)
        win = from_bounds(*b, transform=ds.transform).round_offsets().round_lengths()
        return ds.read(1, window=win, out_shape=out_shape, resampling=Resampling.nearest)


def ndvi_for_bbox(item, bbox):
    a = item.assets
    with s3_env():
        red = read_window(a["B04_10m"].href, bbox)
        nir = read_window(a["B08_10m"].href, bbox)
        scl = read_window(a["SCL_20m"].href, bbox, out_shape=red.shape)  # 20m -> 10m grid

    nodata = (red == 0) | (nir == 0)
    red = np.clip((red.astype("float32") - BOA_OFFSET) / 10000, 0, None)
    nir = np.clip((nir.astype("float32") - BOA_OFFSET) / 10000, 0, None)
    denom = nir + red
    ndvi = np.where(denom > 0, (nir - red) / np.where(denom > 0, denom, 1), np.nan)

    valid = np.isin(scl, VALID_SCL) & ~nodata
    ndvi[~valid] = np.nan
    return ndvi, valid


if __name__ == "__main__":
    # small test area around MVP Colony
    bbox = (83.30, 17.72, 83.34, 17.76)
    item = search_scenes(bbox, days_back=45)[0]
    print("Scene:", item.id)
    ndvi, valid = ndvi_for_bbox(item, bbox)
    ok = ~np.isnan(ndvi)
    print("Shape:", ndvi.shape, "| valid pixels: %.1f%%" % (100 * valid.mean()))
    print("Mean NDVI: %.3f | Median: %.3f" % (np.nanmean(ndvi), np.nanmedian(ndvi)))
    veg = (ndvi > VEG_THRESHOLD) & ok
    print("Vegetation pixels: %d (%.1f%% of valid) = %.2f ha"
          % (veg.sum(), 100 * veg.sum() / max(ok.sum(), 1), veg.sum() * 100 / 10000))
    