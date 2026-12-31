
const API_BASE_URL = "http://localhost:3000/api/boxes";

async function request(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Box API 요청에 실패했습니다.");
    }

    return data;
}

export const boxApi = {
    getAll() {
        return request(API_BASE_URL);
    },

    create(name = "새 Box") {
        return request(API_BASE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name })
        });
    },

    update(id, updates) {
        return request(`${API_BASE_URL}/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(updates)
        });
    },

    addFile(id, relativePath) {
        return request(`${API_BASE_URL}/${id}/files`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ relativePath })
        });
    },

    delete(id) {
        return request(`${API_BASE_URL}/${id}`, {
            method: "DELETE"
        });
    }
};
