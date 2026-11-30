import DashboardPlaceholder from "./DashboardPlaceholder";

interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {
    return (
        hasContractorRole ? (
            <DashboardPlaceholder message={
                'Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolic'
            } />
        ) : (
            <DashboardPlaceholder message={
                'Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł złożyć wniosek o dołączenie do grona naszych specjalistów.'
            } />
        )
    )
}

export default ContractorPanel