import { fetchListCities, fetchServiceCategoryList } from "../services/dictionariesService";
import { useAsyncData } from "./useAsyncData";

export function useListCities() {
    const { data: cities, isLoading, error, refetch } = useAsyncData(fetchListCities)
    return { cities, isLoading, error, refetch }
}

export function useServiceCategoryList() {
    const { data: serviceCategoryList, isLoading, error, refetch } = useAsyncData(fetchServiceCategoryList)
    return { serviceCategoryList, isLoading, error, refetch }
}