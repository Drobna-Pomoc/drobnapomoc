import type {
    CityList,
    ServiceCategoryList
} from "../api/generated/dictionaries-model";
import {
    listCities,
    listServiceCategories
} from "../api/generated/dictionaries";
import { fetchFromApi } from "./apiGateway";

const CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export async function fetchListCities(): Promise<CityList> {
    let response;
    try {
        response = await listCities();
    } catch {
        throw new Error(CONNECTION_ERROR);
    }
    if (response.status === 200) {
        return response.data;
    }
    throw new Error('Nie udało się pobrać listy miast.');
}

export async function fetchServiceCategoryList(): Promise<ServiceCategoryList> {
    let response;
    try {
        response = await listServiceCategories();
    } catch {
        throw new Error(CONNECTION_ERROR);
    }
    if (response.status === 200) {
        return response.data;
    }
    throw new Error('Nie udało się pobrać listy kategorii zleceń');
}