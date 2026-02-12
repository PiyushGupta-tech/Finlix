Local Scrip Master Dataset
=========================

This app serves scrip-master from a local on-disk JSON file via:
  GET /internal-api/scrip-master

Expected default location:
  data/scrip-master/OpenAPIScripMaster.json

Download (one-time) using curl:
  mkdir -p data/scrip-master && \
  curl -L "https://margincalculator.angelone.in/OpenAPI_File/files/OpenAPIScripMaster.json" \
    -o ./OpenAPIScripMaster.json

Override path (optional):
  export SCRIP_MASTER_LOCAL_PATH=/absolute/or/relative/path.json






