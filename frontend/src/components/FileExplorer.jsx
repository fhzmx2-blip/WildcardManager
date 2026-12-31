import { useState } from "react";
import "./FileExplorer.css";

const API_URL = "http://localhost:3000/api/files";

function FileExplorer() {
    const [rootPath, setRootPath] = useState("");
    const [currentPath, setCurrentPath] = useState("");
    const [entries, setEntries] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [content, setContent] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function request(url, options) {
        const response = await fetch(url, options);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "요청에 실패했습니다.");
        }

        return data;
    }

    async function selectFolder() {
        setError("");
        setLoading(true);

        try {
            const data = await request(
                `${API_URL}/select-folder`,
                { method: "POST" }
            );

            if (data.cancelled) {
                return;
            }

            setRootPath(data.rootPath);
            setCurrentPath(data.currentPath);
            setEntries(data.entries);
            setSelectedFile(null);
            setContent("");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    async function openFolder(relativePath) {
        setError("");
        setLoading(true);

        try {
            const data = await request(
                `${API_URL}/entries?path=${encodeURIComponent(relativePath)}`
            );

            setCurrentPath(data.currentPath);
            setEntries(data.entries);
            setSelectedFile(null);
            setContent("");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    async function openFile(entry) {
        setError("");
        setLoading(true);

        try {
            const data = await request(
                `${API_URL}/content?path=${encodeURIComponent(entry.relativePath)}`
            );

            setSelectedFile(data.name);
            setContent(data.content);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    function goToParent() {
        if (!currentPath) {
            return;
        }

        const parentPath = currentPath
            .split("/")
            .slice(0, -1)
            .join("/");

        openFolder(parentPath);
    }

    return (
        <section className="file-explorer">
            <header className="file-explorer-header">
                <h2>TXT 파일 탐색기</h2>

                <button
                    type="button"
                    onClick={selectFolder}
                    disabled={loading}
                >
                    폴더 선택
                </button>
            </header>

            {rootPath && (
                <div className="file-explorer-path">
                    <div>선택 폴더: {rootPath}</div>
                    <div>
                        현재 위치: {currentPath || "(최상위 폴더)"}
                    </div>
                </div>
            )}

            {error && (
                <p className="file-explorer-error">{error}</p>
            )}

            <div className="file-explorer-layout">
                <div className="file-explorer-list">
                    <div className="file-explorer-list-header">
                        <strong>파일 목록</strong>

                        <button
                            type="button"
                            onClick={goToParent}
                            disabled={!currentPath || loading}
                        >
                            상위 폴더
                        </button>
                    </div>

                    {!rootPath && (
                        <p>먼저 폴더를 선택해 주세요.</p>
                    )}

                    {rootPath && entries.length === 0 && (
                        <p>표시할 폴더나 TXT 파일이 없습니다.</p>
                    )}

                    {entries.map((entry) => (
                        <button
                            type="button"
                            key={entry.relativePath}
                            className={`file-entry ${
                                selectedFile === entry.name
                                    ? "selected"
                                    : ""
                            }`}
                            onClick={() => {
                                if (entry.type === "folder") {
                                    openFolder(entry.relativePath);
                                } else {
                                    openFile(entry);
                                }
                            }}
                            disabled={loading}
                        >
                            <span>
                                {entry.type === "folder" ? "폴더" : "TXT"}
                            </span>
                            {entry.name}
                        </button>
                    ))}
                </div>

                <div className="file-explorer-preview">
                    <strong>
                        {selectedFile || "파일 미리보기"}
                    </strong>

                    <pre>
                        {content || "TXT 파일을 선택하면 내용이 표시됩니다."}
                    </pre>
                </div>
            </div>

            {loading && (
                <p className="file-explorer-loading">
                    처리 중입니다...
                </p>
            )}
        </section>
    );
}

export default FileExplorer;