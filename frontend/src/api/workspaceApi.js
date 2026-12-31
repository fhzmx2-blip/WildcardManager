
const API_BASE_URL = "http://localhost:3000/api/workspace";

async function request(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Workspace API 요청에 실패했습니다."
        );
    }

    return data;
}

export const workspaceApi = {
    get() {
        return request(API_BASE_URL);
    },

    save(workspace) {
        return request(API_BASE_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(workspace)
        });
    }
};
