
export default function DrawResults({ results }) {
    if (!results || results.length === 0) return null;

    return (
        <section className="draw-results">
            <textarea
                className="draw-result-prompt"
                value={results.join("\n")}
                readOnly
                spellCheck={false}
            />
        </section>
    );
}
