import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAsyncData } from '../src/hooks/useAsyncData';
import {
	useDictionaries,
	useListCities,
	useServiceCategoryList,
} from '../src/hooks/useDictionaries';
import * as dictionariesService from '../src/services/dictionariesService';
import type { City, ServiceCategory } from '../src/api/generated/dictionaries-model';

vi.mock('../src/services/dictionariesService', () => ({
	fetchCities: vi.fn(),
	fetchServiceCategories: vi.fn(),
}));

describe('shared data hooks', () => {
	const mockCities: City[] = [
		{
			id: 1,
			name: 'Warszawa',
			districts: [
				{ id: 10, name: 'Mokotów' },
				{ id: 11, name: 'Wola' },
			],
		},
	];
	const mockCategories: ServiceCategory[] = [
		{ id: 1, name: 'Hydraulik' },
		{ id: 2, name: 'Elektryk' },
	];

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('useAsyncData', () => {
		it('loads async data, handles error, and recovers via forceReload', async () => {
			const fetcher = vi
				.fn<() => Promise<string>>()
				.mockRejectedValueOnce(new Error('Błąd sieci'))
				.mockResolvedValueOnce('gotowe');

			const { result } = renderHook(() => useAsyncData(fetcher));

			expect(result.current.isLoading).toBe(true);

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});
			expect(result.current.error).toBe('Błąd sieci');
			expect(result.current.data).toBeNull();

			act(() => {
				result.current.forceReload();
			});

			await waitFor(() => {
				expect(result.current.data).toBe('gotowe');
			});
			expect(result.current.error).toBeNull();
			expect(result.current.isLoading).toBe(false);
		});

		it('does not fetch when enabled is false and respects initialData', () => {
			const fetcher = vi.fn<() => Promise<string>>().mockResolvedValue('remote');

			const { result } = renderHook(() =>
				useAsyncData(fetcher, { enabled: false, initialData: 'cached' })
			);

			expect(fetcher).not.toHaveBeenCalled();
			expect(result.current.isLoading).toBe(false);
			expect(result.current.error).toBeNull();
			expect(result.current.data).toBe('cached');
		});

		it('ignores late resolution after unmount', async () => {
			let resolvePromise!: (value: string) => void;
			const fetcher = vi.fn(
				() =>
					new Promise<string>((resolve) => {
						resolvePromise = resolve;
					})
			);

			const { unmount } = renderHook(() => useAsyncData(fetcher));
			unmount();
			resolvePromise('spóźnione');
			await Promise.resolve();
			expect(fetcher).toHaveBeenCalledTimes(1);
		});
	});

	describe('useDictionaries', () => {
		it('fetches cities and categories and builds lookup maps', async () => {
			vi.mocked(dictionariesService.fetchCities).mockResolvedValue(mockCities);
			vi.mocked(dictionariesService.fetchServiceCategories).mockResolvedValue(mockCategories);

			const { result } = renderHook(() => useDictionaries());

			expect(result.current.isLoading).toBe(true);

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.cities).toEqual(mockCities);
			expect(result.current.categories).toEqual(mockCategories);
			expect(result.current.categoryNameById.get(1)).toBe('Hydraulik');
			expect(result.current.locationByDistrictId.get(10)).toBe('Warszawa, Mokotów');
			expect(result.current.error).toBeNull();

			act(() => {
				result.current.forceReload();
			});
			await waitFor(() => {
				expect(dictionariesService.fetchCities).toHaveBeenCalledTimes(2);
			});
		});

		it('skips fetching when initialCities and initialCategories are provided', () => {
			const { result: citiesHook } = renderHook(() =>
				useListCities({ initialCities: mockCities })
			);
			const { result: categoriesHook } = renderHook(() =>
				useServiceCategoryList({ initialCategories: mockCategories })
			);

			expect(dictionariesService.fetchCities).not.toHaveBeenCalled();
			expect(dictionariesService.fetchServiceCategories).not.toHaveBeenCalled();
			expect(citiesHook.current.cities).toEqual(mockCities);
			expect(categoriesHook.current.categories).toEqual(mockCategories);
		});
	});
});
