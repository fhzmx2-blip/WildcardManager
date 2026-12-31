
function BoxItemList({ box }) {
    if (!box) {
        return (
            <section className="box-item-list">
                <h2>Box 내용</h2>
                <p>Box를 선택해 주세요.</p>
            </section>
        );
    }

    return (
        <section className="box-item-list">
            <h2>{box.name}</h2>

            {box.units.length === 0 ? (
                <p>등록된 TXT 파일이 없습니다.</p>
            ) : (
                <div>
                    {box.units.map((unit) => (
                        <div key={unit.id}>
                            {unit.fileName}
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default BoxItemList;
