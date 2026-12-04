import DashboardPlaceholder from "./DashboardPlaceholder";
import { useState } from "react";
import ServiceRequestListButton from "../common/ServiceRequestListButton";
import ServiceRequestList from "../common/ServiceRequestList";

interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {

    const [display, setDisplay] = useState(1);

    if (!hasContractorRole) {
        return (
            <DashboardPlaceholder message={
                'Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł złożyć wniosek o dołączenie do grona naszych specjalistów.'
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
            <ServiceRequestList display={display} />
        </div>
    )
}

export default ContractorPanel