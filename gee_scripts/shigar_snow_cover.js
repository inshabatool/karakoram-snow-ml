var shigarFC   = ee.FeatureCollection("projects/msnust/assets/shigar");
var shigarGeom = shigarFC.geometry();
 
var startYear = 2000;
var endYear   = 2025;
 
var modisSnow = ee.ImageCollection('MODIS/061/MOD10A1')
  .filterDate(startYear + '-01-01', endYear + '-12-31')
  .filterBounds(shigarGeom)
  .select('NDSI_Snow_Cover');
 
function maskSnow(img) {
  var validMask = img.gte(0).and(img.lte(100));
  return img.updateMask(validMask).toFloat();
}
var maskedSnow = modisSnow.map(maskSnow);
 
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
 
  var filtered   = maskedSnow.filterDate(startDate, endDate);
  var monthlyImg = ee.Image(
    ee.Algorithms.If(
      filtered.size().gt(0),
      filtered.mean(),
      ee.Image.constant(-9999).rename('NDSI_Snow_Cover').toFloat()
    )
  );
 
  var stats = monthlyImg.reduceRegion({
    reducer:    ee.Reducer.mean(),
    geometry:   shigarGeom,
    scale:      500,
    maxPixels:  1e10,
    bestEffort: true
  });
 
  var snowCover = ee.Algorithms.If(
    stats.contains('NDSI_Snow_Cover'),
    stats.get('NDSI_Snow_Cover'),
    -9999
  );
 
  var pixelCount = monthlyImg.reduceRegion({
    reducer:    ee.Reducer.count(),
    geometry:   shigarGeom,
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
    'year':       startDate.get('year'),
    'month':      startDate.get('month'),
    'date_str':   startDate.format('YYYY-MM'),
    'snow_cover': snowCover,
    'n_pixels':   nPixels
  });
});
 
var monthlyFC = ee.FeatureCollection(monthlyStats);
print('Shigar — Total months:', monthlyFC.size());
print('Shigar — Preview first 3:', monthlyFC.limit(3));
 
Export.table.toDrive({
  collection:  monthlyFC,
  description: 'monthly_snow_cover_shigar_2000_2025',
  folder:      'Karakoram_ML_Analysis',
  fileFormat:  'CSV',
  selectors:   ['year', 'month', 'date_str', 'snow_cover', 'n_pixels']
});
 
print('Shigar export task ready. Go to Tasks tab and click RUN.');
