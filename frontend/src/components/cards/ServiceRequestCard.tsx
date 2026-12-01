import type { ServiceRequestListing } from "../../api/generated/service-requests-model";

interface ServiceRequestCardProps {
    request: ServiceRequestListing;
}



const ServiceRequestCard = ({ request }: ServiceRequestCardProps) => {
    return (
        <li>
            {request.description}
        </li>
    );
}

export default ServiceRequestCard;