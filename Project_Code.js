//STUDY AREA (Karachi Districts)
var karachiDistricts = ['Karachi Central District', 'Karachi East District',
    'Karachi South District', 'Karachi West District', 'Malir District'];
var studyArea = ee.FeatureCollection("FAO/GAUL/2015/level2")
    .filter(ee.Filter.inList('ADM2_NAME', karachiDistricts));
Map.centerObject(studyArea, 11);

//1. USER INTERFACE
//1a. Threshold Sliders
//Population
var popThresh = ui.Slider({ min: 50, max: 700, value: 300, step: 10, style: { stretch: 'horizontal' } });
//Temperature
var tempMin = ui.Slider({ min: 15, max: 30, value: 19, step: 1, style: { stretch: 'horizontal' } });
var tempMax = ui.Slider({ min: 40, max: 55, value: 50, step: 1, style: { stretch: 'horizontal' } });
//Slope
var slopeThresh = ui.Slider({ min: 5, max: 30, value: 15, step: 1, style: { stretch: 'horizontal' } });
//NDVI
var ndviThresh = ui.Slider({ min: 0.2, max: 0.8, value: 0.5, step: 0.05, style: { stretch: 'horizontal' } });

//1b. Weight Sliders
var ndviWeight = ui.Slider({ min: 0, max: 100, value: 20, step: 1, style: { stretch: 'horizontal' } });
var landWeight = ui.Slider({ min: 0, max: 100, value: 20, step: 1, style: { stretch: 'horizontal' } });
var lstWeight = ui.Slider({ min: 0, max: 100, value: 25, step: 1, style: { stretch: 'horizontal' } });
var slopeWeight = ui.Slider({ min: 0, max: 100, value: 15, step: 1, style: { stretch: 'horizontal' } });
var popWeight = ui.Slider({ min: 0, max: 100, value: 20, step: 1, style: { stretch: 'horizontal' } });

//1c. ESA WorldCover Score Sliders
var scoreShrub = ui.Slider({ min: 0, max: 1, value: 0.7, step: 0.1, style: { stretch: 'horizontal' } });
var scoreGrass = ui.Slider({ min: 0, max: 1, value: 0.9, step: 0.1, style: { stretch: 'horizontal' } });
var scoreCrop = ui.Slider({ min: 0, max: 1, value: 0.5, step: 0.1, style: { stretch: 'horizontal' } });
var scoreBuilt = ui.Slider({ min: 0, max: 1, value: 0.3, step: 0.1, style: { stretch: 'horizontal' } });
var scoreBare = ui.Slider({ min: 0, max: 1, value: 1.0, step: 0.1, style: { stretch: 'horizontal' } });
var scoreWetland = ui.Slider({ min: 0, max: 1, value: 0.2, step: 0.1, style: { stretch: 'horizontal' } });
var scoreMangrove = ui.Slider({ min: 0, max: 1, value: 0.1, step: 0.1, style: { stretch: 'horizontal' } });
var scoreMoss = ui.Slider({ min: 0, max: 1, value: 0.3, step: 0.1, style: { stretch: 'horizontal' } });



//Calculate Button
var calculateBtn = ui.Button({
    label: '▶ Calculate Optimal Sites',
    style: { stretch: 'horizontal', color: 'green', border: '2px solid green', fontWeight: 'bold' },
    onClick: runSuitabilityModel
});

//Title
var title = ui.Label({
    value: '🌲 Priority Plantation Sites in Karachi',
    style: { fontWeight: 'bold', fontSize: '20px', margin: '10px 5px' }
});

