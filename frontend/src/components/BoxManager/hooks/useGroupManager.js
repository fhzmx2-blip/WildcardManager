import { useCallback } from "react";
import {
    createGroupFromSelection,
    ungroupUnits,
    updateUnitInList,
    removeUnitsAtPaths
} from "../utils/unitUtils";

export default function useGroupManager({ boxes, updateBox, selection, onError }) {
    const { selectedUnitIds, selectionBoxId, selectionGroupId, selectUnits, clearSelection } = selection;

    const updateUnits = useCallback(async (boxId, nextUnits, successMessage) => {
        try {
            onError("");
            await updateBox(boxId, { units: nextUnits });
            return true;
        } catch (error) {
            onError(error.message || successMessage);
            return false;
        }
    }, [updateBox, onError]);

    const createGroup = useCallback(async () => {
        const box = boxes.find((item) => item.id === selectionBoxId);
        if (!box || selectionGroupId) return;

        const result = createGroupFromSelection(box.units || [], selectedUnitIds);
        if (!result) return;

        if (await updateUnits(box.id, result.units, "그룹을 만들지 못했습니다.")) {
            selectUnits(box.id, [result.group.id]);
        }
    }, [boxes, selectionBoxId, selectedUnitIds, updateUnits, selectUnits]);

    const ungroupSelected = useCallback(async () => {
        const box = boxes.find((item) => item.id === selectionBoxId);
        if (!box) return;

        const selectedGroups = (box.units || []).filter((unit) =>
            selectedUnitIds.includes(unit.id) && unit.type === "group"
        );
        if (selectedGroups.length === 0) return;

        const nextUnits = ungroupUnits(
            box.units || [],
            selectedGroups.map((group) => group.id)
        );

        if (await updateUnits(box.id, nextUnits, "그룹을 해제하지 못했습니다.")) {
            clearSelection();
        }
    }, [boxes, selectionBoxId, selectedUnitIds, updateUnits, clearSelection]);

    const deleteSelected = useCallback(async () => {
        const box = boxes.find((item) => item.id === selectionBoxId);
        if (!box || selectedUnitIds.length === 0) return;

        const paths = selectedUnitIds.map((id) => ({ id, parentGroupId: selectionGroupId }));
        const nextUnits = removeUnitsAtPaths(box.units || [], paths);
        if (await updateUnits(box.id, nextUnits, "선택한 항목을 삭제하지 못했습니다.")) {
            clearSelection();
        }
    }, [boxes, selectionBoxId, selectionGroupId, selectedUnitIds, updateUnits, clearSelection]);

    const saveFile = useCallback(async (boxId, unitId, updates, parentGroupId = null) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) return false;
        const nextUnits = updateUnitInList(box.units || [], unitId, updates, parentGroupId);
        return updateUnits(boxId, nextUnits, "TXT 설정을 저장하지 못했습니다.");
    }, [boxes, updateUnits]);

    const saveGroup = useCallback(async (boxId, groupId, updates) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) return false;
        const nextUnits = updateUnitInList(box.units || [], groupId, updates);
        return updateUnits(boxId, nextUnits, "그룹 설정을 저장하지 못했습니다.");
    }, [boxes, updateUnits]);

    return { createGroup, ungroupSelected, deleteSelected, saveFile, saveGroup };
}
