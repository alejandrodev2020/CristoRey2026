#!/bin/bash
set -euo pipefail

IMAGE_REPOSITORY="cristorey-api"
# Raíz del repo en el servidor (la carpeta que contiene Backend/ y config/).
SERVER_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$SERVER_ROOT/Backend"
TAG="$(date +%Y%m%d-%H%M%S)"
IMAGE_NAME="${IMAGE_REPOSITORY}:${TAG}"

if [ ! -f "$BACKEND_DIR/Api/Dockerfile" ]; then
    echo "Error: no existe $BACKEND_DIR/Api/Dockerfile"
    exit 1
fi

echo "Construyendo nueva imagen: $IMAGE_NAME"
cd "$BACKEND_DIR"

docker build --no-cache -f Api/Dockerfile -t "$IMAGE_NAME" .

# latest queda apuntando a la nueva versión, pero el contenedor actual
# continúa usando internamente la imagen anterior hasta que se recree.
docker tag "$IMAGE_NAME" "${IMAGE_REPOSITORY}:latest"

echo "$IMAGE_NAME" > "$SERVER_ROOT/.last-image"

echo
echo "Imagen construida correctamente:"
echo "  $IMAGE_NAME"
echo
echo "El contenedor actual NO fue detenido ni modificado."
echo "Ahora ejecuta 02-actualizar-cristorey.sh"
