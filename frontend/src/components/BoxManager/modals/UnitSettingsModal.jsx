import { useEffect, useState } from "react";
import UnitConfigFields from "./UnitConfigFields";

export default function UnitSettingsModal({
    unit,
    saving,
    probabilityDisabled = false,
    onSave,
    onClose
}) {
    const [enabled, setEnabled] = useState(true);
    const [probability, setProbability] = useState(100);
    const [extraTags, setExtraTags] = useState("");
    const [validationError, setValidationError] = useState("");

    useEffect(() => {
        setEnabled(unit.enabled !== false);
        setProbability(unit.probability ?? 100);
        setExtraTags(unit.extraTags ?? "");
        setValidationError("");
    }, [unit]);

    const handleSave = () => {
        const value = Number(probability);
        if (!probabilityDisabled && (!Number.isFinite(value) || value < 0 || value > 100)) {
            setValidationError("확률은 0~100 사이의 숫자여야 합니다.");
            return;
        }

        onSave({
            enabled,
            ...(probabilityDisabled ? {} : { probability: value }),
            extraTags
        });
    };

    return (
        <div className="unit-modal-overlay" onClick={onClose}>
            <div className="unit-modal" onClick={(event) => event.stopPropagation()}>
                <h3>TXT 설정</h3>
                <p>{unit.fileName || unit.name || "이름 없음"}</p>

                <UnitConfigFields
                    enabled={enabled}
                    onEnabledChange={setEnabled}
                    probability={probability}
                    onProbabilityChange={setProbability}
                    extraTags={extraTags}
                    onExtraTagsChange={setExtraTags}
                    probabilityDisabled={probabilityDisabled}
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
