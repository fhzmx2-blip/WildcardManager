import { useCallback, useEffect, useState } from "react";
import { boxApi } from "../../../api/boxApi";

export default function useBoxData(refreshKey, onError) {
    const [boxes, setBoxes] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadBoxes = useCallback(async () => {
        try {
            setLoading(true);
            onError("");
            setBoxes(await boxApi.getAll());
        } catch (error) {
            onError(error.message || "Box 목록을 불러오지 못했습니다.");
        } finally {
            setLoading(false);
        }
    }, [onError]);

    useEffect(() => {
        loadBoxes();
    }, [loadBoxes, refreshKey]);

    const createBox = useCallback(async () => {
        const box = await boxApi.create();
        setBoxes((current) => [...current, box]);
        return box;
    }, []);

    const updateBox = useCallback(async (id, updates) => {
        const updatedBox = await boxApi.update(id, updates);
        setBoxes((current) => current.map((box) =>
            box.id === id ? updatedBox : box
        ));
        return updatedBox;
    }, []);

    const deleteBox = useCallback(async (id) => {
        await boxApi.delete(id);
        setBoxes((current) => current.filter((box) => box.id !== id));
    }, []);

    return {
        boxes,
        setBoxes,
        loading,
        loadBoxes,
        createBox,
        updateBox,
        deleteBox
    };
}
