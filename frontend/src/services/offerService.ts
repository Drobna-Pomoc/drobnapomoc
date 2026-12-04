import { listMyOffers } from "../api/generated/offers";
import type {
    OfferList
} from "../api/generated/offers-model";
import { handleApi } from "./apiGateway";

export async function fetchListMyOffers(): Promise<OfferList> {
    return handleApi(listMyOffers, { successStatuses: [200] });
}