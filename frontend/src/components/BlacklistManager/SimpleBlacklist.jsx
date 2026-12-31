
function SimpleBlacklist({ blacklist, onChange }) {
    const handleAdd = (event) => {
        event.preventDefault();

        const input = event.target.elements.words.value;

        const newWords = input
            .split(",")
            .map((word) => word.trim())
            .filter(Boolean);

        if (newWords.length === 0) return;

        const existing = new Set(
            blacklist.map((word) => word.toLowerCase())
        );

        const updated = [...blacklist];

        for (const word of newWords) {
            const normalized = word.toLowerCase();

            if (!existing.has(normalized)) {
                updated.push(word);
                existing.add(normalized);
            }
        }

        onChange(updated);
        event.target.reset();
    };

    const handleDelete = (targetWord) => {
        onChange(
            blacklist.filter((word) => word !== targetWord)
        );
    };

    return (
        <section className="simple-blacklist">
            <h3>단순 블랙리스트</h3>

            <form onSubmit={handleAdd}>
                <input
                    name="words"
                    type="text"
                    placeholder="단어 입력 (쉼표로 구분)"
                />
                <button type="submit">등록</button>
            </form>

            <ul>
                {blacklist.map((word) => (
                    <li key={word}>
                        <span>{word}</span>
                        <button
                            type="button"
                            onClick={() => handleDelete(word)}
                        >
                            삭제
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default SimpleBlacklist;
