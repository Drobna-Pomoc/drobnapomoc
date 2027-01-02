export type StatusTone = 'info' | 'warning' | 'success' | 'danger' | 'neutral';

export interface PaginationMeta {
	number: number;
	size: number;
	totalElements: number;
	totalPages: number;
}
