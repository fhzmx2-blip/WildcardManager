
const START_ID = "__start__";
const END_ID = "__end__";

function passesProbability(probability = 100) {
    const value = Number(probability);

    if (!Number.isFinite(value)) return false;
    if (value <= 0) return false;
    if (value >= 100) return true;

    return Math.random() * 100 < value;
}

function getOrderedBoxIds(edges) {
    const orderedIds = [];
    const visited = new Set();

    let currentId = START_ID;

    while (currentId !== END_ID) {
        if (visited.has(currentId)) {
            throw new Error("워크스페이스 연결에 순환 경로가 있습니다.");
        }

        visited.add(currentId);

        const edge = edges.find((item) => item.source === currentId);

        if (!edge) {
            throw new Error("START에서 END까지 Box 연결을 완성해 주세요.");
        }

        currentId = edge.target;

        if (currentId !== END_ID) {
            orderedIds.push(currentId);
        }
    }

    return orderedIds;
}

function getLines(content) {
    return String(content ?? "")
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .filter((line) => line.trim() !== "");
}

function chooseRandom(items) {
    if (items.length === 0) return null;

    return items[Math.floor(Math.random() * items.length)];
}

function applyExtraTags(line, extraTags) {
    const prompt = line.trim();
    const tags = String(extraTags ?? "").trim();

    if (!tags) return prompt;

    const separator = prompt.endsWith(",") ? " " : ", ";

    return `${prompt}${separator}${tags}`;
}

function getTags(value) {
    return String(value ?? "")
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
}

function isBlacklisted(line, blacklistSet) {
    return getTags(line).some((tag) => blacklistSet.has(tag));
}

function isMutuallyBlocked(line, blockedTags) {
    return getTags(line).some((tag) => blockedTags.has(tag));
}

function createMutualMap(mutualBlacklist) {
    const mutualMap = new Map();

    for (const pair of mutualBlacklist) {
        if (!pair?.first || !pair?.second) continue;

        const first = pair.first.trim().toLowerCase();
        const second = pair.second.trim().toLowerCase();

        if (!first || !second || first === second) continue;

        if (!mutualMap.has(first)) {
            mutualMap.set(first, new Set());
        }

        if (!mutualMap.has(second)) {
            mutualMap.set(second, new Set());
        }

        mutualMap.get(first).add(second);
        mutualMap.get(second).add(first);
    }

    return mutualMap;
}

function updateMutualBlacklist(line, extraTags, mutualMap, blockedTags) {
    const selectedTags = [
        ...getTags(line),
        ...getTags(extraTags)
    ];

    for (const tag of selectedTags) {
        const targets = mutualMap.get(tag);

        if (!targets) continue;

        for (const target of targets) {
            blockedTags.add(target);
        }
    }
}

// 트리거 태그와 제외할 박스 ID의 관계 생성
function createBoxBlacklistMap(boxBlacklist) {
    const blacklistMap = new Map();

    for (const item of boxBlacklist) {
        if (!item?.tag || !item?.boxId) continue;

        const tag = item.tag.trim().toLowerCase();

        if (!tag) continue;

        if (!blacklistMap.has(tag)) {
            blacklistMap.set(tag, new Set());
        }

        blacklistMap.get(tag).add(item.boxId);
    }

    return blacklistMap;
}

// 선택된 TXT 및 ExtraTags에서 트리거 태그를 찾아 제외 박스를 등록
function updateBoxBlacklist(line, extraTags, blacklistMap, blockedBoxIds) {
    const selectedTags = [
        ...getTags(line),
        ...getTags(extraTags)
    ];

    for (const tag of selectedTags) {
        const targetBoxIds = blacklistMap.get(tag);

        if (!targetBoxIds) continue;

        for (const boxId of targetBoxIds) {
            blockedBoxIds.add(boxId);
        }
    }
}

