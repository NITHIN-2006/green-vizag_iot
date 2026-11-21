from datetime import date, timedelta

from pystac_client import Client

STAC_URL = "https://stac.dataspace.copernicus.eu/v1/"

# Rough Visakhapatnam bbox (minx, miny, maxx, maxy) - prototype only
VIZAG_BBOX = [83.15, 17.60, 83.45, 17.85]


def search_scenes(bbox, days_back=30, max_cloud=30):
    end = date.today()
    start = end - timedelta(days=days_back)
    client = Client.open(STAC_URL)
    search = client.search(
        collections=["sentinel-2-l2a"],
        bbox=bbox,
        datetime=f"{start.isoformat()}/{end.isoformat()}",
        query={"eo:cloud_cover": {"lt": max_cloud}},
        max_items=20,
    )
    return sorted(search.items(), key=lambda i: i.properties["eo:cloud_cover"])


if __name__ == "__main__":
    items = search_scenes(VIZAG_BBOX, days_back=45)
    print(f"Found {len(items)} scenes")
    for it in items[:5]:
        print(it.id, it.datetime.date(), f"cloud={it.properties['eo:cloud_cover']:.1f}%")
    if items:
        print("\nAsset keys on first scene:")
        for k, a in items[0].assets.items():
            print(f"  {k:12} {a.href}")
def tile_of(item):
    return item.id.split("_")[5]   # e.g. T44QQE


def search_between(bbox, start, end, max_cloud=30):
    client = Client.open(STAC_URL)
    search = client.search(
        collections=["sentinel-2-l2a"],
        bbox=bbox,
        datetime=f"{start.isoformat()}/{end.isoformat()}",
        query={"eo:cloud_cover": {"lt": max_cloud}},
        max_items=50,
    )
    items = sorted(search.items(), key=lambda i: i.properties["eo:cloud_cover"])
    seen, out = set(), []
    for it in items:                       # dedupe duplicate processings of the same pass
        key = (it.datetime.date(), tile_of(it))
        if key not in seen:
            seen.add(key)
            out.append(it)
    return out