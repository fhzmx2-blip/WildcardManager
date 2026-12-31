import { useCallback } from "react";
import { COPY_KEY, SOURCE_BOX_KEY } from "../utils/constants";
import {
    cloneUnitsWithNewIds,
    getDraggedItems,
    getUnitsAtPaths,
    insertDraggedUnitsAtTarget,
    removeUnitsAtPaths
} from "../utils/unitUtils";

export default function useUnitTransfer({
    boxes,
    updateBox,
    selection,
    onSelectBox,
    onError
}) {
    const { selectUnits } = selection;

    const handleDropUnits = useCallback(async (targetBoxId, event, target = { type: "end" }) => {
        const sourceBoxId = event.dataTransfer.getData(SOURCE_BOX_KEY);
        if (!sourceBoxId) return;

        const sourceBox = boxes.find((box) => box.id === sourceBoxId);
        const targetBox = boxes.find((box) => box.id === targetBoxId);
        if (!sourceBox || !targetBox) return;

        const paths = getDraggedItems(event.dataTransfer, sourceBox.units || []);
        if (paths.length === 0) return;

        const movingUnits = getUnitsAtPaths(sourceBox.units || [], paths);
        if (movingUnits.length === 0) return;

        const draggedTopLevelGroupIds = new Set(paths
            .filter((path) => !path.parentGroupId)
            .map((path) => sourceBox.units.find((unit) => unit.id === path.id))
            .filter((unit) => unit?.type === "group")
            .map((group) => group.id));
        if (
            (target?.type === "group" && draggedTopLevelGroupIds.has(target.groupId)) ||
            (target?.type === "group-file" && draggedTopLevelGroupIds.has(target.groupId)) ||
            (target?.type === "top-unit" && paths.some((path) =>
                !path.parentGroupId && path.id === target.unitId
            )) ||
            (target?.type === "group-file" && paths.some((path) =>
                path.parentGroupId === target.groupId && path.id === target.unitId
            ))
        ) return;

        const isCopy = event.ctrlKey ||
            event.dataTransfer.getData(COPY_KEY) === "true";
        const transferredUnits = isCopy
            ? cloneUnitsWithNewIds(movingUnits)
            : movingUnits;
        const isSameBox = sourceBoxId === targetBoxId;
        const baseTargetUnits = isSameBox && !isCopy
            ? removeUnitsAtPaths(sourceBox.units || [], paths)
            : (targetBox.units || []);
        const nextTargetUnits = insertDraggedUnitsAtTarget(
            baseTargetUnits,
            transferredUnits,
            target
        );

        // Dropping onto the dragged item itself or an unchanged location is a no-op.
        if (isSameBox && !isCopy &&
            JSON.stringify(nextTargetUnits) === JSON.stringify(sourceBox.units || [])) {
            return;
        }

        const nextSourceUnits = isSameBox || isCopy
            ? sourceBox.units || []
            : removeUnitsAtPaths(sourceBox.units || [], paths);

        try {
            onError("");

            if (isSameBox) {
                await updateBox(sourceBoxId, { units: nextTargetUnits });
            } else {
                await updateBox(targetBoxId, { units: nextTargetUnits });
                if (!isCopy) {
                    try {
                        await updateBox(sourceBoxId, { units: nextSourceUnits });
                    } catch (sourceError) {
                        try {
                            await updateBox(targetBoxId, { units: targetBox.units || [] });
                        } catch {
                            // Preserve the source error if target rollback also fails.
                        }
                        throw sourceError;
                    }
                }
            }

            const parentGroupId = transferredUnits.every((unit) => unit.type === "file")
                ? (target.type === "group" || target.type === "group-file" ? target.groupId : null)
                : null;
            selectUnits(targetBoxId, transferredUnits.map((unit) => unit.id), parentGroupId);
            onSelectBox(targetBoxId);
        } catch (error) {
            onError(error.message || "항목 이동 또는 복사에 실패했습니다.");
        }
    }, [boxes, updateBox, selectUnits, onSelectBox, onError]);

    return { handleDropUnits };
}
