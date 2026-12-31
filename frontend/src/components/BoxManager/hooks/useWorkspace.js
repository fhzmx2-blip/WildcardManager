
import { useCallback, useEffect, useState } from "react";
import {
    addEdge,
    useEdgesState,
    useNodesState
} from "@xyflow/react";
import { workspaceApi } from "../../../api/workspaceApi";
import { END_ID, START_ID } from "../utils/constants";

export default function useWorkspace(refreshKey, onError) {
    const [positions, setPositions] = useState({});
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, defaultOnEdgesChange] = useEdgesState([]);

    const loadWorkspace = useCallback(async () => {
        try {
            const workspace = await workspaceApi.get();
            setPositions(workspace.positions || {});
            setEdges(workspace.edges || []);
        } catch (error) {
            onError(error.message || "작업 공간을 불러오지 못했습니다.");
        }
    }, [onError, setEdges]);

    useEffect(() => {
        loadWorkspace();
    }, [loadWorkspace, refreshKey]);

    const saveWorkspace = useCallback(async (
        nextPositions = positions,
        nextEdges = edges
    ) => {
        try {
            await workspaceApi.save({
                positions: nextPositions,
                edges: nextEdges
            });
        } catch (error) {
            onError(error.message || "작업 공간을 저장하지 못했습니다.");
        }
    }, [positions, edges, onError]);

    const handleNodeDragStop = useCallback(async (_, node) => {
        const nextPositions = {
            ...positions,
            [node.id]: node.position
        };

        setPositions(nextPositions);
        await saveWorkspace(nextPositions, edges);
    }, [positions, edges, saveWorkspace]);

    const handleEdgesChange = useCallback((changes) => {
        defaultOnEdgesChange(changes);

        const removedIds = changes
            .filter((change) => change.type === "remove")
            .map((change) => change.id);

        if (removedIds.length === 0) return;

        const removedSet = new Set(removedIds);
        const nextEdges = edges.filter(
            (edge) => !removedSet.has(edge.id)
        );

        setEdges(nextEdges);
        saveWorkspace(positions, nextEdges);
    }, [defaultOnEdgesChange, edges, positions, saveWorkspace, setEdges]);

    const isValidConnection = useCallback((connection) => {
        const { source, target } = connection;

        if (!source || !target || source === target) return false;
        if (source === END_ID || target === START_ID) return false;

        // 새 연결과 출발점 또는 도착점이 겹치는 기존 연결은 교체 대상으로 제외
        const remainingEdges = edges.filter(
            (edge) =>
                edge.source !== source &&
                edge.target !== target
        );

        // 순환 연결 방지
        let current = target;
        const visited = new Set();

        while (current && !visited.has(current)) {
            if (current === source) return false;

            visited.add(current);

            current = remainingEdges.find(
                (edge) => edge.source === current
            )?.target;
        }

        return true;
    }, [edges]);

    const handleConnect = useCallback((connection) => {
        if (!isValidConnection(connection)) return;

        // 기존 출발 연결과 도착 연결을 제거한 뒤 새 연결 추가
        const remainingEdges = edges.filter(
            (edge) =>
                edge.source !== connection.source &&
                edge.target !== connection.target
        );

        const nextEdges = addEdge(connection, remainingEdges);

        setEdges(nextEdges);
        saveWorkspace(positions, nextEdges);
    }, [edges, isValidConnection, positions, saveWorkspace, setEdges]);

    const removeNodeFromWorkspace = useCallback(async (nodeId) => {
        const nextPositions = { ...positions };
        delete nextPositions[nodeId];

        const nextEdges = edges.filter(
            (edge) =>
                edge.source !== nodeId &&
                edge.target !== nodeId
        );

        setPositions(nextPositions);
        setEdges(nextEdges);

        await saveWorkspace(nextPositions, nextEdges);
    }, [positions, edges, saveWorkspace, setEdges]);

    return {
        positions,
        setPositions,
        nodes,
        setNodes,
        onNodesChange,
        edges,
        setEdges,
        loadWorkspace,
        saveWorkspace,
        handleNodeDragStop,
        handleEdgesChange,
        isValidConnection,
        handleConnect,
        removeNodeFromWorkspace
    };
}
