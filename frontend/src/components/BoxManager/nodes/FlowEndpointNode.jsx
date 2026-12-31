import { Handle, Position } from "@xyflow/react";
import { START_ID } from "../utils/constants";

export default function FlowEndpointNode({ id, data }) {
    const isStart = id === START_ID;

    return (
        <div className={`flow-endpoint ${isStart ? "flow-start" : "flow-end"}`}>
            {isStart && <Handle type="source" position={Position.Bottom} />}
            <strong>{data.label}</strong>
            <span>{isStart ? "실행 시작점" : "실행 종료점"}</span>
            {!isStart && <Handle type="target" position={Position.Top} />}
        </div>
    );
}
