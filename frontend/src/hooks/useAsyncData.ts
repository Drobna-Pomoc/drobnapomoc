import { useState, useEffect, useCallback } from "react";

export function useAsyncData<T>(fetcher: () => Promise<T>) {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [trigger, setTrigger] = useState(0);

    const forceReload = useCallback(() => {
        setError(null);
        setIsLoading(true);
        setTrigger((prev) => prev + 1);
    }, [])

    useEffect(() => {
        let isIgnored = false;

        async function execute() {
            try {
                const result = await fetcher();
                if (!isIgnored)
                    setData(result);
            } catch (err) {
                if (!isIgnored)
                    setError(err instanceof Error ? err.message : 'Wystąpił nieznany błąd');
            } finally {
                if (!isIgnored)
                    setIsLoading(false);
            }
        }

        void execute();
        return () => {
            isIgnored = true;
        }

    }, [fetcher, trigger]);

    return { data, isLoading, error, forceReload };
}