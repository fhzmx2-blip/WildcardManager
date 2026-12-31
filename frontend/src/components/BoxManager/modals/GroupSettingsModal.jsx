import { useEffect, useState } from "react";
import UnitConfigFields from "./UnitConfigFields";

export default function GroupSettingsModal({ group, saving, onSave, onClose }) {
    const [name, setName] = useState("");
    const [enabled, setEnabled] = useState(true);
    const [probability, setProbability] = useState(100);
    const [extraTags, setExtraTags] = useState("");
    const [validationError, setValidationError] = useState("");

    useEffect(() => {
        setName(group.name || "");
        setEnabled(group.enabled !== false);
        setProbability(group.probability ?? 100);
        setExtraTags(group.extraTags ?? "");
        setValidationError("");
    }, [group]);

    const handleSave = () => {
        const value = Number(probability);
        if (!name.trim()) {
            setValidationError("그룹 이름을 입력해 주세요.");
            return;
        }
        if (!Number.isFinite(value) || value < 0 || value > 100) {
            setValidationError("확률은 0~100 사이의 숫자여야 합니다.");
            return;
        }

        onSave({
            name: name.trim(),
            enabled,
            probability: value,
            extraTags
        });
    };

    return (
        <div className="unit-modal-overlay" onClick={onClose}>
            <div className="unit-modal" onClick={(event) => event.stopPropagation()}>
                <h3>그룹 설정</h3>
                <label>
                    그룹 이름
                    <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={100}
                    />
                </label>

                <UnitConfigFields
                    enabled={enabled}
                    onEnabledChange={setEnabled}
                    probability={probability}
                    onProbabilityChange={setProbability}
                    extraTags={extraTags}
                    onExtraTagsChange={setExtraTags}
                />

                {validationError && <p className="unit-modal-error">{validationError}</p>}

                <div className="unit-modal-actions">
                    <button onClick={handleSave} disabled={saving}>
                        {saving ? "저장 중..." : "저장"}
                    </button>
                    <button onClick={onClose} disabled={saving}>취소</button>
                </div>
            </div>
        </div>
    );
}
