set -eu
cd frontend
npm ci
npm run typecheck
VITE_HOSTED=1 npm run build
mkdir -p ../public
cp -R dist/. ../public/
