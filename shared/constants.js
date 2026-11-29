(function (root) {
    const WORLD = Object.freeze({
        tileSize: 16,
        scale: 1.5,
        logicalWidth: 800,
        logicalHeight: 440,
        width: 1200,
        height: 660,
        tickIntervalMs: 50
    });

    const ZONE_BOUNDARIES_X = Object.freeze([399, 801]);
    const WALL = Object.freeze({
        x: ZONE_BOUNDARIES_X[0] / WORLD.scale - WORLD.tileSize / 2,
        startY: 36,
        gateStartY: 180,
        gateEndY: 276,
        endY: WORLD.logicalHeight
    });

    const WORLD_COLLIDERS = Object.freeze([
        Object.freeze({
            x: WALL.x * WORLD.scale,
            y: WALL.startY * WORLD.scale,
            width: WORLD.tileSize * WORLD.scale,
            height: (WALL.gateStartY - WALL.startY) * WORLD.scale
        }),
        Object.freeze({
            x: WALL.x * WORLD.scale,
            y: WALL.gateEndY * WORLD.scale,
            width: WORLD.tileSize * WORLD.scale,
            height: (WALL.endY - WALL.gateEndY) * WORLD.scale
        })
    ]);

    const MOVEMENT = Object.freeze({
        step: 9,
        inputIntervalMs: 45,
        bounds: Object.freeze({
            minX: 36,
            maxX: WORLD.width - 36,
            minY: 45,
            maxY: WORLD.height - 45
        }),
        hitbox: Object.freeze({
            width: 24,
            height: 18
        })
    });

    const constants = Object.freeze({
        WORLD,
        WALL,
        WORLD_COLLIDERS,
        MOVEMENT,
        ZONE_BOUNDARIES_X
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = constants;
    }

    if (root) {
        root.KernelQuestConstants = constants;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