//About Panel
var aboutPanel = ui.Panel({
    widgets: [
        ui.Label('ℹ️ About This App', { fontWeight: 'bold', fontSize: '14px', margin: '6px 0 4px' }),
        ui.Label(
            'The app identifies the priority plantation sites in Karachi based on the following factors: ' +
            'vegetation (NDVI), land surface temperature (LST), land cover, slope, and population density.',
            { fontSize: '11px', color: '#444' }
        ),
        ui.Label('How to Use:', { fontWeight: 'bold', fontSize: '12px', margin: '6px 0 2px' }),
        ui.Label(
            'Step 1 (Thresholds): Adjust the sliders to define what conditions need trees the most. ' +
            'For example, you can set the maximum temperature or population to focus on the hottest, most crowded areas.\n\n' +
            'Step 2 (Weights): Use the weight sliders to decide which factors are most important. ' +
            'If you only care about temperature, set its weight to 100 and the others to 0.\n\n' +
            'Step 3: Click the "Calculate Optimal Sites" button to see the map update!',
            { fontSize: '11px', color: '#444', whiteSpace: 'pre-wrap' }
        ),
        ui.Label('Datasets Used (GEE Catalog):', { fontWeight: 'bold', fontSize: '12px', margin: '6px 0 2px' }),
        ui.Label(
            '• Vegetation (NDVI): Sentinel-2 SR Harmonized (COPERNICUS/S2_SR_HARMONIZED)\n' +
            '• Temperature (LST): Landsat 8 Level 2, Collection 2 (LANDSAT/LC08/C02/T1_L2)\n' +
            '• Land Cover: ESA WorldCover 10m v200 (ESA/WorldCover/v200)\n' +
            '• Elevation/Slope: SRTM Digital Elevation 30m (USGS/SRTMGL1_003)\n' +
            '• Population: WorldPop 2020 (WorldPop/GP/100m/pop)\n' +
            '• Boundaries: FAO GAUL Level 2 (FAO/GAUL/2015/level2)',
            { fontSize: '11px', color: '#666', whiteSpace: 'pre-wrap' }
        )
    ],
    style: { margin: '8px 0 0' }
});

