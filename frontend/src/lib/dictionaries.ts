import { useCallback, useMemo } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { listCities, listServiceCategories } from '@/api/generated/dictionaries';
import type {
	City,
	CityList,
	ServiceCategory,
	ServiceCategoryList,
} from '@/api/generated/dictionaries-model';
import { ApiError, getErrorMessage, unwrapApiResponse } from '@/lib/api-client';

const EMPTY_CITIES: City[] = [];
const EMPTY_CATEGORIES: ServiceCategory[] = [];

export const dictionariesKeys = {
	all: ['dictionaries'] as const,
	cities: () => [...dictionariesKeys.all, 'cities'] as const,
	categories: () => [...dictionariesKeys.all, 'categories'] as const,
};

export async function fetchCities(): Promise<City[]> {
	const result = await unwrapApiResponse<CityList>(() => listCities(), {
		fallbackError: 'Nie udało się pobrać listy miast.',
		skipUnauthorizedRedirect: true,
	});
	return result.data;
}

export async function fetchServiceCategories(): Promise<ServiceCategory[]> {
	const result = await unwrapApiResponse<ServiceCategoryList>(() => listServiceCategories(), {
		fallbackError: 'Nie udało się pobrać listy kategorii usług.',
		skipUnauthorizedRedirect: true,
	});
	return result.data;
}

export function getCitiesQueryOptions() {
	return queryOptions({
		queryKey: dictionariesKeys.cities(),
		queryFn: fetchCities,
		staleTime: Infinity,
	});
}

export function getServiceCategoriesQueryOptions() {
	return queryOptions({
		queryKey: dictionariesKeys.categories(),
		queryFn: fetchServiceCategories,
		staleTime: Infinity,
	});
}

export function useCities(options?: { enabled?: boolean; initialCities?: City[] }) {
	const initialCities = options?.initialCities;
	const hasInitial = Boolean(initialCities && initialCities.length > 0);
	const enabled = (options?.enabled ?? true) && !hasInitial;

	const query = useQuery({
		...getCitiesQueryOptions(),
		enabled,
		initialData: hasInitial ? initialCities : undefined,
	});

	const cities = hasInitial && initialCities ? initialCities : (query.data ?? EMPTY_CITIES);

	const locationByDistrictId = useMemo(() => {
		const map = new Map<number, string>();
		for (const city of cities) {
			for (const district of city.districts) {
				map.set(district.id, `${city.name}, ${district.name}`);
			}
		}
		return map;
	}, [cities]);

	const error = query.error ? getErrorMessage(query.error) : null;
	const errorStatus = query.error instanceof ApiError ? query.error.status : null;

	const forceReload = useCallback(() => {
		void query.refetch();
	}, [query]);

	return {
		cities,
		locationByDistrictId,
		isLoading: query.isLoading,
		error,
		errorStatus,
		forceReload,
	};
}

export function useServiceCategories(options?: {
	enabled?: boolean;
	initialCategories?: ServiceCategory[];
}) {
	const initialCategories = options?.initialCategories;
	const hasInitial = Boolean(initialCategories && initialCategories.length > 0);
	const enabled = (options?.enabled ?? true) && !hasInitial;

	const query = useQuery({
		...getServiceCategoriesQueryOptions(),
		enabled,
		initialData: hasInitial ? initialCategories : undefined,
	});

	const categories =
		hasInitial && initialCategories ? initialCategories : (query.data ?? EMPTY_CATEGORIES);

	const categoryNameById = useMemo(
		() => new Map(categories.map((category) => [category.id, category.name])),
		[categories]
	);

	const error = query.error ? getErrorMessage(query.error) : null;
	const errorStatus = query.error instanceof ApiError ? query.error.status : null;

	const forceReload = useCallback(() => {
		void query.refetch();
	}, [query]);

	return {
		categories,
		categoryNameById,
		isLoading: query.isLoading,
		error,
		errorStatus,
		forceReload,
	};
}

export function useDictionaries(options?: {
	initialCities?: City[];
	initialCategories?: ServiceCategory[];
}) {
	const citiesQuery = useCities({ initialCities: options?.initialCities });
	const categoriesQuery = useServiceCategories({
		initialCategories: options?.initialCategories,
	});

	const forceReload = useCallback(() => {
		citiesQuery.forceReload();
		categoriesQuery.forceReload();
	}, [citiesQuery, categoriesQuery]);

	return {
		cities: citiesQuery.cities,
		categories: categoriesQuery.categories,
		categoryNameById: categoriesQuery.categoryNameById,
		locationByDistrictId: citiesQuery.locationByDistrictId,
		isLoading: citiesQuery.isLoading || categoriesQuery.isLoading,
		error: citiesQuery.error ?? categoriesQuery.error,
		errorStatus: citiesQuery.errorStatus ?? categoriesQuery.errorStatus,
		forceReload,
	};
}
