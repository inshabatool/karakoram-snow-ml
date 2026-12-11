// ---- Study Area ----
var karakoramFC   = ee.FeatureCollection("projects/msnust/assets/karakoram");
var karakoramGeom = karakoramFC.geometry();
 
// ---- Date Range ----
var startYear = 2000;
var endYear   = 2025;
 
// ---- Load MODIS MOD10A1 (Collection 6.1) ----
var modisSnow = ee.ImageCollection('MODIS/061/MOD10A1')
  .filterDate(startYear + '-01-01', endYear + '-12-31')
  .filterBounds(karakoramGeom)
  .select('NDSI_Snow_Cover');
 
// Mask fill/invalid values — valid range is 0–100 (snow %)
// Values > 100 are special flags (200=missing, 237=ocean, 239=lake, etc.)
function maskSnow(img) {
  var validMask = img.gte(0).and(img.lte(100));
  return img.updateMask(validMask).toFloat();
}
var maskedSnow = modisSnow.map(maskSnow);
 
// ================================================================
// Build explicit Year × Month date list
// (More reliable than ee.List.sequence on date differences)
// ================================================================
var yearList  = ee.List.sequence(startYear, endYear);
var monthList = ee.List.sequence(1, 12);
 
var allMonthDates = yearList.map(function(y) {
  return monthList.map(function(m) {
    return ee.Date.fromYMD(y, m, 1);
  });
}).flatten();
 
// ================================================================
// For each month: compute mean snow cover over Karakoram
// ================================================================
var monthlyStats = allMonthDates.map(function(dateMillis) {
  var startDate = ee.Date(dateMillis);
  var endDate   = startDate.advance(1, 'month');
 
  // Daily images in this month → mean composite
  var monthlyImg = maskedSnow
    .filterDate(startDate, endDate)
    .mean(); // band name stays 'NDSI_Snow_Cover'
 
  // Simple ee.Reducer.mean() → key = 'NDSI_Snow_Cover' (not '_mean')
  var stats = monthlyImg.reduceRegion({
    reducer:    ee.Reducer.mean(),
    geometry:   karakoramGeom,
    scale:      500,       // MODIS native resolution
    maxPixels:  1e10,
    bestEffort: true       // avoids out-of-memory on large regions
  });
 
  // Safe extraction — handle months with NO valid pixels
  // ee.Algorithms.If checks whether the key exists before accessing it
  var snowCover = ee.Algorithms.If(
    stats.contains('NDSI_Snow_Cover'),   // does the key exist?
    stats.get('NDSI_Snow_Cover'),         // YES → use value (0–100)
    -9999                                 // NO  → fill value (filter in Python)
  );
 
  // Count valid pixel fraction (optional but useful for QA)
  var pixelCount = monthlyImg.reduceRegion({
    reducer:    ee.Reducer.count(),
    geometry:   karakoramGeom,
    scale:      500,
    maxPixels:  1e10,
    bestEffort: true
  });
  var nPixels = ee.Algorithms.If(
    pixelCount.contains('NDSI_Snow_Cover'),
    pixelCount.get('NDSI_Snow_Cover'),
    0
  );
 
  return ee.Feature(null, {
    'year':        startDate.get('year'),
    'month':       startDate.get('month'),
    'date_str':    startDate.format('YYYY-MM'),
    'snow_cover':  snowCover,   // mean snow cover 0–100 (%), -9999 if no data
    'n_pixels':    nPixels      // number of valid pixels (QA flag)
  });
});
 
var monthlyFC = ee.FeatureCollection(monthlyStats);

// Optional: Quick check in Console before exporting
print('Total months:', monthlyFC.size());
print('First 3 records (preview):', monthlyFC.limit(3));

// EXPORT TO GOOGLE DRIVE
Export.table.toDrive({
  collection:  monthlyFC,
  description: 'monthly_snow_cover_karakoram_2000_2025',
  folder:      'Karakoram_ML_Analysis',   // folder in your Drive
  fileFormat:  'CSV',
  selectors:   ['year', 'month', 'date_str', 'snow_cover', 'n_pixels']
});
 
print('Export task submitted. Go to Tasks tab and click RUN.');