//Main Panel
var panel = ui.Panel({
    widgets: [
        title,
        aboutPanel,
        ui.Label('Set thresholds, adjust weights, then click Calculate.', { fontSize: '12px', color: '#555' }),

        //SECTION 1: ALL THRESHOLDS
        ui.Label('━━━ THRESHOLDS ━━━', { fontWeight: 'bold', margin: '10px 0 2px' }),

        ui.Label('1. Vegetation (NDVI) Cutoff:'),
        ui.Label('Sets the limit for what is considered "already green". Lower this slider to focus only on completely barren, plantless areas.', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        ndviThresh,

        ui.Label('2. Temperature Minimum (°C):'),
        ui.Label('Sets the baseline heat. Raise this slider to ignore cooler areas and focus only on the hottest neighborhoods.', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        tempMin,

        ui.Label('3. Temperature Maximum (°C):'),
        ui.Label('Sets the extreme heat level. Any area hotter than this number gets the absolute highest priority for tree planting.', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        tempMax,

        ui.Label('4. Slope Maximum (°):'),
        ui.Label('Sets the maximum steepness for planting. Lower this slider if you only want to plant on completely flat ground.', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        slopeThresh,

        ui.Label('5. Population Maximum (per pixel):'),
        ui.Label('Sets the crowding limit. Any area with more people than this number gets the highest priority (giving shade to the most people).', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        popThresh,

        ui.Label('6. Land Type Suitability (0 = bad, 1 = perfect):'),
        ui.Label('Set how suitable each land type is. Note: If you set a score to 0, that land type is completely ignored (Final Score = 0) even if other factors are high.', { fontSize: '10px', color: '#666', margin: '-4px 0 4px 8px' }),
        ui.Label('Shrubland (ESA WorldCover band: 20):', { fontSize: '11px', margin: '4px 0 0 8px' }), scoreShrub,
        ui.Label('Grassland (ESA WorldCover band: 30):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreGrass,
        ui.Label('Cropland (ESA WorldCover band: 40):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreCrop,
        ui.Label('Built-up (ESA WorldCover band: 50):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreBuilt,
        ui.Label('Bare / Sparse (ESA WorldCover band: 60):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreBare,
        ui.Label('Wetland (ESA WorldCover band: 90):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreWetland,
        ui.Label('Mangroves (ESA WorldCover band: 95):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreMangrove,
        ui.Label('Moss / Lichen (ESA WorldCover band: 100):', { fontSize: '11px', margin: '0 0 0 8px' }), scoreMoss,

        // Hard Constraints
        ui.Label('━━ HARD CONSTRAINTS (locked/users cannot change) ━━', { fontWeight: 'bold', margin: '8px 0 2px', color: '#b00' }),
        ui.Label('🔒 Tree Cover (10) = 0.0 — already forested', { color: '#999', fontSize: '11px' }),
        ui.Label('🔒 Snow / Ice (70) = 0.0 — cannot plant', { color: '#999', fontSize: '11px' }),
        ui.Label('🔒 Water (80) = 0.0 — cannot plant', { color: '#999', fontSize: '11px' }),

        //SECTION 2: ALL WEIGHTS
        ui.Label('━━━ WEIGHTS (auto-normalized) ━━━', { fontWeight: 'bold', margin: '10px 0 2px' }),
        ui.Label('NDVI Weight:'), ndviWeight,
        ui.Label('Land Cover Weight:'), landWeight,
        ui.Label('Temperature Weight:'), lstWeight,
        ui.Label('Slope Weight:'), slopeWeight,
        ui.Label('Population Weight:'), popWeight,

        calculateBtn
    ],
    style: { width: '330px' }
});

ui.root.widgets().add(panel);

// 2. CARTOGRAPHIC MODEL
function runSuitabilityModel() {
    Map.layers().reset();
    Map.centerObject(studyArea, 11);

    // Read all threshold values from UI
    var T_ndvi = ndviThresh.getValue();
    var T_tmin = tempMin.getValue();
    var T_tmax = tempMax.getValue();
    var T_slope = slopeThresh.getValue();
    var T_pop = popThresh.getValue();

    //NDVI Suitability [0,1]
    var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
        .filterBounds(studyArea)
        .filterDate('2023-01-01', '2023-12-31')
        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
        .median()
        .clip(studyArea);

    //Band Arithmetic
    var ndvi = s2.normalizedDifference(['B8', 'B4']).rename('NDVI');

    //Reclass NDVI
    var s_ndvi = ndvi.subtract(T_ndvi).multiply(-1).divide(T_ndvi)
        .where(ndvi.lt(0), 0)
        .where(ndvi.gt(T_ndvi), 0)
        .clamp(0, 1);

    //Land Cover Suitability [0,1]
    var esa = ee.ImageCollection('ESA/WorldCover/v200')
        .filterBounds(studyArea)
        .first()
        .clip(studyArea);

    //Reclass Land Cover
    var s_land = esa.remap(
        [10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100],
        [0,
            scoreShrub.getValue(),
            scoreGrass.getValue(),
            scoreCrop.getValue(),
            scoreBuilt.getValue(),
            scoreBare.getValue(),
            0,
            0,
            scoreWetland.getValue(),
            scoreMangrove.getValue(),
            scoreMoss.getValue()
        ],
        0
    ).divide(10).multiply(10); // Force float precision

    //Temperature Suitability [0,1]
    var l8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
        .filterBounds(studyArea)
        .filterDate('2023-05-01', '2023-09-30')
        .median()
        .clip(studyArea);

    //Thermal Band conversion to Celsius
    var lst = l8.select('ST_B10').multiply(0.00341802).add(149.0).subtract(273.15).rename('LST');

    //Reclass Temperature
    var tempRange = T_tmax - T_tmin;
    var s_lst = lst.subtract(T_tmin).divide(tempRange)
        .where(lst.lt(T_tmin), 0)
        .where(lst.gt(T_tmax), 1)
        .clamp(0, 1);

    //Slope Suitability [0,1]
    var dem = ee.Image('USGS/SRTMGL1_003').clip(studyArea);

    //Slope calculation
    var slope = ee.Terrain.slope(dem);

    //Reclass Slope
    var s_slope = slope.subtract(T_slope).multiply(-1).divide(T_slope)
        .where(slope.gt(T_slope), 0)
        .clamp(0, 1);

    //Population Suitability [0,1]
    var pop = ee.ImageCollection("WorldPop/GP/100m/pop")
        .filterBounds(studyArea)
        .filterDate('2020-01-01', '2020-12-31')
        .mosaic()
        .clip(studyArea);

    //Reclass Population
    var s_pop = pop.divide(T_pop)
        .where(pop.gt(T_pop), 1)
        .clamp(0, 1);

    // MAP ALGEBRA: Weighted Sum
    // Normalize weights so they sum to 1.0
    var rW = ndviWeight.getValue();
    var rL = landWeight.getValue();
    var rT = lstWeight.getValue();
    var rS = slopeWeight.getValue();
    var rP = popWeight.getValue();
    var total = rW + rL + rT + rS + rP;

    var wN = rW / total;
    var wL = rL / total;
    var wT = rT / total;
    var wS = rS / total;
    var wP = rP / total;

    //if else condition and map algebra
    var finalScore = s_ndvi.multiply(wN)
        .add(s_land.multiply(wL))
        .add(s_lst.multiply(wT))
        .add(s_slope.multiply(wS))
        .add(s_pop.multiply(wP));

    //zero out where land-score is 0
    finalScore = finalScore.where(s_land.eq(0), 0);
    var displayLayer = finalScore.updateMask(finalScore.gt(0));

    //Maps
    var visParams = {
        min: 0,
        max: 1,
        palette: ['red', 'orange', 'yellow', 'lightgreen', 'darkgreen']
    };

    Map.addLayer(s_land.eq(0).selfMask(), { palette: ['#111111'] }, 'Hard Constraints (Water/Snow/Trees)', true, 0.5);
    Map.addLayer(displayLayer, visParams, '🌲 Plantation Priority Score [0–1]');

    // Print normalized weights
    print('Normalized Weights → NDVI:', wN.toFixed(2), 'Land:', wL.toFixed(2),
        'Temp:', wT.toFixed(2), 'Slope:', wS.toFixed(2), 'Pop:', wP.toFixed(2));

    // LEGEND
    if (typeof legendPanel !== 'undefined') {
        Map.remove(legendPanel);
    }

    legendPanel = ui.Panel({ style: { position: 'bottom-right', padding: '6px 10px' } });

    legendPanel.add(ui.Label('Plantation Priority', { fontWeight: 'bold', fontSize: '13px', margin: '0 0 4px' }));

    var colors = ['red', 'orange', 'yellow', 'lightgreen', 'darkgreen'];
    var labels = ['0.0 — Low', '0.25', '0.5 — Mid', '0.75', '1.0 — High'];

    for (var i = 0; i < colors.length; i++) {
        var row = ui.Panel({ layout: ui.Panel.Layout.flow('horizontal'), style: { margin: '0' } });
        row.add(ui.Label('', { backgroundColor: colors[i], padding: '8px 16px', margin: '2px 6px 2px 0' }));
        row.add(ui.Label(labels[i], { fontSize: '11px', margin: '4px 0' }));
        legendPanel.add(row);
    }

    // Add constraints(unplantable land)
    var constraintRow = ui.Panel({ layout: ui.Panel.Layout.flow('horizontal'), style: { margin: '0' } });
    constraintRow.add(ui.Label('', { backgroundColor: '#111111', padding: '8px 16px', margin: '2px 6px 2px 0' }));
    constraintRow.add(ui.Label('Unplantable', { fontSize: '11px', margin: '4px 0' }));
    legendPanel.add(constraintRow);

    Map.add(legendPanel);
}

var legendPanel;
