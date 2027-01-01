import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as consentsApi from '@/api/generated/consents';
import * as dictionariesApi from '@/api/generated/dictionaries';
import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';
import { useConsentPolicy } from '@/lib/consent-policy';
import { useCities, useDictionaries, useServiceCategories } from '@/lib/dictionaries';
import { createTestQueryClient } from '@/testing/test-utils';

vi.mock('@/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('@/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

function createWrapper() {
	const queryClient = createTestQueryClient();
	return function Wrapper({ children }: { children: ReactNode }) {
		return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
	};
}

describe('shared data hooks (React Query)', () => {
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

	describe('useDictionaries', () => {
		it('fetches cities and categories, builds lookup maps, and refetches via forceReload', async () => {
			vi.mocked(dictionariesApi.listCities).mockResolvedValue({
				status: 200,
				data: { data: mockCities },
				headers: new Headers(),
			});
			vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValue({
				status: 200,
				data: { data: mockCategories },
				headers: new Headers(),
			});

			const { result } = renderHook(() => useDictionaries(), {
				wrapper: createWrapper(),
			});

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
				expect(dictionariesApi.listCities).toHaveBeenCalledTimes(2);
			});
		});

		it('skips fetching when initialCities and initialCategories are provided', () => {
			const wrapper = createWrapper();
			const { result: citiesHook } = renderHook(
				() => useCities({ initialCities: mockCities }),
				{ wrapper }
			);
			const { result: categoriesHook } = renderHook(
				() => useServiceCategories({ initialCategories: mockCategories }),
				{ wrapper }
			);

			expect(dictionariesApi.listCities).not.toHaveBeenCalled();
			expect(dictionariesApi.listServiceCategories).not.toHaveBeenCalled();
			expect(citiesHook.current.cities).toEqual(mockCities);
			expect(categoriesHook.current.categories).toEqual(mockCategories);
		});
	});

	describe('useConsentPolicy', () => {
		it('fetches and caches the active GDPR consent policy', async () => {
			const mockPolicy = {
				policyVersion: '1.0',
				effectiveFrom: '2026-01-01',
				dataProcessingClause: 'Klauzula RODO',
				caregiverRepresentationClause: 'Klauzula opiekuna',
			};
			vi.mocked(consentsApi.getConsentPolicy).mockResolvedValueOnce({
				status: 200,
				data: mockPolicy,
				headers: new Headers(),
			});

			const { result } = renderHook(() => useConsentPolicy(), {
				wrapper: createWrapper(),
			});

			await waitFor(() => {
				expect(result.current.policy).toEqual(mockPolicy);
			});
			expect(result.current.error).toBeNull();
		});
	});
});
