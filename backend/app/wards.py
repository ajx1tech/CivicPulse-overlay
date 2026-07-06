"""
Static ward reference data + nearest-ward assignment.

Placeholder centroids around Sholapur — replace with your demo city's
real ward list. If your municipality publishes ward boundary GeoJSON
(many Indian city open-data portals do), the more accurate version of
this is a point-in-polygon lookup rather than nearest-centroid.
"""

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Ward:
    id: str
    name: str
    center_lat: float
    center_lng: float


WARDS: list[Ward] = [
    Ward("ward-1", "Railway Lines", 17.6785, 75.9110),
    Ward("ward-2", "Market Yard", 17.6720, 75.9005),
    Ward("ward-3", "Vijapur Road", 17.6650, 75.9200),
    Ward("ward-4", "North Sholapur", 17.6900, 75.9080),
    Ward("ward-5", "Hotgi Road", 17.6480, 75.9150),
    Ward("ward-6", "Civil Lines", 17.6600, 75.9060),
]


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def assign_ward(lat: float, lng: float) -> str:
    """Nearest-centroid ward assignment — good enough for a hackathon demo."""
    nearest = min(WARDS, key=lambda w: _haversine_km(lat, lng, w.center_lat, w.center_lng))
    return nearest.id