export async function runDraw({
                                  boxes,
                                  edges,
                                  readText,
                                  repeatCount = 1,
                                  simpleBlacklist = [],
                                  mutualBlacklist = [],
                                  boxBlacklist = []
                              }) {
    if (!Array.isArray(boxes) || !Array.isArray(edges)) {
        throw new Error("Box 및 워크스페이스 데이터가 올바르지 않습니다.");
    }

    if (typeof readText !== "function") {
        throw new Error("TXT 파일을 읽을 수 있는 함수가 필요합니다.");
    }

    if (
        !Array.isArray(simpleBlacklist) ||
        !Array.isArray(mutualBlacklist) ||
        !Array.isArray(boxBlacklist)
    ) {
        throw new Error("블랙리스트 데이터가 올바르지 않습니다.");
    }

    const count = Number(repeatCount);

    if (!Number.isInteger(count) || count < 1) {
        throw new Error("반복 횟수는 1 이상의 정수여야 합니다.");
    }

    const blacklistSet = new Set(
        simpleBlacklist.map((word) =>
            String(word).trim().toLowerCase()
        )
    );

    const mutualMap = createMutualMap(mutualBlacklist);
    const boxBlacklistMap = createBoxBlacklistMap(boxBlacklist);

    const orderedBoxIds = getOrderedBoxIds(edges);
    const boxMap = new Map(boxes.map((box) => [box.id, box]));

    // 같은 파일은 전체 추첨 과정에서 한 번만 읽습니다.
    const fileCache = new Map();

    const loadFileLines = async (relativePath) => {
        if (!fileCache.has(relativePath)) {
            fileCache.set(
                relativePath,
                readText(relativePath).then((result) => {
                    if (!result || typeof result.content !== "string") {
                        throw new Error(
                            `TXT 파일을 읽을 수 없습니다: ${relativePath}`
                        );
                    }

                    return getLines(result.content);
                })
            );
        }

        return fileCache.get(relativePath);
    };

    const results = [];

    for (let runIndex = 0; runIndex < count; runIndex += 1) {
        const drawnOriginalLines = new Set();
        const selectedPrompts = [];

        // 반복마다 임시 블랙리스트 초기화
        const blockedTags = new Set();
        const blockedBoxIds = new Set();

        for (const boxId of orderedBoxIds) {
            // 이전에 선택된 태그가 제외 대상으로 지정한 박스라면 건너뜁니다.
            if (blockedBoxIds.has(boxId)) continue;

            const box = boxMap.get(boxId);

            if (!box || box.enabled === false) continue;
            if (!passesProbability(box.probability ?? 100)) continue;

            for (const unit of box.units || []) {
                if (unit.enabled === false) continue;

                // 일반 TXT
                if (unit.type === "file") {
                    if (!unit.relativePath) continue;
                    if (!passesProbability(unit.probability ?? 100)) continue;

                    const lines = await loadFileLines(unit.relativePath);

                    const candidates = lines.filter(
                        (line) =>
                            !drawnOriginalLines.has(line) &&
                            !isBlacklisted(line, blacklistSet) &&
                            !isMutuallyBlocked(line, blockedTags)
                    );

                    const selectedLine = chooseRandom(candidates);

                    if (selectedLine === null) continue;

                    drawnOriginalLines.add(selectedLine);

                    selectedPrompts.push(
                        applyExtraTags(selectedLine, unit.extraTags)
                    );

                    updateMutualBlacklist(
                        selectedLine,
                        unit.extraTags,
                        mutualMap,
                        blockedTags
                    );

                    updateBoxBlacklist(
                        selectedLine,
                        unit.extraTags,
                        boxBlacklistMap,
                        blockedBoxIds
                    );

                    continue;
                }

                // 그룹
                if (unit.type === "group") {
                    if (!passesProbability(unit.probability ?? 100)) continue;

                    const candidates = [];

                    for (const child of unit.units || []) {
                        if (child.type !== "file" || child.enabled === false) {
                            continue;
                        }

                        if (!child.relativePath) continue;

                        const lines = await loadFileLines(child.relativePath);

                        for (const line of lines) {
                            if (
                                !drawnOriginalLines.has(line) &&
                                !isBlacklisted(line, blacklistSet) &&
                                !isMutuallyBlocked(line, blockedTags)
                            ) {
                                candidates.push({
                                    line,
                                    extraTags: child.extraTags
                                });
                            }
                        }
                    }

                    const selected = chooseRandom(candidates);

                    if (selected === null) continue;

                    drawnOriginalLines.add(selected.line);

                    selectedPrompts.push(
                        applyExtraTags(selected.line, selected.extraTags)
                    );

                    updateMutualBlacklist(
                        selected.line,
                        selected.extraTags,
                        mutualMap,
                        blockedTags
                    );

                    updateBoxBlacklist(
                        selected.line,
                        selected.extraTags,
                        boxBlacklistMap,
                        blockedBoxIds
                    );
                }
            }
        }

        results.push(selectedPrompts.filter(Boolean).join(" "));
    }

    return results;
}
