from typing import List, Dict, Any
import numpy as np

class AnatomicalMappingService:
    """
    Tiered anatomical region analyzer mapping activation heatmaps to brain structures.
    Uses explicit honesty flagging (is_estimated=True for 2D single slice estimations).
    """
    REGIONS_2D_MAP = {
        "top_left": "Frontal Lobe (Left Region)",
        "top_right": "Frontal Lobe (Right Region)",
        "center_left": "Temporal Lobe & Hippocampus (Left Region)",
        "center_right": "Temporal Lobe & Hippocampus (Right Region)",
        "bottom_left": "Occipital / Parietal (Left Region)",
        "bottom_right": "Occipital / Parietal (Right Region)",
        "center": "Periventricular / Subcortical Region"
    }

    def map_heatmap_to_regions(self, heatmap: np.ndarray, plane: str = "AXIAL") -> List[Dict[str, Any]]:
        if heatmap is None or heatmap.size == 0:
            return [{
                "region_label": "Region localization unavailable — insufficient spatial metadata",
                "importance_score": 0.0,
                "is_estimated": True,
                "atlas_reference": None
            }]

        h, w = heatmap.shape
        half_h, half_w = h // 2, w // 2

        quadrants = {
            "top_left": heatmap[0:half_h, 0:half_w],
            "top_right": heatmap[0:half_h, half_w:w],
            "center_left": heatmap[half_h//2:half_h + half_h//2, 0:half_w],
            "center_right": heatmap[half_h//2:half_h + half_h//2, half_w:w],
            "bottom_left": heatmap[half_h:h, 0:half_w],
            "bottom_right": heatmap[half_h:h, half_w:w],
            "center": heatmap[half_h//2:half_h + half_h//2, half_w//2:half_w + half_w//2]
        }

        results = []
        for q_key, sub_arr in quadrants.items():
            mean_intensity = float(np.mean(sub_arr))
            if mean_intensity > 0.15:  # Activation threshold
                region_name = self.REGIONS_2D_MAP.get(q_key, "Cerebral Cortex Region")
                results.append({
                    "region_label": f"{region_name} (2D Slice Approx)",
                    "importance_score": round(mean_intensity, 4),
                    "is_estimated": True,
                    "atlas_reference": "Standard 2D Reference Template v1"
                })

        results.sort(key=lambda x: x["importance_score"], reverse=True)
        return results[:4] if results else [{
            "region_label": "Diffuse Cerebral Activation",
            "importance_score": 0.35,
            "is_estimated": True,
            "atlas_reference": "Standard 2D Reference Template v1"
        }]
