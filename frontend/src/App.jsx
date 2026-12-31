
import { useState } from "react";
import FileBrowser from "./components/FileBrowser";
import BoxManager from "./components/BoxManager";

function App() {
    const [selectedBoxId, setSelectedBoxId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const handleFileRegistered = () => {
        setRefreshKey((current) => current + 1);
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
            />
        </main>
    );
}

export default App;
