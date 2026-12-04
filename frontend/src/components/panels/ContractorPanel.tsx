import DashboardPlaceholder from "./DashboardPlaceholder";
import { useListOpenServiceRequests } from "../../hooks/useServiceRequest";
import { useListCities } from "../../hooks/useDictionaries";
import { useState, useMemo } from "react";
import ServiceRequestListButton from "../common/ServiceRequestListButton";
import ServiceRequestList from "../common/ServiceRequestsList";

interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {
    const { listingList, isLoading: isLoadingListOpenServiceRequests } = useListOpenServiceRequests();
    const { cities, isLoading: isLoadingListCities } = useListCities();

    const listingOpenServiceRequestList = listingList?.data ?? [];

    const districts = useMemo(() => {
        const citiesList = cities?.data ?? [];
        return new Map(
            citiesList
                .flatMap((city) => city.districts)
                .map((district) => [district.id, district])
            )
        }, [cities?.data]
    )

    const [display, setDisplay] = useState(1);

    if (!hasContractorRole) {
        return (
            <DashboardPlaceholder message={
                'Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł złożyć wniosek o dołączenie do grona naszych specjalistów.'
            } />
        )
    }

    if (isLoadingListOpenServiceRequests || isLoadingListCities) {
        return (
            <DashboardPlaceholder message='Ładowanie danych...'/>
        )
    }

    if (listingOpenServiceRequestList.length === 0) {
        return (
            <DashboardPlaceholder message={
                'Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolic'
            } />
        )
    }

    return (
        <div>
            <ServiceRequestListButton
                label="Wkonywane zlecenia"
                targetValue={1}
                currentValue={display}
                setValue={setDisplay}
            />
            <ServiceRequestListButton
                label="Oczekujące zlecenia"
                targetValue={2}
                currentValue={display}
                setValue={setDisplay}
            />
            <ServiceRequestListButton
                label="Nowe zlecenia"
                targetValue={3}
                currentValue={display}
                setValue={setDisplay}
            />
            <ServiceRequestList display={display} districts={districts} listingOpenServiceRequestList={listingOpenServiceRequestList} />
        </div>
    )
}

export default ContractorPanel