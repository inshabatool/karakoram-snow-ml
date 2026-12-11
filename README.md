# Karakoram snow cover: explainable machine learning of climatic drivers

Code and derived data for **"Unraveling the Climatic Drivers of the Karakoram Anomaly Through Explainable Machine Learning"** (Insha Batool; AGU Fall Meeting 2026, session C43C, abstract 2075483).

- Preprint (ESS Open Archive, not peer-reviewed): _add DOI here after posting_
- Code archive (Zenodo): _add DOI here after the v1.0 release_

## What this does

Monthly MODIS snow cover (2000-2025) for the Karakoram and the Hunza, Shigar and Shyok basins is modelled with Random Forest and XGBoost using ERA5-Land temperature and precipitation, NAO / AO / ENSO (Nino 3.4) indices, and Western Disturbance (WD) proxies from ERA5 pressure-level fields. Models are tested with 5-fold time-series cross-validation, SHAP is used to attribute the drivers, and Mann-Kendall tests assess trends.

Main results (Karakoram, cross-validated R², mean over 5 folds):

| Predictor set | Random Forest | XGBoost |
|---|---|---|
| Baseline (temperature + precipitation) | 0.749 | 0.684 |
| Extended (+ NAO, AO, ENSO) | 0.712 | 0.715 |
| Full (+ WD proxies, season, lags) | 0.874 (SD 0.010) | 0.881 |

- Basin R² (RF / XGBoost): Hunza 0.850 / 0.860, Shigar 0.871 / 0.879, Shyok 0.881 / 0.888.
- Accumulated temperature (`temp_3mo`, mean of the current and previous two months) is the dominant predictor in every season and basin.
- The SHAP effect of temperature changes from snow-favouring to melt-favouring at about -13.0 C (`temp_3mo`), -12.3 C (`temp_lag1`) and -8.8 C (current-month temperature).
- No significant snow-cover trend in any region, but WD activity declines significantly.

## Repository contents

| Path | Description |
|---|---|
| `karakoram_snow_ml_analysis.ipynb` | Colab notebook: climate indices, WD proxy, feature engineering, RF/XGBoost, SHAP, Mann-Kendall, basin analysis, threshold and annual SHAP |
| `gee_scripts/era5_*.js` | Google Earth Engine scripts exporting monthly ERA5-Land temperature and precipitation (per region) |
| `gee_scripts/*_snow_cover.js` | Google Earth Engine scripts exporting monthly MODIS MOD10A1 (Collection 6.1) NDSI snow cover (per region) |
| `data/monthly_snow_cover_*_2000_2025.csv` | Monthly snow cover (`snow_cover` 0-100, `n_pixels`) |
| `data/monthly_era5_temp_precip_*_2000_2025.csv` | Monthly mean 2 m temperature (deg C) and total precipitation (mm) |
| `data/climate_indices_monthly_2000_2025.csv` | NAO, AO, Nino 3.4 and anomaly, season flags |
| `data/wd_proxy_monthly_2000_2025.csv` | WD proxies: 500 hPa height anomalies, moisture flux `MF_850`, `WD_activity_index` |
| `data/*.zip` | Region boundary shapefiles used in the Earth Engine scripts |

Missing months are coded `-9999` (for example January 2000: MODIS Terra data start on 24 Feb 2000, so 2000 is a partial year).

## Reproducing the analysis

1. **Earth Engine.** Upload the boundary shapefiles in `data/*.zip` as Earth Engine table assets and change the `projects/msnust/assets/...` paths at the top of each script to your own asset paths. Run each script and export the CSVs from the Tasks tab. (The CSVs used in the study are already in `data/`.)
2. **Colab.** Open the notebook in Google Colab and copy the CSVs to a Google Drive folder. The notebook expects `/content/drive/MyDrive/Karakoram_ML_Analysis`; change `OUTPUT_DIR` if you use another folder.
3. **ERA5 pressure-level data.** The WD proxy section downloads ERA5 monthly pressure-level fields (z, u, v, q at 500 and 850 hPa) with the Copernicus Climate Data Store API. You need your own free CDS account, API key and accepted licence; the key is **not** included. The resulting proxy file is provided in `data/wd_proxy_monthly_2000_2025.csv`.
4. Run the notebook cells in order.

Python packages: pandas, numpy, scipy, scikit-learn, xgboost, shap, matplotlib, xarray, cdsapi, requests.

## Data sources and acknowledgements

- MODIS/Terra Snow Cover Daily L3 Global 500 m, Version 6.1 (MOD10A1): Hall, D. K. and Riggs, G. A. (2021), NSIDC DAAC.
- ERA5-Land (Munoz-Sabater et al., 2021) and ERA5 (Hersbach et al., 2020), Copernicus Climate Change Service (C3S). Contains modified Copernicus Climate Change Service information (2026).
- NAO, AO and Nino 3.4 indices: NOAA Climate Prediction Center.

## Citation

See `CITATION.cff`. Please cite the preprint and the Zenodo code archive once their DOIs are listed above.

## License

Code: MIT License (see `LICENSE`). Derived data follow the terms of the original data providers.

## Contact

Insha Batool, CEREGE, CNRS / Aix-Marseille University. ORCID: https://orcid.org/0009-0005-5549-9990
