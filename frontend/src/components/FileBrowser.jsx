
import { useState } from "react";
import { fileApi } from "../api/fileApi";
import { boxApi } from "../api/boxApi";
import "./FileBrowser.css";

function FileTreeNode({
                          entry,
                          onRegisterFile,
                          loading
                      }) {
    const [expanded, setExpanded] = useState(false);
    const [children, setChildren] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");

    const isFolder = entry.type === "folder";

    const toggleFolder = async () => {
        if (!isFolder || loading) return;

        if (expanded) {
            setExpanded(false);
            return;
        }

        if (!loaded) {
            try {
                setError("");

                const result = await fileApi.listEntries(
                    entry.relativePath
                );

                setChildren(result.entries);
                setLoaded(true);
            } catch (error) {
                setError(error.message);
                return;
            }
        }

        setExpanded(true);
    };

    return (
        <div className="tree-node">
            <div className="tree-entry">
                {isFolder ? (
                    <button
                        className="tree-toggle"
                        onClick={toggleFolder}
                        disabled={loading}
                    >
                        {expanded ? "▼" : "▶"} 📁 {entry.name}
                    </button>
                ) : (
                    <button
                        className="tree-file"
                        onDoubleClick={() =>
                            onRegisterFile(entry.relativePath)
                        }
                        disabled={loading}
                        title="더블클릭하여 선택된 Box에 등록"
                    >
                        📄 {entry.name}
                    </button>
                )}
            </div>

            {error && (
                <p className="tree-error">{error}</p>
            )}

            {isFolder && expanded && (
                <div className="tree-children">
                    {children.length > 0 ? (
                        children.map((child) => (
                            <FileTreeNode
                                key={child.relativePath}
                                entry={child}
                                onRegisterFile={onRegisterFile}
                                loading={loading}
                            />
                        ))
                    ) : (
                        <div className="tree-empty">
                            비어 있는 폴더
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function FileBrowser({ selectedBoxId, onFileRegistered }) {
    const [rootPath, setRootPath] = useState("");
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [treeVersion, setTreeVersion] = useState(0);

    const selectFolder = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await fileApi.selectFolder();

            if (result.canceled) return;

            setRootPath(result.rootPath);
            setEntries(result.entries);
            setTreeVersion((version) => version + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const refreshFiles = async () => {
        if (!rootPath) return;

        try {
            setLoading(true);
            setError("");

            const result = await fileApi.listEntries("");

            setEntries(result.entries);
            setTreeVersion((version) => version + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const registerFile = async (relativePath) => {
        if (!selectedBoxId) {
            setError("먼저 TXT를 등록할 Box를 선택해 주세요.");
            return;
        }

        try {
            setError("");

            await boxApi.addFile(selectedBoxId, relativePath);

            onFileRegistered?.();

        } catch (error) {
            setError(error.message);
        }
    };

    return (
        <div className="file-browser">
            <div className="file-browser-header">
                <h2>파일 탐색기</h2>

                <div className="file-browser-actions">
                    <button
                        onClick={selectFolder}
                        disabled={loading}
                    >
                        폴더 선택
                    </button>

                    <button
                        onClick={refreshFiles}
                        disabled={loading || !rootPath}
                    >
                        새로고침
                    </button>
                </div>
            </div>

            {rootPath && (
                <p className="file-root-path">
                    탐색 위치: {rootPath}
                </p>
            )}

            {loading && <p>처리 중...</p>}

            {error && (
                <p className="file-error">{error}</p>
            )}

            <div className="file-browser-content">
                <div className="file-tree">
                    {entries.map((entry) => (
                        <FileTreeNode
                            key={`${treeVersion}-${entry.relativePath}`}
                            entry={entry}
                            onRegisterFile={registerFile}
                            loading={loading}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default FileBrowser;
