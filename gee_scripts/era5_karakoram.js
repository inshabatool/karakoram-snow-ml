// ---- Study Area ----
var karakoramFC   = ee.FeatureCollection("projects/msnust/assets/karakoram");
var karakoramGeom = karakoramFC.geometry();
 
// ---- Date Range ----
var startYear = 2000;
var endYear   = 2025;
 
// ---- Load ERA5-Land Daily Aggregates ----
// Select both bands at once — extract in one pass per month
var era5Land = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR')
  .filterDate(startYear + '-01-01', endYear + '-12-31')
  .filterBounds(karakoramGeom)
  .select(['temperature_2m', 'total_precipitation_sum']);
 
// ---- Month list (same pattern as snow cover script) ----
var yearList  = ee.List.sequence(startYear, endYear);
var monthList = ee.List.sequence(1, 12);
var allMonthDates = yearList.map(function(y) {
  return monthList.map(function(m) {
    return ee.Date.fromYMD(y, m, 1);
  });
}).flatten();
 
// ================================================================
// Monthly Aggregation
// Temperature:   mean of daily means  (K → °C)
// Precipitation: sum of daily totals  (m → mm)
// ================================================================
var monthlyStats = allMonthDates.map(function(dateMillis) {
  var startDate = ee.Date(dateMillis);
  var endDate   = startDate.advance(1, 'month');
 
  var filtered = era5Land.filterDate(startDate, endDate);
 
  // --- Temperature: monthly mean, convert K → °C ---
  // ERA5-Land is a reanalysis (no gaps), but safe-guard included anyway
  var tempImg = ee.Image(
    ee.Algorithms.If(
      filtered.size().gt(0),
      filtered.select('temperature_2m').mean().subtract(273.15),
      ee.Image.constant(-9999).rename('temperature_2m').toFloat()
    )
  );
 
  // --- Precipitation: monthly total, convert m → mm ---
  // SUM daily values (not mean) — gives total monthly accumulation
  var precipImg = ee.Image(
    ee.Algorithms.If(
      filtered.size().gt(0),
      filtered.select('total_precipitation_sum').sum().multiply(1000),
      ee.Image.constant(-9999).rename('total_precipitation_sum').toFloat()
    )
  );
 
  // Combine both into one image for a single reduceRegion call
  var combined = tempImg.rename('temperature_2m')
                        .addBands(precipImg.rename('total_precipitation_sum'));
 
  // Reduce over Karakoram geometry
  // ERA5-Land native resolution is ~11 km (0.1°)
  var stats = combined.reduceRegion({
    reducer:    ee.Reducer.mean(),
    geometry:   karakoramGeom,
    scale:      11132,     // ERA5-Land native ~11 km
    maxPixels:  1e10,
    bestEffort: true
  });
 
  // Safe extraction (consistent with snow cover script)
  var temperature = ee.Algorithms.If(
    stats.contains('temperature_2m'),
    stats.get('temperature_2m'),
    -9999
  );
 
  var precipitation = ee.Algorithms.If(
    stats.contains('total_precipitation_sum'),
    stats.get('total_precipitation_sum'),
    -9999
  );
 
  return ee.Feature(null, {
    'year':          startDate.get('year'),
    'month':         startDate.get('month'),
    'date_str':      startDate.format('YYYY-MM'),
    'temperature':   temperature,    // °C
    'precipitation': precipitation   // mm / month
  });
});
 
// ================================================================
// Sanity checks — verify in Console before exporting
// ================================================================
var monthlyFC = ee.FeatureCollection(monthlyStats);
 
print('Total months (expect 312):', monthlyFC.size());
print('Preview first 3 rows:', monthlyFC.limit(3));
 
// Quick range check — catch unit conversion errors
// Temperature should be roughly -10 to +15 °C for Karakoram
// Precipitation should be 0–200 mm/month
print('Jan 2000 (first record):', monthlyFC.first());
 
// ================================================================
// Export to Google Drive
// Tasks tab → click RUN on the task
// ================================================================
Export.table.toDrive({
  collection:  monthlyFC,
  description: 'monthly_era5_temp_precip_karakoram_2000_2025',
  folder:      'Karakoram_ML_Analysis',
  fileFormat:  'CSV',
  selectors:   ['year', 'month', 'date_str', 'temperature', 'precipitation']
});
 
print('Export task ready. Tasks tab → RUN.');
