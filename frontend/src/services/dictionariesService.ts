import type {
    CityList,
    ServiceCategoryList
} from "../api/generated/dictionaries-model";
import {
    listCities,
    listServiceCategories
} from "../api/generated/dictionaries";
import { handleApi } from "./apiGateway";

export async function fetchListCities(): Promise<CityList | null> {
    return handleApi(listCities, { successStatuses: [200] });
}

export async function fetchServiceCategoryList(): Promise<ServiceCategoryList | null> {
    return handleApi(listServiceCategories, { successStatuses: [200] });
}