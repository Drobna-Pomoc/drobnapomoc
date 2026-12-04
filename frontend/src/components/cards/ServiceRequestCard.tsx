import type { ServiceRequestListing } from "../../api/generated/service-requests-model";
import type { District } from "../../api/generated/dictionaries-model";

interface ServiceRequestCardProps {
    request: ServiceRequestListing;
    district?: District;
}

const ServiceRequestCard = ({ request, district }: ServiceRequestCardProps) => {
    return (
        <li>
            {district?.name ?? 'Nieznana dzielnica'}
            {request?.description ?? 'Brak opisu'}
        </li>
    );
}

export default ServiceRequestCard;