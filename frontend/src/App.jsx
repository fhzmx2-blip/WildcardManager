
import { useCallback, useState } from "react";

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
                readText: relativePath => fileApi.readText(relativePath),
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
        <main>
            <h1>WildcardManager3.0</h1>

            <FileBrowser
                selectedBoxId={selectedBoxId}
                onFileRegistered={handleFileRegistered}
            />

            <BoxManager
                selectedBoxId={selectedBoxId}
                onSelectBox={setSelectedBoxId}
                refreshKey={refreshKey}
                onDrawDataChange={handleDrawDataChange}
            />

            <section className="draw-controls">
                <h2>추첨</h2>

                <label>
                    반복 횟수
                    <input
                        type="number"
                        min="1"
                        step="1"
                        value={repeatCount}
                        onChange={(event) => {
                            setRepeatCount(event.target.value);
                        }}
                    />
                </label>

                <button
                    onClick={handleDraw}
                    disabled={drawing}
                >
                    {drawing ? "추첨 중..." : "추첨 실행"}
                </button>

                {drawError && (
                    <p className="box-manager-error">{drawError}</p>
                )}
            </section>

            <BlacklistManager
                simpleBlacklist={simpleBlacklist}
                onSimpleBlacklistChange={setSimpleBlacklist}
                mutualBlacklist={mutualBlacklist}
                onMutualBlacklistChange={setMutualBlacklist}
                boxBlacklist={boxBlacklist}
                onBoxBlacklistChange={setBoxBlacklist}
                boxes={drawData.boxes}
            />

            <DrawResults results={drawResults} />
        </main>
    );
}

export default App;
