// 선택 범위는 같은 목록(최상위 또는 같은 그룹 내부)으로 제한합니다.
export function getSelectionPaths(units, parentGroupId = null) {
    const list = parentGroupId
        ? units.find((unit) => unit.type === "group" && unit.id === parentGroupId)?.units || []
        : units;
    return list.map((unit) => ({ id: unit.id, parentGroupId }));
}

export function getSelectedPaths(units, selectedIds, parentGroupId = null) {
    const ids = new Set(selectedIds);
    return getSelectionPaths(units, parentGroupId).filter((path) => ids.has(path.id));
}

export function getNextSelection(paths, currentIds, anchorId, clickedId, modifiers, sameScope) {
    const ids = paths.map((path) => path.id);
    if (!ids.includes(clickedId)) return currentIds;
    if (modifiers.shiftKey && sameScope && anchorId) {
        const start = ids.indexOf(anchorId);
        const end = ids.indexOf(clickedId);
        if (start >= 0 && end >= 0) {
            return ids.slice(Math.min(start, end), Math.max(start, end) + 1);
        }
    }
    if (modifiers.ctrlKey || modifiers.metaKey) {
        const current = sameScope ? currentIds : [];
        return current.includes(clickedId)
            ? current.filter((id) => id !== clickedId)
            : [...current, clickedId];
    }
    return [clickedId];
}
