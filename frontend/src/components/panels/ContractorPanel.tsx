interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {
    return (
        hasContractorRole ? (
            <div className="dashboard-placeholder">
                <h2 className="dashboard-panel-heading">Panel wykonawcy</h2>
                <p>Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolicy.</p>
            </div>
        ) : (
            <div className="dashboard-placeholder">
                <h2 className="dashboard-panel-heading">Zostań wykonawcą</h2>
                <p>
                    Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł
                    złożyć wniosek o dołączenie do grona naszych specjalistów.
                </p>
            </div>
        )
    )
}

export default ContractorPanel