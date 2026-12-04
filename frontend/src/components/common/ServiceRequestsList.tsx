import ServiceRequestCard from "../cards/ServiceRequestCard";
import type { ServiceRequestListing } from "../../api/generated/service-requests-model";
import type { District } from "../../api/generated/dictionaries-model";

interface ServiceRequestListProps {
    display: number;
    districts: Map<number, District>;
    listingOpenServiceRequestList: ServiceRequestListing[];
}

const ServiceRequestList = ({ display, districts, listingOpenServiceRequestList }: ServiceRequestListProps) => {

    return (
        <ul>
            {
                display === 1 &&
                <ul>
                    pierwsza
                </ul>
            }
            {
                display === 2 &&
                <ul>
                    druga
                </ul>
            }
            {
                display === 3 &&
                <ul>
                    {listingOpenServiceRequestList.map((request) => (
                        <ServiceRequestCard key={request.id} request={request} district={districts.get(request.districtId)} />
                    ))}
                </ul>
            }
        </ul>
    )
}

export default ServiceRequestList;