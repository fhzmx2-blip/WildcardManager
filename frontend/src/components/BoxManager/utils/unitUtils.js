import {
    DRAG_ITEMS_KEY,
    UNIT_IDS_KEY
} from "./constants.js";

export function createId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `unit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getUnitAtPath(units, path) {
    if (path.parentGroupId) {
        const group = units.find((unit) =>
            unit.id === path.parentGroupId && unit.type === "group"
        );
        return group?.units?.find((unit) => unit.id === path.id) || null;
    }

    return units.find((unit) => unit.id === path.id) || null;
}

export function getDraggedItems(dataTransfer, sourceUnits = []) {
    try {
        const paths = JSON.parse(dataTransfer.getData(DRAG_ITEMS_KEY) || "[]");
        if (Array.isArray(paths) && paths.length > 0) {
            return paths.filter((path) =>
                path && typeof path.id === "string" &&
                (path.parentGroupId == null || typeof path.parentGroupId === "string")
            );
        }
    } catch {
        // Older drag payloads are supported through the original ID field.
    }

    try {
        const ids = JSON.parse(dataTransfer.getData(UNIT_IDS_KEY) || "[]");
        if (Array.isArray(ids) && ids.length > 0) {
            return sourceUnits
                .filter((unit) => ids.includes(unit.id))
                .map((unit) => ({ id: unit.id, parentGroupId: null }));
        }
    } catch {
        // Fall back to text/plain below.
    }

    const singleId = dataTransfer.getData("text/plain");
    return singleId ? [{ id: singleId, parentGroupId: null }] : [];
}

export function getUnitsAtPaths(units, paths) {
    return paths
        .map((path) => ({ path, unit: getUnitAtPath(units, path) }))
        .filter((entry) => entry.unit)
        .map((entry) => entry.unit);
}

export function removeUnitsAtPaths(units, paths) {
    const topLevelIds = new Set(
        paths.filter((path) => !path.parentGroupId).map((path) => path.id)
    );
    const childIdsByGroup = new Map();

    paths.forEach((path) => {
        if (!path.parentGroupId) return;
        if (!childIdsByGroup.has(path.parentGroupId)) {
            childIdsByGroup.set(path.parentGroupId, new Set());
        }
        childIdsByGroup.get(path.parentGroupId).add(path.id);
    });

    return units
        .filter((unit) => !topLevelIds.has(unit.id))
        .map((unit) => {
            const childIds = childIdsByGroup.get(unit.id);
            if (unit.type !== "group" || !childIds) return unit;
            return {
                ...unit,
                units: (unit.units || []).filter((child) => !childIds.has(child.id))
            };
        });
}

export function cloneUnitsWithNewIds(units) {
    return units.map((unit) => ({
        ...unit,
        id: createId(),
        ...(unit.type === "group"
            ? { units: cloneUnitsWithNewIds(unit.units || []) }
            : {})
    }));
}

export function insertDraggedUnitsAtTarget(targetUnits, insertedUnits, target) {
    const allFiles = insertedUnits.every((unit) => unit.type === "file");

    // Dropping TXT files on a group header or child places them inside that group.
    if (target?.type === "group" && allFiles) {
        return targetUnits.map((unit) => unit.id === target.groupId && unit.type === "group"
            ? { ...unit, units: [...(unit.units || []), ...insertedUnits] }
            : unit
        );
    }

    if (target?.type === "group-file" && allFiles) {
        return targetUnits.map((unit) => {
            if (unit.id !== target.groupId || unit.type !== "group") return unit;
            const children = unit.units || [];
            const index = children.findIndex((child) => child.id === target.unitId);
            const insertIndex = index < 0 ? children.length : index;
            return {
                ...unit,
                units: [
                    ...children.slice(0, insertIndex),
                    ...insertedUnits,
                    ...children.slice(insertIndex)
                ]
            };
        });
    }

    // Groups remain top-level items; dropping a group on another group reorders it.
    const targetId = target?.type === "group"
        ? target.groupId
        : target?.type === "top-unit"
            ? target.unitId
            : target?.type === "group-file"
                ? target.groupId
                : null;
    const index = targetId
        ? targetUnits.findIndex((unit) => unit.id === targetId)
        : -1;
    const insertIndex = index < 0 ? targetUnits.length : index;

    return [
        ...targetUnits.slice(0, insertIndex),
        ...insertedUnits,
        ...targetUnits.slice(insertIndex)
    ];
}

export function createGroupFromSelection(units, selectedIds, name = "새 그룹") {
    const selectedSet = new Set(selectedIds);
    const selectedFiles = units.filter((unit) =>
        selectedSet.has(unit.id) && unit.type === "file"
    );

    if (selectedFiles.length < 2) return null;

    const firstSelectedIndex = units.findIndex((unit) =>
        selectedSet.has(unit.id) && unit.type === "file"
    );
    const group = {
        id: createId(),
        type: "group",
        name,
        enabled: true,
        probability: 100,
        extraTags: "",
        units: selectedFiles.map((unit) => ({ ...unit }))
    };

    const nextUnits = [];
    units.forEach((unit, index) => {
        if (!selectedSet.has(unit.id) || unit.type !== "file") {
            nextUnits.push(unit);
        } else if (index === firstSelectedIndex) {
            nextUnits.push(group);
        }
    });

    return { group, units: nextUnits };
}

export function ungroupUnits(units, selectedGroupIds) {
    const groupSet = new Set(selectedGroupIds);
    const nextUnits = [];

    units.forEach((unit) => {
        if (unit.type !== "group" || !groupSet.has(unit.id)) {
            nextUnits.push(unit);
            return;
        }

        (unit.units || []).forEach((child) => {
            nextUnits.push({ ...child, type: "file", probability: 100 });
        });
    });

    return nextUnits;
}

export function updateUnitInList(units, unitId, updates, parentGroupId = null) {
    if (!parentGroupId) {
        return units.map((unit) =>
            unit.id === unitId ? { ...unit, ...updates } : unit
        );
    }

    return units.map((unit) => {
        if (unit.id !== parentGroupId || unit.type !== "group") return unit;
        return {
            ...unit,
            units: (unit.units || []).map((child) =>
                child.id === unitId ? { ...child, ...updates } : child
            )
        };
    });
}
