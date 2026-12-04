import DashboardPlaceholder from "./DashboardPlaceholder";
import { useState } from "react";
import SetValueButton from "../common/setValueButton";
import ContractorPanelContent from "../common/ContractorPanelContent";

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
            <h2 className="dashboard-panel-heading">Panel wykonawcy</h2>
            <SetValueButton
                label="Wkonywane zlecenia"
                targetValue={1}
                currentValue={display}
                setValue={setDisplay}
            />
            <SetValueButton
                label="Oczekujące zlecenia"
                targetValue={2}
                currentValue={display}
                setValue={setDisplay}
            />
            <SetValueButton
                label="Nowe zlecenia"
                targetValue={3}
                currentValue={display}
                setValue={setDisplay}
            />
            <ContractorPanelContent display={display} />
        </div>
    )
}

export default ContractorPanel