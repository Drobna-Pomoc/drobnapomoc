import { fetchListCities, fetchServiceCategoryList } from "../services/dictionariesService";
import { useAsyncData } from "./useAsyncData";

export function useListCities() {
    const { data: cities, isLoading, error, forceReload } = useAsyncData(fetchListCities)
    return { cities, isLoading, error, forceReload }
}

export function useServiceCategoryList() {
    const { data: serviceCategoryList, isLoading, error, forceReload } = useAsyncData(fetchServiceCategoryList)
    return { serviceCategoryList, isLoading, error, forceReload }
}