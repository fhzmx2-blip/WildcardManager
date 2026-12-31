import { useCallback, useState } from "react";
import "./App.css";

import FileBrowser from "./components/FileBrowser";
import BoxManager from "./components/BoxManager";
import BlacklistManager from "./components/BlacklistManager/BlacklistManager";
import DrawResults from "./components/DrawResults";

import { fileApi } from "./api/fileApi";
import { runDraw } from "./features/draw/drawEngine";

function App() {
    const [selectedBoxId, setSelectedBoxId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const [drawData, setDrawData] = useState({
        boxes: [],
        edges: []
    });

    const [simpleBlacklist, setSimpleBlacklist] = useState([]);
    const [mutualBlacklist, setMutualBlacklist] = useState([]);
    const [boxBlacklist, setBoxBlacklist] = useState([]);

    const [repeatCount, setRepeatCount] = useState("1");
    const [drawing, setDrawing] = useState(false);
    const [drawResults, setDrawResults] = useState([]);
    const [drawError, setDrawError] = useState("");

    const handleFileRegistered = () => {
        setRefreshKey((current) => current + 1);
    };

    const handleDrawDataChange = useCallback((data) => {
        setDrawData(data);
    }, []);

    const handleDraw = async () => {
        if (drawing) return;

        try {
            setDrawing(true);
            setDrawError("");
            setDrawResults([]);

            const results = await runDraw({
                boxes: drawData.boxes,
                edges: drawData.edges,
                readText: (relativePath) => fileApi.readText(relativePath),
                repeatCount,
                simpleBlacklist,
                mutualBlacklist,
                boxBlacklist
            });

            setDrawResults(results);
        } catch (error) {
            setDrawError(error.message || "추첨 중 오류가 발생했습니다.");
        } finally {
            setDrawing(false);
        }
    };

    return (
        <main className="app">
            <header className="app-header">
                <h1>WildcardManager3.0</h1>

                <section className="draw-controls">
                    <span>횟수</span>
                    <input
                        type="number"
                        min="1"
                        step="1"
                        value={repeatCount}
                        onChange={(event) => {
                            setRepeatCount(event.target.value);
                        }}
                    />

                    <button
                        className="draw-button"
                        onClick={handleDraw}
                        disabled={drawing}
                    >
                        {drawing ? "실행 중..." : "실행"}
                    </button>
                </section>
            </header>

            {drawError && (
                <p className="draw-error">{drawError}</p>
            )}

            <section className="workspace-grid">
                {/* 1열: 파일 로더 */}
                <section className="workspace-column file-column">
                    <h2>파일 불러오기</h2>

                    <div className="column-content">
                        <FileBrowser
                            selectedBoxId={selectedBoxId}
                            onFileRegistered={handleFileRegistered}
                        />
                    </div>
                </section>

                {/* 2열: 박스 관리자 */}
                <section className="workspace-column box-column">
                    <h2>박스</h2>

                    <div className="column-content">
                        <BoxManager
                            selectedBoxId={selectedBoxId}
                            onSelectBox={setSelectedBoxId}
                            refreshKey={refreshKey}
                            onDrawDataChange={handleDrawDataChange}
                        />
                    </div>
                </section>

                {/* 3열: 블랙리스트 */}
                <section className="workspace-column blacklist-column">
                    <h2>블랙리스트</h2>

                    <div className="column-content">
                        <BlacklistManager
                            simpleBlacklist={simpleBlacklist}
                            onSimpleBlacklistChange={setSimpleBlacklist}
                            mutualBlacklist={mutualBlacklist}
                            onMutualBlacklistChange={setMutualBlacklist}
                            boxBlacklist={boxBlacklist}
                            onBoxBlacklistChange={setBoxBlacklist}
                            boxes={drawData.boxes}
                        />
                    </div>
                </section>

                {/* 4열: 결과 */}
                <section className="workspace-column result-column">
                    <h2>결과</h2>

                    <div className="column-content">
                        <DrawResults results={drawResults} />
                    </div>
                </section>
            </section>
        </main>
    );
}

export default App;
