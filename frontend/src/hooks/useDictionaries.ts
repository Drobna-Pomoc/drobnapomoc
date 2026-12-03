import { useCallback, useMemo } from 'react';
import type { City, ServiceCategory } from '../api/generated/dictionaries-model';
import {
	fetchCities,
	fetchServiceCategories,
} from '../services/dictionariesService';
import { useAsyncData } from './useAsyncData';

const EMPTY_CITIES: City[] = [];
const EMPTY_CATEGORIES: ServiceCategory[] = [];

export function useListCities(options?: { enabled?: boolean; initialCities?: City[] }) {
	const initialCities = options?.initialCities;
	const hasInitial = Boolean(initialCities && initialCities.length > 0);
	const enabled = (options?.enabled ?? true) && !hasInitial;

	const { data, isLoading, error, errorStatus, forceReload } = useAsyncData(fetchCities, {
		enabled,
		initialData: hasInitial ? initialCities : null,
	});

	const cities = hasInitial && initialCities ? initialCities : (data ?? EMPTY_CITIES);

	const locationByDistrictId = useMemo(() => {
		const map = new Map<number, string>();
		for (const city of cities) {
			for (const district of city.districts) {
				map.set(district.id, `${city.name}, ${district.name}`);
			}
		}
		return map;
	}, [cities]);

	return { cities, locationByDistrictId, isLoading, error, errorStatus, forceReload };
}

export function useServiceCategoryList(options?: {
	enabled?: boolean;
	initialCategories?: ServiceCategory[];
}) {
	const initialCategories = options?.initialCategories;
	const hasInitial = Boolean(initialCategories && initialCategories.length > 0);
	const enabled = (options?.enabled ?? true) && !hasInitial;

	const { data, isLoading, error, errorStatus, forceReload } = useAsyncData(
		fetchServiceCategories,
		{
			enabled,
			initialData: hasInitial ? initialCategories : null,
		}
	);

	const categories =
		hasInitial && initialCategories ? initialCategories : (data ?? EMPTY_CATEGORIES);

	return { categories, isLoading, error, errorStatus, forceReload };
}

export function useDictionaries(options?: {
	initialCities?: City[];
	initialCategories?: ServiceCategory[];
}) {
	const {
		cities,
		locationByDistrictId,
		isLoading: isLoadingCities,
		error: citiesError,
		errorStatus: citiesErrorStatus,
		forceReload: reloadCities,
	} = useListCities({ initialCities: options?.initialCities });

	const {
		categories,
		isLoading: isLoadingCategories,
		error: categoriesError,
		errorStatus: categoriesErrorStatus,
		forceReload: reloadCategories,
	} = useServiceCategoryList({ initialCategories: options?.initialCategories });

	const categoryNameById = useMemo(
		() => new Map(categories.map((category) => [category.id, category.name])),
		[categories]
	);

	const forceReload = useCallback(() => {
		reloadCities();
		reloadCategories();
	}, [reloadCities, reloadCategories]);

	return {
		cities,
		categories,
		categoryNameById,
		locationByDistrictId,
		isLoading: isLoadingCities || isLoadingCategories,
		error: citiesError ?? categoriesError,
		errorStatus: citiesErrorStatus ?? categoriesErrorStatus,
		forceReload,
	};
}
