
import { useMemo, useState } from "react";

function BoxBlacklist({ blacklist, boxes, onChange }) {
    const [tagsInput, setTagsInput] = useState("");
    const [search, setSearch] = useState("");
    const [selectedBoxIds, setSelectedBoxIds] = useState([]);

    const boxMap = useMemo(
        () => new Map(boxes.map((box) => [box.id, box])),
        [boxes]
    );

    const filteredBoxes = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return boxes.filter((box) =>
            box.name.toLowerCase().includes(keyword)
        );
    }, [boxes, search]);

    const handleToggleBox = (boxId) => {
        setSelectedBoxIds((current) =>
            current.includes(boxId)
                ? current.filter((id) => id !== boxId)
                : [...current, boxId]
        );
    };

    const handleAdd = (event) => {
        event.preventDefault();

        const tags = [
            ...new Set(
                tagsInput
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean)
                    .map((tag) => tag.toLowerCase())
            )
        ];

        if (tags.length === 0 || selectedBoxIds.length === 0) return;

        const updated = [...blacklist];

        const existing = new Set(
            updated.map((item) =>
                `${item.tag.toLowerCase()}|${item.boxId}`
            )
        );

        for (const tag of tags) {
            for (const boxId of selectedBoxIds) {
                const box = boxMap.get(boxId);
                if (!box) continue;

                const key = `${tag}|${boxId}`;

                if (existing.has(key)) continue;

                updated.push({
                    tag,
                    boxId,
                    boxName: box.name
                });

                existing.add(key);
            }
        }

        onChange(updated);

        setTagsInput("");
        setSearch("");
        setSelectedBoxIds([]);
    };

    const handleDelete = (tag, boxId) => {
        onChange(
            blacklist.filter(
                (item) =>
                    !(
                        item.tag.toLowerCase() === tag.toLowerCase() &&
                        item.boxId === boxId
                    )
            )
        );
    };

    const groupedBlacklist = useMemo(() => {
        const groups = new Map();

        for (const item of blacklist) {
            const liveBox = boxMap.get(item.boxId);
            const name = liveBox?.name || item.boxName || "삭제된 박스";

            if (!groups.has(item.boxId)) {
                groups.set(item.boxId, {
                    id: item.boxId,
                    name,
                    active: Boolean(liveBox),
                    tags: []
                });
            }

            groups.get(item.boxId).tags.push(item.tag);
        }

        return [...groups.values()].sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }, [blacklist, boxMap]);

    return (
        <section className="box-blacklist">
            <h3>박스 블랙리스트</h3>

            <form onSubmit={handleAdd}>
                <div>
                    <label htmlFor="box-blacklist-tags">
                        트리거 태그
                    </label>

                    <input
                        id="box-blacklist-tags"
                        type="text"
                        value={tagsInput}
                        onChange={(event) => setTagsInput(event.target.value)}
                        placeholder="태그 입력 (쉼표로 구분)"
                    />
                </div>

                <div>
                    <label htmlFor="box-blacklist-search">
                        제외할 박스
                    </label>

                    <input
                        id="box-blacklist-search"
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="박스 이름 검색"
                    />

                    <div className="box-blacklist-search-results">
                        {filteredBoxes.map((box) => (
                            <label
                                key={box.id}
                                className="box-blacklist-option"
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedBoxIds.includes(box.id)}
                                    onChange={() => handleToggleBox(box.id)}
                                />
                                {box.name}
                            </label>
                        ))}

                        {filteredBoxes.length === 0 && (
                            <p>일치하는 박스가 없습니다.</p>
                        )}
                    </div>

                    <p>
                        선택된 박스: {selectedBoxIds.length}개
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={
                        !tagsInput.trim() ||
                        selectedBoxIds.length === 0
                    }
                >
                    관계 등록
                </button>
            </form>

            <div className="box-blacklist-list">
                <h4>등록된 관계</h4>

                {groupedBlacklist.map((group) => (
                    <div
                        key={group.id}
                        className="box-blacklist-group"
                    >
                        <div>
                            <strong>{group.name} (박스)</strong>

                            {!group.active && (
                                <span style={{ color: "red", marginLeft: 8 }}>
                                    비활성
                                </span>
                            )}
                        </div>

                        {group.tags.map((tag, index) => (
                            <div
                                key={`${group.id}-${tag}-${index}`}
                                className="box-blacklist-tag"
                                style={{ marginLeft: 16 }}
                            >
                                <span>ㄴ {tag}</span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDelete(tag, group.id)
                                    }
                                >
                                    삭제
                                </button>
                            </div>
                        ))}
                    </div>
                ))}

                {groupedBlacklist.length === 0 && (
                    <p>등록된 관계가 없습니다.</p>
                )}
            </div>
        </section>
    );
}

export default BoxBlacklist;
