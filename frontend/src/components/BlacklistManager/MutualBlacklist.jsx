
import { useState } from "react";

function MutualBlacklist({ blacklist, onChange }) {
    const [wordsA, setWordsA] = useState("");
    const [wordsB, setWordsB] = useState("");

    const handleAdd = (event) => {
        event.preventDefault();

        const aWords = wordsA
            .split(",")
            .map((word) => word.trim())
            .filter(Boolean);

        const bWords = wordsB
            .split(",")
            .map((word) => word.trim())
            .filter(Boolean);

        if (aWords.length === 0 || bWords.length === 0) return;

        const updated = [...blacklist];

        const existing = new Set(
            updated.map((pair) => {
                const first = pair.first.toLowerCase();
                const second = pair.second.toLowerCase();

                return [first, second].sort().join("|");
            })
        );

        for (const a of aWords) {
            for (const b of bWords) {
                const first = a.toLowerCase();
                const second = b.toLowerCase();

                // 자기 자신과의 관계 제외
                if (first === second) continue;

                // 양방향 관계를 하나의 쌍으로 관리
                const key = [first, second].sort().join("|");

                // 이미 등록된 관계 제외
                if (existing.has(key)) continue;

                updated.push({
                    first: a,
                    second: b
                });

                existing.add(key);
            }
        }

        onChange(updated);

        setWordsA("");
        setWordsB("");
    };

    const handleDelete = (index) => {
        onChange(blacklist.filter((_, i) => i !== index));
    };

    const relationships = blacklist
        .flatMap((pair, index) => [
            {
                key: `${index}-forward`,
                index,
                from: pair.first,
                to: pair.second
            },
            {
                key: `${index}-reverse`,
                index,
                from: pair.second,
                to: pair.first
            }
        ])
        .sort((a, b) => {
            const firstCompare = a.from.localeCompare(b.from);
            return firstCompare || a.to.localeCompare(b.to);
        });

    return (
        <section className="mutual-blacklist">
            <h3>상호 블랙리스트</h3>

            <form onSubmit={handleAdd}>
                <div>
                    <label htmlFor="mutual-words-a">금지어 A</label>
                    <input
                        id="mutual-words-a"
                        type="text"
                        value={wordsA}
                        onChange={(event) => setWordsA(event.target.value)}
                        placeholder="단어 입력 (쉼표로 구분)"
                    />
                </div>

                <div>
                    <label htmlFor="mutual-words-b">금지어 B</label>
                    <input
                        id="mutual-words-b"
                        type="text"
                        value={wordsB}
                        onChange={(event) => setWordsB(event.target.value)}
                        placeholder="단어 입력 (쉼표로 구분)"
                    />
                </div>

                <button type="submit">관계 등록</button>
            </form>

            <ul>
                {relationships.map((relationship) => (
                    <li key={relationship.key}>
                        <span>
                            {relationship.from} → {relationship.to}
                        </span>

                        <button
                            type="button"
                            onClick={() => handleDelete(relationship.index)}
                        >
                            삭제
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default MutualBlacklist;
