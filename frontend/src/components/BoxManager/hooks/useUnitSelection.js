import { useCallback, useState } from "react";
import { COPY_KEY, DRAG_ITEMS_KEY, SOURCE_BOX_KEY, UNIT_IDS_KEY } from "../utils/constants";
import { getNextSelection, getSelectedPaths, getSelectionPaths } from "../utils/selectionUtils";

export default function useUnitSelection(boxes) {
    const [selection, setSelection] = useState({ boxId: null, parentGroupId: null, ids: [], anchor: null });
    const { boxId: selectionBoxId, parentGroupId: selectionGroupId, ids: selectedUnitIds, anchor } = selection;

    const selectUnit = useCallback((boxId, unitId, event, parentGroupId = null) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) return;
        const paths = getSelectionPaths(box.units || [], parentGroupId);
        const sameScope = selectionBoxId === boxId && selectionGroupId === parentGroupId;
        const ids = getNextSelection(paths, selectedUnitIds, anchor, unitId, event, sameScope);
        setSelection({ boxId, parentGroupId, ids, anchor: event.shiftKey && sameScope ? anchor : unitId });
    }, [boxes, selectionBoxId, selectionGroupId, selectedUnitIds, anchor]);

    const startUnitDrag = useCallback((boxId, unitId, event, parentGroupId = null) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) { event.preventDefault(); return; }
        const sameScope = selectionBoxId === boxId && selectionGroupId === parentGroupId;
        const isSelected = sameScope && selectedUnitIds.includes(unitId);
        const paths = getSelectedPaths(box.units || [], isSelected ? selectedUnitIds : [unitId], parentGroupId);
        if (!paths.length) { event.preventDefault(); return; }
        if (!isSelected) setSelection({ boxId, parentGroupId, ids: [unitId], anchor: unitId });
        event.dataTransfer.setData("text/plain", unitId);
        event.dataTransfer.setData(SOURCE_BOX_KEY, boxId);
        event.dataTransfer.setData(UNIT_IDS_KEY, JSON.stringify(paths.map((path) => path.id)));
        event.dataTransfer.setData(DRAG_ITEMS_KEY, JSON.stringify(paths));
        event.dataTransfer.setData(COPY_KEY, event.ctrlKey ? "true" : "false");
        event.dataTransfer.effectAllowed = "copyMove";
    }, [boxes, selectedUnitIds, selectionBoxId, selectionGroupId]);

    const clearSelection = useCallback(() => {
        setSelection({ boxId: null, parentGroupId: null, ids: [], anchor: null });
    }, []);

    const selectUnits = useCallback((boxId, ids, parentGroupId = null) => {
        setSelection({ boxId, parentGroupId, ids, anchor: null });
    }, []);

    return { selectedUnitIds, selectionBoxId, selectionGroupId, selectUnit, startUnitDrag, clearSelection, selectUnits };
}
