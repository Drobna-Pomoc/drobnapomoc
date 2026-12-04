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

interface RequestOptions {
    successStatuses?: readonly number[];
}

interface NullableRequestOptions extends RequestOptions {
    nullOnStatuses: readonly number[];
}

const CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

const BODYLESS_STATUSES = [204, 205, 304];

export async function handleApi<T>(
    apiCall: () => Promise<ApiResult<T>>,
    options?: RequestOptions
): Promise<T>;

export async function handleApi<T> (
    apiCall: () => Promise<ApiResult<T>>,
    options: NullableRequestOptions
): Promise<T | null>;

export async function handleApi<T> (
    apiCall: () => Promise<ApiResult<T>>,
    options?: RequestOptions & { nullOnStatuses?: readonly number[] }
): Promise<T | null> {
    const successStatuses = options?.successStatuses ?? [200];
    const nullOnStatuses = options?.nullOnStatuses ?? [];

    let response: ApiResult<T>;
    try {
        response = await apiCall();
    } catch {
        throw new Error(CONNECTION_ERROR)
    }
    if (successStatuses.includes(response.status)) {
        if (BODYLESS_STATUSES.includes(response.status)) {
            return undefined as T;
        }
        return response.data as T;
    }
    if (nullOnStatuses.includes(response.status)) {
        return null;
    }
    const payload = response.data as ApiErrorPayload;
    throw new Error(payload?.message ?? `Błąd serwera (${response.status})`)
}