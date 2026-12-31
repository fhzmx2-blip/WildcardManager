export default function UnitConfigFields({
    enabled,
    onEnabledChange,
    probability,
    onProbabilityChange,
    extraTags,
    onExtraTagsChange,
    probabilityDisabled = false
}) {
    return (
        <>
            <label>
                <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(event) => onEnabledChange(event.target.checked)}
                />
                사용
            </label>

            <label>
                추첨 확률 (%)
                <input
                    type="number"
                    min="0"
                    max="100"
                    value={probability}
                    disabled={probabilityDisabled}
                    onChange={(event) => onProbabilityChange(event.target.value)}
                />
                {probabilityDisabled && (
                    <small className="unit-modal-hint">그룹에 포함된 TXT의 확률은 그룹 확률로 관리됩니다.</small>
                )}
            </label>

            <label>
                추가 태그
                <textarea
                    rows={4}
                    value={extraTags}
                    onChange={(event) => onExtraTagsChange(event.target.value)}
                    placeholder="예: blue eyes, long hair"
                />
            </label>
        </>
    );
}
