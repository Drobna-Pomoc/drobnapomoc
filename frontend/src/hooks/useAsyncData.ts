import { useState, useEffect, useCallback } from "react";

export function useAsyncData<T>(fetcher: () => Promise<T>) {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await fetcher();
            setData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Wystąpił nieznany błąd');
        } finally {
            setIsLoading(false);
        }
    }, [fetcher])

    useEffect(() => {
        void load();
    }, [load]);

    return { data, isLoading, error, refetch: load };
}