(function (root, factory) {
    const constants = typeof module !== 'undefined' && module.exports
        ? require('./constants')
        : root.KernelQuestConstants;
    const physics = factory(constants);

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = physics;
    }

    if (root) {
        root.KernelQuestPhysics = physics;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (constants) {
    if (!constants) {
        throw new Error('Kernel Quest shared constants must be loaded before physics.');
    }

    const { MOVEMENT, ZONE_BOUNDARIES_X } = constants;

    function normalizeInput(input) {
        const dx = input && Number.isFinite(input.dx) ? Math.sign(input.dx) : 0;
        const dy = input && Number.isFinite(input.dy) ? Math.sign(input.dy) : 0;
        return { dx, dy };
    }

    function intersectsAabb(a, b) {
        return a.x < b.x + b.width
            && a.x + a.width > b.x
            && a.y < b.y + b.height
            && a.y + a.height > b.y;
    }

    function getZoneId(x) {
        if (x < ZONE_BOUNDARIES_X[0]) return 1;
        if (x < ZONE_BOUNDARIES_X[1]) return 2;
        return 3;
    }

    function movePlayer(position, input, colliders = constants.WORLD_COLLIDERS) {
        const { dx, dy } = normalizeInput(input);
        const blocks = Array.isArray(colliders) ? colliders : [];
        const { bounds, step, hitbox } = MOVEMENT;

        let x = Math.max(bounds.minX, Math.min(bounds.maxX, position.x + dx * step));
        let y = Math.max(bounds.minY, Math.min(bounds.maxY, position.y + dy * step));
        const collidesAt = (candidateX, candidateY) => {
            const playerBox = {
                x: candidateX - hitbox.width / 2,
                y: candidateY - hitbox.height / 2,
                width: hitbox.width,
                height: hitbox.height
            };
            return blocks.some(collider => intersectsAabb(playerBox, collider));
        };

        if (collidesAt(x, position.y)) x = position.x;
        if (collidesAt(x, y)) y = position.y;
        return { x, y };
    }

    return Object.freeze({
        getZoneId,
        intersectsAabb,
        movePlayer,
        normalizeInput
    });
});
