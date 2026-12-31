const API_BASE_URL = "http://localhost:3000/api/files";

async function request(url, options = {}) {
    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "API 요청에 실패했습니다.");
    }

    return data;
}

export const fileApi = {
    selectFolder() {
        return request(`${API_BASE_URL}/select-folder`, {
            method: "POST"
        });
    },

    listEntries(relativePath = "") {
        const params = new URLSearchParams({
            path: relativePath
        });

        return request(`${API_BASE_URL}/entries?${params}`);
    },

    readText(relativePath) {
        const params = new URLSearchParams({
            path: relativePath
        });

        return request(`${API_BASE_URL}/content?${params}`);
    }
};