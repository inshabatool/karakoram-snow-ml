var shigarFC   = ee.FeatureCollection("projects/msnust/assets/shigar");
var shigarGeom = shigarFC.geometry();
 
var startYear = 2000;
var endYear   = 2025;
 
var era5Land = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR')
  .filterDate(startYear + '-01-01', endYear + '-12-31')
  .filterBounds(shigarGeom)
  .select(['temperature_2m', 'total_precipitation_sum']);
 
var yearList  = ee.List.sequence(startYear, endYear);
var monthList = ee.List.sequence(1, 12);
var allMonthDates = yearList.map(function(y) {
  return monthList.map(function(m) {
    return ee.Date.fromYMD(y, m, 1);
  });
}).flatten();
 
var monthlyStats = allMonthDates.map(function(dateMillis) {
  var startDate = ee.Date(dateMillis);
  var endDate   = startDate.advance(1, 'month');
 
  var filtered = era5Land.filterDate(startDate, endDate);
 
  var tempImg = ee.Image(
    ee.Algorithms.If(
      filtered.size().gt(0),
      filtered.select('temperature_2m').mean().subtract(273.15),
      ee.Image.constant(-9999).rename('temperature_2m').toFloat()
    )
  );
 
  var precipImg = ee.Image(
    ee.Algorithms.If(
      filtered.size().gt(0),
      filtered.select('total_precipitation_sum').sum().multiply(1000),
      ee.Image.constant(-9999).rename('total_precipitation_sum').toFloat()
    )
  );
 
  var combined = tempImg.rename('temperature_2m')
                        .addBands(precipImg.rename('total_precipitation_sum'));
 
  var stats = combined.reduceRegion({
    reducer:    ee.Reducer.mean(),
    geometry:   shigarGeom,
    scale:      11132,
    maxPixels:  1e10,
    bestEffort: true
  });
 
  var temperature = ee.Algorithms.If(
    stats.contains('temperature_2m'),
    stats.get('temperature_2m'), -9999
  );
  var precipitation = ee.Algorithms.If(
    stats.contains('total_precipitation_sum'),
    stats.get('total_precipitation_sum'), -9999
  );
 
  return ee.Feature(null, {
    'year':          startDate.get('year'),
    'month':         startDate.get('month'),
    'date_str':      startDate.format('YYYY-MM'),
    'temperature':   temperature,
    'precipitation': precipitation
  });
});
 
var monthlyFC = ee.FeatureCollection(monthlyStats);
print('Shigar — Total months (expect 312):', monthlyFC.size());
print('Shigar — Preview first 3:', monthlyFC.limit(3));
 
Export.table.toDrive({
  collection:  monthlyFC,
  description: 'monthly_era5_temp_precip_shigar_2000_2025',
  folder:      'Karakoram_ML_Analysis',
  fileFormat:  'CSV',
  selectors:   ['year', 'month', 'date_str', 'temperature', 'precipitation']
});
 
print('Shigar export ready. Tasks tab → RUN.');
