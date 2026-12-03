export interface ApiErrorPayload {
  code?: string;
  message?: string;
  errors?: Array<{ field?: string; message?: string }>;
}

function isSuccessStatus(status: number): boolean {
    return status >= 200 && status < 300;
}

type ApiSuccess<T> = {
    data: T;
    status: number;
    headers: Headers;
}

type ApiFailure = {
    data: ApiErrorPayload;
    status: number;
    headers: Headers;
}

type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export async function fetchFromApi<T> (
    apiCall: () => Promise<ApiResult<T>>
): Promise<T> {
    let response = await apiCall();

    if (isSuccessStatus(response.status)) {
        return (response as ApiSuccess<T>).data;
    }

    const errorData = response.data as ApiErrorPayload;
    throw new Error(errorData.message ?? `Błąd serwera (${response.status})`)
}

export async function executeMutation() {
    //TODO
}