export interface ApiErrorPayload {
  code?: string;
  message?: string;
  errors?: Array<{ field?: string; message?: string }>;
}

type ApiResult<T> = {
	data: T | ApiErrorPayload;
	status: number;
	headers: Headers;
};

const CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export async function handleApi<T> (
    apiCall: () => Promise<ApiResult<T>>,
    successStatus: readonly number[] = [200]
): Promise<T> {
    let response: ApiResult<T>;

    try {
        response = await apiCall();
    } catch {
        throw new Error(CONNECTION_ERROR)
    }
    if (successStatus.includes(response.status)) {
        return response.data as T;
    }
    const payload = response.data as ApiErrorPayload;
    throw new Error(payload?.message ?? `Błąd serwera (${response.status})`)
}