set -eu
cd frontend
npm ci
npm run typecheck
npm run build
mkdir -p ../public
cp -R dist/. ../public/
