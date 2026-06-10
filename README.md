# Priority Plantation Sites in Karachi

This project uses satellite data and GIS to find the best places to plant trees in Karachi. It runs on Google Earth Engine and scores every area on a scale from 0 to 1. A score close to 1 means that area badly needs trees. A score of 0 means planting is either not needed or not possible there (like water or existing forest).

The user controls everything through sliders. You can set your own thresholds (what counts as "too hot" or "too crowded") and weights (which factor matters more to you). After that you click a button and the map updates.

---

## Cartographic Model

Below is the full cartographic model showing how the data flows from raw satellite datasets to the final priority map:

![Cartographic Model](Cartographic%20Model.png)

### How to read this diagram

The diagram shows 6 input datasets across the top:

1. **WorldPop** — population density data
2. **ESA WorldCover** — land cover classification (grass, water, buildings, etc.)
3. **SRTM DEM** — elevation data used to calculate slope
4. **Landsat 8** — thermal satellite used for land surface temperature
5. **Sentinel-2** — optical satellite used for vegetation index (NDVI)
6. **FAO GAUL Layer** — administrative boundary of Karachi used to clip all datasets

Each dataset goes through the following steps:

- **Clip**: The data is cut to fit inside the Karachi boundary only.
- **Processing**: Some datasets need extra steps. For example, Landsat 8 needs band arithmetic to convert thermal bands to temperature in Celsius. Sentinel-2 needs NDVI calculation. SRTM DEM needs slope calculation. Landsat 8 and Sentinel-2 also use a median composite to reduce cloud noise.
- **Reclass**: Each processed layer is then reclassified into a suitability score from 0 to 1. This is where the user-defined thresholds are applied.

After reclassification, all five suitability layers (NDVI, Temperature, Slope, Population, Land Cover) are combined using **Map Algebra**. The weights that the user set decide how much each layer contributes to the final score.

There is one hard rule: if the land cover score is 0 (meaning the land is water, snow, or existing tree cover), the final score is forced to 0 no matter what the other scores say.

The output is the **Priority Sites for Karachi [0,1]** map.

---

## General Criteria

These are the five factors the system uses to decide where trees should be planted:

1. **Low Vegetation (NDVI)**: Areas with less existing vegetation need trees the most. If an area already has a lot of greenery, planting more trees there is not a priority.

2. **High Population Density**: Crowded neighborhoods need more urban greening. Trees provide shade and help cool down densely populated zones.

3. **High Land Surface Temperature (LST)**: Hotter areas urgently need tree cover to reduce thermal stress and cool the surrounding environment. The hotter the area, the higher the priority.

4. **Gentle Slope**: Flat terrain is easier and more practical for planting operations. Heavy machinery and infrastructure work better on flat land. Very steep slopes are not suitable.

5. **Plantable Land Cover**: The physical land type must be able to support trees. Surfaces like permanent water bodies, snow/ice, and existing dense tree cover are completely excluded. These act as hard constraints and are removed from the analysis entirely.

---

## Refined Criteria (Scoring Formulas)

Each factor is converted into a continuous score between 0 and 1 using the formulas below. The user sets the threshold values (like T-ndvi, T-tmin, T-tmax, etc.) through the app's sliders.

### NDVI Score

Source: Sentinel-2 satellite. The threshold **T-ndvi** is set by the user.

- If NDVI is less than 0 (water reflection artifacts): **Score = 0**
- If NDVI is between 0 and T-ndvi: **Score = (T-ndvi - NDVI) / T-ndvi**
- If NDVI is greater than T-ndvi (already has enough vegetation): **Score = 0**

In simple words: the less vegetation an area has, the higher the score. But if the NDVI value is negative (which usually means water), the score is set to 0 because you cannot plant trees on water.

### Temperature Score

Source: Landsat 8 satellite. The thresholds **T-tmin** and **T-tmax** are set by the user.

- If LST is less than T-tmin (below the baseline heat): **Score = 0**
- If LST is between T-tmin and T-tmax: **Score = (LST - T-tmin) / (T-tmax - T-tmin)**
- If LST is greater than T-tmax (extreme heat emergency): **Score = 1**

In simple words: areas that are cooler than the minimum threshold do not need trees for cooling, so they score 0. Areas between the min and max get a proportional score. Areas hotter than the max limit get the highest score of 1 because they desperately need shade.

### Slope Score

Source: SRTM DEM. The threshold **T-slope** is set by the user.

- If slope is greater than T-slope (too steep): **Score = 0**
- If slope is less than or equal to T-slope: **Score = (T-slope - slope) / T-slope**

In simple words: flatter land scores higher because it is easier to plant on. If the slope exceeds the user's limit, it scores 0 because it is too steep for planting.

### Population Score

Source: WorldPop dataset. The threshold **T-pop** is set by the user.

- If population is greater than T-pop: **Score = 1**
- If population is less than or equal to T-pop: **Score = population / T-pop**

In simple words: more crowded areas score higher because more people will benefit from tree planting. If the population exceeds the user's limit, the score maxes out at 1.

### Land Cover Score

Source: ESA WorldCover.

Users set scores for 8 plantable land types using sliders (values from 0.0 to 1.0):
- Shrubland
- Grassland
- Cropland
- Built-up
- Bare / Sparse Vegetation
- Wetland
- Mangroves
- Moss / Lichen

Three land types are locked at 0 and the user cannot change them. These are hard constraints:
- Tree Cover = 0 (already forested)
- Snow / Ice = 0 (cannot plant)
- Water = 0 (cannot plant)

If the land cover score is 0, the entire final score for that pixel is forced to 0.

---

## Final Score (Map Algebra)

After all five suitability scores are calculated, they are combined using a weighted sum. The weights are set by the user and are automatically normalized so they add up to 1.

```
Final Score = (W1 × NDVI Score) + (W2 × Temp Score) + (W3 × Slope Score) + (W4 × Pop Score) + (W5 × Land Cover Score)
```

Where W1, W2, W3, W4, and W5 are the normalized weights.

**Hard constraint rule**: If the Land Cover Score = 0, then the Final Score is forced to 0 regardless of all other scores.

---

## Datasets Used

| Dataset | Source | What it provides |
|---------|--------|-----------------|
| Sentinel-2 SR Harmonized | COPERNICUS/S2_SR_HARMONIZED | Vegetation index (NDVI) |
| Landsat 8 Level 2 | LANDSAT/LC08/C02/T1_L2 | Land surface temperature |
| SRTM DEM 30m | USGS/SRTMGL1_003 | Elevation and slope |
| WorldPop 2020 | WorldPop/GP/100m/pop | Population density |
| ESA WorldCover v200 | ESA/WorldCover/v200 | Land cover classification |
| FAO GAUL Level 2 | FAO/GAUL/2015/level2 | Karachi district boundaries |

---

## How to Run

1. Open the [Google Earth Engine Code Editor](https://code.earthengine.google.com).
2. Create a new script.
3. Copy everything from `Project_Code.js` and paste it into the editor.
4. Click **Run**.
5. Use the sliders on the left panel to adjust thresholds and weights.
6. Click **Calculate Optimal Sites** to generate the map.
