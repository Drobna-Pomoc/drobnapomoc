import { listCities, listServiceCategories } from '../api/generated/dictionaries';
import type {
	City,
	CityList,
	ServiceCategory,
	ServiceCategoryList,
} from '../api/generated/dictionaries-model';
import { unwrapApiResponse } from './apiHelpers';

export async function fetchCities(): Promise<City[]> {
	const result = await unwrapApiResponse<CityList>(() => listCities(), {
		fallbackError: 'Nie udało się pobrać listy miast.',
	});
	return result.data;
}

export async function fetchServiceCategories(): Promise<ServiceCategory[]> {
	const result = await unwrapApiResponse<ServiceCategoryList>(() => listServiceCategories(), {
		fallbackError: 'Nie udało się pobrać listy kategorii usług.',
	});
	return result.data;
}
