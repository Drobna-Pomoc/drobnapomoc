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
    return handleApi(listCities, [200]);
}

export async function fetchServiceCategoryList(): Promise<ServiceCategoryList | null> {
    return handleApi(listServiceCategories, [200]);
}