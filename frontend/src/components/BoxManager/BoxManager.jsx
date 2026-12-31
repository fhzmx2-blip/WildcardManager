
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Background,
    Controls,
    MiniMap,
    ReactFlow
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import "./BoxManager.css";

import useBoxData from "./hooks/useBoxData";
import useUnitSelection from "./hooks/useUnitSelection";
import useUnitTransfer from "./hooks/useUnitTransfer";
import useGroupManager from "./hooks/useGroupManager";
import useWorkspace from "./hooks/useWorkspace";
import BoxNode from "./nodes/BoxNode";
import FlowEndpointNode from "./nodes/FlowEndpointNode";
import UnitSettingsModal from "./modals/UnitSettingsModal";
import GroupSettingsModal from "./modals/GroupSettingsModal";
import { END_ID, START_ID } from "./utils/constants";

const nodeTypes = {
    boxNode: BoxNode,
    endpointNode: FlowEndpointNode
};

function BoxManager({
                        selectedBoxId,
                        onSelectBox,
                        refreshKey,
                        onDrawDataChange
                    }) {
    const [error, setError] = useState("");
    const [editingUnit, setEditingUnit] = useState(null);
    const [editingGroup, setEditingGroup] = useState(null);
    const [savingUnit, setSavingUnit] = useState(false);
    const [savingGroup, setSavingGroup] = useState(false);

    const {
        boxes,
        loading,
        loadBoxes,
        createBox,
        updateBox,
        deleteBox
    } = useBoxData(refreshKey, setError);

    const workspace = useWorkspace(refreshKey, setError);
    const selection = useUnitSelection(boxes);
    const { clearSelection } = selection;

    const { handleDropUnits } = useUnitTransfer({
        boxes,
        updateBox,
        selection,
        onSelectBox,
        onError: setError
    });

    const groupManager = useGroupManager({
        boxes,
        updateBox,
        selection,
        onError: setError
    });

    // 추첨에 필요한 Box 및 연결 데이터를 App으로 전달합니다.
    useEffect(() => {
        onDrawDataChange?.({
            boxes,
            edges: workspace.edges
        });
    }, [boxes, workspace.edges, onDrawDataChange]);

    const handleRename = useCallback(async (boxId) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) return;

        const name = window.prompt("새 Box 이름을 입력하세요.", box.name);
        if (name === null || !name.trim()) return;

        try {
            await updateBox(boxId, { name: name.trim() });
        } catch (requestError) {
            setError(requestError.message || "Box 이름을 변경하지 못했습니다.");
        }
    }, [boxes, updateBox]);

    const handleToggle = useCallback(async (boxId) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box) return;

        try {
            await updateBox(boxId, { enabled: !box.enabled });
        } catch (requestError) {
            setError(requestError.message || "Box 상태를 변경하지 못했습니다.");
        }
    }, [boxes, updateBox]);

    const handleProbabilityChange = useCallback(async (boxId, probability) => {
        const value = Number(probability);

        if (
            !Number.isInteger(value) ||
            value < 0 ||
            value > 100
        ) {
            setError("박스 확률은 0~100 사이의 정수여야 합니다.");
            return;
        }

        try {
            setError("");
            await updateBox(boxId, { probability: value });
        } catch (requestError) {
            setError(requestError.message || "박스 확률을 저장하지 못했습니다.");
        }
    }, [updateBox]);

    const handleDelete = useCallback(async (boxId) => {
        const box = boxes.find((item) => item.id === boxId);
        if (!box || !window.confirm(`"${box.name}" Box를 삭제하시겠습니까?`)) return;

        try {
            await deleteBox(boxId);
            await workspace.removeNodeFromWorkspace(boxId);

            if (selectedBoxId === boxId) {
                onSelectBox(null);
            }

            clearSelection();
        } catch (requestError) {
            setError(requestError.message || "Box를 삭제하지 못했습니다.");
        }
    }, [
        boxes,
        deleteBox,
        workspace.removeNodeFromWorkspace,
        selectedBoxId,
        onSelectBox,
        clearSelection
    ]);

    const handleCreate = useCallback(async () => {
        try {
            const box = await createBox();
            onSelectBox(box.id);
        } catch (requestError) {
            setError(requestError.message || "Box를 생성하지 못했습니다.");
        }
    }, [createBox, onSelectBox]);

    const handleEditUnit = useCallback((boxId, unitId, parentGroupId = null) => {
        const box = boxes.find((item) => item.id === boxId);

        const parentGroup = parentGroupId
            ? box?.units?.find(
                (item) => item.id === parentGroupId && item.type === "group"
            )
            : null;

        const unit = parentGroup
            ? (parentGroup.units || []).find((item) => item.id === unitId)
            : box?.units?.find((item) => item.id === unitId);

        if (unit) {
            setEditingUnit({ boxId, unit, parentGroupId });
        }
    }, [boxes]);

    const handleEditGroup = useCallback((boxId, groupId) => {
        const box = boxes.find((item) => item.id === boxId);

        const group = box?.units?.find(
            (item) => item.id === groupId && item.type === "group"
        );

        if (group) {
            setEditingGroup({ boxId, group });
        }
    }, [boxes]);

    const handleSaveUnit = useCallback(async (settings) => {
        if (!editingUnit || savingUnit) return;

        try {
            setSavingUnit(true);

            const saved = await groupManager.saveFile(
                editingUnit.boxId,
                editingUnit.unit.id,
                settings,
                editingUnit.parentGroupId
            );

            if (saved) {
                setEditingUnit(null);
            }
        } finally {
            setSavingUnit(false);
        }
    }, [editingUnit, savingUnit, groupManager.saveFile]);

    const handleSaveGroup = useCallback(async (settings) => {
        if (!editingGroup || savingGroup) return;

        try {
            setSavingGroup(true);

            const saved = await groupManager.saveGroup(
                editingGroup.boxId,
                editingGroup.group.id,
                settings
            );

            if (saved) {
                setEditingGroup(null);
            }
        } finally {
            setSavingGroup(false);
        }
    }, [editingGroup, savingGroup, groupManager.saveGroup]);

    const handleNodeClick = useCallback((_, node) => {
        if (node.id === START_ID || node.id === END_ID) return;

        onSelectBox(node.id);
        clearSelection();
    }, [onSelectBox, clearSelection]);

    const nodesForFlow = useMemo(() => {
        const endpointNodes = [
            {
                id: START_ID,
                type: "endpointNode",
                position: workspace.positions[START_ID] || { x: 100, y: 100 },
                data: { label: "시작" },
                draggable: true,
                selectable: false,
                deletable: false
            },
            {
                id: END_ID,
                type: "endpointNode",
                position: workspace.positions[END_ID] || { x: 700, y: 100 },
                data: { label: "완료" },
                draggable: true,
                selectable: false,
                deletable: false
            }
        ];

        const boxNodes = boxes.map((box, index) => ({
            id: box.id,
            type: "boxNode",
            position: workspace.positions[box.id] || {
                x: 300 + (index % 3) * 320,
                y: 100 + Math.floor(index / 3) * 260
            },
            selected: box.id === selectedBoxId,
            data: {
                name: box.name,
                enabled: box.enabled,
                probability: box.probability ?? 100,
                units: box.units || [],
                selectionGroupId: selection.selectionBoxId === box.id
                    ? selection.selectionGroupId
                    : null,
                selectedUnitIds: selection.selectionBoxId === box.id
                    ? selection.selectedUnitIds
                    : [],
                onRename: handleRename,
                onToggle: handleToggle,
                onDelete: handleDelete,
                onProbabilityChange: handleProbabilityChange,
                onEditUnit: handleEditUnit,
                onEditGroup: handleEditGroup,
                onSelectUnit: selection.selectUnit,
                onUnitDragStart: selection.startUnitDrag,
                onDropUnits: handleDropUnits,
                onCreateGroup: groupManager.createGroup,
                onUngroupSelected: groupManager.ungroupSelected,
                onDeleteSelected: groupManager.deleteSelected
            },
            deletable: false
        }));

        return [...endpointNodes, ...boxNodes];
    }, [
        boxes,
        workspace.positions,
        selectedBoxId,
        selection.selectionBoxId,
        selection.selectionGroupId,
        selection.selectedUnitIds,
        selection.selectUnit,
        selection.startUnitDrag,
        handleRename,
        handleToggle,
        handleDelete,
        handleProbabilityChange,
        handleEditUnit,
        handleEditGroup,
        handleDropUnits,
        groupManager.createGroup,
        groupManager.ungroupSelected,
        groupManager.deleteSelected
    ]);

    useEffect(() => {
        workspace.setNodes(nodesForFlow);
    }, [nodesForFlow, workspace.setNodes]);

    const handleRefresh = useCallback(() => {
        setError("");
        return Promise.all([
            loadBoxes(),
            workspace.loadWorkspace()
        ]);
    }, [loadBoxes, workspace.loadWorkspace]);

    return (
        <section className="box-workspace">
            <div className="box-workspace-header">
                <h2>Box 작업 공간</h2>

                <div className="box-workspace-actions">
                    <button onClick={handleCreate}>
                        Box 추가
                    </button>

                    <button onClick={handleRefresh} disabled={loading}>
                        새로고침
                    </button>
                </div>
            </div>

            {error && (
                <p className="box-manager-error">{error}</p>
            )}

            {loading && boxes.length === 0 ? (
                <p>Box 목록을 불러오는 중입니다.</p>
            ) : (
                <div className="box-flow-container">
                    <ReactFlow
                        nodes={workspace.nodes}
                        edges={workspace.edges}
                        nodeTypes={nodeTypes}
                        onNodesChange={workspace.onNodesChange}
                        onEdgesChange={workspace.handleEdgesChange}
                        onConnect={workspace.handleConnect}
                        isValidConnection={workspace.isValidConnection}
                        onNodeDragStop={workspace.handleNodeDragStop}
                        onNodeClick={handleNodeClick}
                        deleteKeyCode={null}
                        fitView
                        fitViewOptions={{ padding: 0.2 }}
                    >
                        <Background />
                        <Controls />
                        <MiniMap />
                    </ReactFlow>
                </div>
            )}

            {editingUnit && (
                <UnitSettingsModal
                    unit={editingUnit.unit}
                    saving={savingUnit}
                    probabilityDisabled={Boolean(editingUnit.parentGroupId)}
                    onSave={handleSaveUnit}
                    onClose={() => !savingUnit && setEditingUnit(null)}
                />
            )}

            {editingGroup && (
                <GroupSettingsModal
                    group={editingGroup.group}
                    saving={savingGroup}
                    onSave={handleSaveGroup}
                    onClose={() => !savingGroup && setEditingGroup(null)}
                />
            )}
        </section>
    );
}

export default BoxManager;
