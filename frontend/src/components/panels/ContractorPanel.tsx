import DashboardPlaceholder from "./DashboardPlaceholder";
import { useListOpenServiceRequests } from "../../hooks/useServiceRequest";
import ServiceRequestCard from "../cards/ServiceRequestCard";

interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {
    const { listingList, isLoading } = useListOpenServiceRequests();

    const listingServiceRequestList = listingList?.data ?? [];

    if (!hasContractorRole) {
        return (
            <DashboardPlaceholder message={
                'Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł złożyć wniosek o dołączenie do grona naszych specjalistów.'
            } />
        )
    }

    if (isLoading) {
        return (
            <DashboardPlaceholder message='Ładowanie danych...'/>
        )
    }

    if (listingServiceRequestList.length === 0) {
        return (
            <DashboardPlaceholder message={
                'Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolic'
            } />
        )
    }

    return (
        <ul>
            {listingServiceRequestList.map((request) => (
                <ServiceRequestCard key={request.id} request={request} />
            ))}
        </ul>
    )
}

export default ContractorPanel