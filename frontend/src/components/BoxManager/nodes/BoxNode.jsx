
import { useEffect, useState } from "react";
import { Handle, Position } from "@xyflow/react";

function UnitRow({ id, unit, data, groupId = null }) {
    const grouped = Boolean(groupId);
    const isSelected = data.selectedUnitIds.includes(unit.id);
    const displayName = unit.name || unit.fileName || "이름 없음";

    const handleDrop = (event, target) => {
        event.preventDefault();
        event.stopPropagation();
        data.onDropUnits(id, event, target);
    };

    return (
        <div
            draggable={unit.type === "file"}
            className={`box-node-unit nodrag${isSelected ? " unit-selected" : ""}${grouped ? " box-node-group-file" : ""}`}
            onClick={(event) => {
                event.stopPropagation();
                data.onSelectUnit(id, unit.id, event, groupId);
            }}
            onDoubleClick={(event) => {
                event.stopPropagation();
                data.onEditUnit(id, unit.id, groupId);
            }}
            onDragStart={(event) => {
                if (unit.type !== "file") {
                    event.preventDefault();
                    return;
                }
                data.onUnitDragStart(id, unit.id, event, groupId);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => handleDrop(
                event,
                grouped
                    ? { type: "group-file", groupId, unitId: unit.id }
                    : { type: "top-unit", unitId: unit.id }
            )}
            title={grouped
                ? "클릭: 선택 / Ctrl+클릭: 다중 선택 / Shift+클릭: 범위 선택 / 더블클릭: 설정"
                : "클릭: 선택 / 더블클릭: 설정 / 드래그: 이동 및 정렬"}
        >
            TXT {displayName}
            <span className="unit-info">{unit.enabled === false ? "OFF" : "ON"}</span>
            {!grouped && (
                <span className="unit-info">· {unit.probability ?? 100}%</span>
            )}
        </div>
    );
}

export default function BoxNode({ id, data, selected }) {
    const [collapsedGroups, setCollapsedGroups] = useState({});
    const [probabilityDraft, setProbabilityDraft] = useState(
        String(data.probability ?? 100)
    );

    const units = data.units || [];

    useEffect(() => {
        setProbabilityDraft(String(data.probability ?? 100));
    }, [data.probability]);

    const selectedUnits = data.selectionGroupId
        ? (units.find((unit) => unit.type === "group" && unit.id === data.selectionGroupId)?.units || [])
            .filter((unit) => data.selectedUnitIds.includes(unit.id))
        : units.filter((unit) => data.selectedUnitIds.includes(unit.id));

    const selectedFileCount = selectedUnits.filter((unit) => unit.type === "file").length;
    const selectedGroupCount = selectedUnits.filter((unit) => unit.type === "group").length;

    const handleDrop = (event, target = { type: "end" }) => {
        event.preventDefault();
        event.stopPropagation();
        data.onDropUnits(id, event, target);
    };

    const stopAndRun = (event, callback) => {
        event.stopPropagation();
        callback(id);
    };

    const toggleGroup = (event, groupId) => {
        event.stopPropagation();
        setCollapsedGroups((current) => ({
            ...current,
            [groupId]: !current[groupId]
        }));
    };

    const saveProbability = () => {
        const value = Number(probabilityDraft);

        if (
            probabilityDraft.trim() === "" ||
            !Number.isInteger(value) ||
            value < 0 ||
            value > 100
        ) {
            setProbabilityDraft(String(data.probability ?? 100));
            return;
        }

        data.onProbabilityChange(id, value);
    };

    return (
        <div
            className={`box-node${selected ? " selected" : ""}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => handleDrop(event)}
        >
            <Handle type="target" position={Position.Top} />

            <div className="box-node-header">
                <strong>{data.name}</strong>
                <span className={data.enabled ? "status-on" : "status-off"}>
                    {data.enabled ? "ON" : "OFF"}
                </span>
            </div>

            <div className="box-node-actions nodrag">
                <button onClick={(event) => stopAndRun(event, data.onToggle)}>
                    {data.enabled ? "끄기" : "켜기"}
                </button>

                <button onClick={(event) => stopAndRun(event, data.onRename)}>
                    이름 변경
                </button>

                <button onClick={(event) => stopAndRun(event, data.onDelete)}>
                    삭제
                </button>
            </div>

            <div className="box-node-probability nodrag">
                <label>
                    박스 확률
                    <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={probabilityDraft}
                        onChange={(event) => setProbabilityDraft(event.target.value)}
                        onBlur={saveProbability}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.currentTarget.blur();
                            }
                        }}
                        onClick={(event) => event.stopPropagation()}
                    />
                    %
                </label>
            </div>

            {selectedUnits.length > 0 && (
                <div className="box-node-unit-actions nodrag">
                    {!data.selectionGroupId && selectedFileCount >= 2 && selectedGroupCount === 0 && (
                        <button onClick={(event) => stopAndRun(event, data.onCreateGroup)}>
                            그룹화
                        </button>
                    )}

                    {!data.selectionGroupId && selectedGroupCount > 0 && (
                        <button onClick={(event) => stopAndRun(event, data.onUngroupSelected)}>
                            그룹 해제
                        </button>
                    )}

                    <button
                        className="danger"
                        onClick={(event) => stopAndRun(event, data.onDeleteSelected)}
                    >
                        선택 삭제 ({selectedUnits.length})
                    </button>
                </div>
            )}

            <div
                className="box-node-content"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event)}
            >
                {units.length === 0 ? (
                    <p className="box-node-empty">등록된 TXT 파일이 없습니다.</p>
                ) : units.map((unit) => {
                    if (unit.type !== "group") {
                        return <UnitRow key={unit.id} id={id} unit={unit} data={data} />;
                    }

                    const collapsed = collapsedGroups[unit.id] === true;

                    return (
                        <div className="box-node-group" key={unit.id}>
                            <div
                                className={`box-node-group-header nodrag${data.selectedUnitIds.includes(unit.id) ? " unit-selected" : ""}`}
                                draggable
                                onClick={(event) => {
                                    event.stopPropagation();
                                    data.onSelectUnit(id, unit.id, event);
                                }}
                                onDoubleClick={(event) => {
                                    event.stopPropagation();
                                    data.onEditGroup(id, unit.id);
                                }}
                                onDragStart={(event) => data.onUnitDragStart(id, unit.id, event)}
                                onDragOver={(event) => event.preventDefault()}
                                onDrop={(event) => handleDrop(event, { type: "group", groupId: unit.id })}
                                title="클릭: 선택 / 더블클릭: 그룹 설정 / 드래그: 그룹 이동·복사"
                            >
                                <button
                                    className="group-collapse-button nodrag"
                                    draggable={false}
                                    onClick={(event) => toggleGroup(event, unit.id)}
                                    aria-label={collapsed ? "그룹 펼치기" : "그룹 접기"}
                                >
                                    {collapsed ? "▶" : "▼"}
                                </button>

                                <span className="group-name">
                                    그룹 {unit.name || "이름 없는 그룹"}
                                </span>

                                <span className={unit.enabled === false ? "status-off" : "status-on"}>
                                    {unit.enabled === false ? "OFF" : "ON"}
                                </span>

                                <span className="unit-info">{unit.probability ?? 100}%</span>
                            </div>

                            {!collapsed && (
                                <div
                                    className="box-node-group-content"
                                    onDragOver={(event) => event.preventDefault()}
                                    onDrop={(event) => handleDrop(event, { type: "group", groupId: unit.id })}
                                >
                                    {(unit.units || []).length === 0 ? (
                                        <p className="box-node-empty">그룹에 TXT가 없습니다.</p>
                                    ) : (unit.units || []).map((child) => (
                                        <UnitRow
                                            key={child.id}
                                            id={id}
                                            unit={child}
                                            data={data}
                                            groupId={unit.id}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <Handle type="source" position={Position.Bottom} />
        </div>
    );
}
