#!/bin/bash
set -euo pipefail

SERVER_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTAINER_NAME="cristorey"
NETWORK_NAME="is-net"
PORT="5148"
ENV_FILE="$SERVER_ROOT/config/local.env"
LOGS_PATH="$SERVER_ROOT/logs"
FIREBASE_CREDENTIAL="/home/project-personals/secrets/firebase/cristorey-firebase-admin.json"

if [ -f "$SERVER_ROOT/.last-image" ]; then
    IMAGE_NAME="$(cat "$SERVER_ROOT/.last-image")"
else
    IMAGE_NAME="cristorey-api:latest"
fi

if [ ! -f "$FIREBASE_CREDENTIAL" ] || [ ! -r "$FIREBASE_CREDENTIAL" ]; then
    echo "Error: no existe o no se puede leer $FIREBASE_CREDENTIAL"
    exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
    echo "Error: no existe $ENV_FILE"
    exit 1
fi

if ! docker image inspect "$IMAGE_NAME" >/dev/null 2>&1; then
    echo "Error: no existe la imagen $IMAGE_NAME. Ejecuta primero 01-construir-imagen-cristorey.sh"
    exit 1
fi

if ! docker network inspect "$NETWORK_NAME" >/dev/null 2>&1; then
    echo "Error: no existe la red Docker $NETWORK_NAME"
    exit 1
fi

mkdir -p "$LOGS_PATH"
echo "Imagen que se utilizará: $IMAGE_NAME"

BACKUP_NAME="${CONTAINER_NAME}-backup-$(date +%Y%m%d%H%M%S)"

if docker ps -a --format '{{.Names}}' | grep -Fxq "$CONTAINER_NAME"; then
    docker stop "$CONTAINER_NAME"
    docker rename "$CONTAINER_NAME" "$BACKUP_NAME"
else
    BACKUP_NAME=""
fi

rollback() {
    echo "Restaurando versión anterior..."
    docker logs --tail 100 "$CONTAINER_NAME" 2>/dev/null || true
    docker rm -f "$CONTAINER_NAME" 2>/dev/null || true
    if [ -n "$BACKUP_NAME" ]; then
        docker rename "$BACKUP_NAME" "$CONTAINER_NAME"
        docker start "$CONTAINER_NAME"
    fi
    exit 1
}

if ! docker run -d \
    -p "${PORT}:8080" \
    -v "$LOGS_PATH:/app/Logs" \
    --mount "type=bind,source=$FIREBASE_CREDENTIAL,target=/app/admin/firebase-admin.json,readonly" \
    --env-file "$ENV_FILE" \
    -e FIREBASE_ADMIN_PATH=/app/admin/firebase-admin.json \
    --net "$NETWORK_NAME" \
    --net-alias "$CONTAINER_NAME" \
    --name "$CONTAINER_NAME" \
    --restart unless-stopped \
    "$IMAGE_NAME"; then
    echo "Falló la creación del contenedor nuevo."
    rollback
fi

sleep 3

if [ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER_NAME" 2>/dev/null || true)" = "true" ]; then
    echo "Cristo Rey actualizado correctamente en el puerto $PORT."
    if [ -n "$BACKUP_NAME" ]; then
        docker rm "$BACKUP_NAME"
    fi
else
    echo "El contenedor nuevo no quedó ejecutándose."
    rollback
fi
