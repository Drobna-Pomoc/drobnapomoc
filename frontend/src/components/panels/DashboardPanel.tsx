import ServiceRequestForm from "../forms/ServiceRequestForm"
import type { DashboardTabId } from "../../pages/DashboardPage"

interface DashboardPanelProps {
    activeTab: DashboardTabId;
    hasContractorRole: boolean;
    hasConsultantRole: boolean;
}

const DashboardPanel = ({ activeTab, hasContractorRole, hasConsultantRole }: DashboardPanelProps) => {
    return (
        <section className="dashboard-panel" role="tabpanel">
            {activeTab === 'client' && (
                <>
                    <h2 className="dashboard-panel-heading">Nowe zlecenie pomocy</h2>
                    <p className="dashboard-panel-lead">
                        Wypełnij poniższy formularz, aby zgłosić potrzebną pomoc.
                    </p>
                    <ServiceRequestForm />
                </>
            )}

            {activeTab === 'contractor' && (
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
            )}

            {activeTab === 'consultant' && (
                <div className="dashboard-placeholder">
                    <h2 className="dashboard-panel-heading">Panel konsultanta</h2>
                    <p>Tutaj wkrótce pojawi się lista zgłoszeń do obsługi.</p>
                </div>
            )}

            {activeTab === 'admin' && (
                <div className="dashboard-placeholder">
                    <h2 className="dashboard-panel-heading">Panel administratora</h2>
                    <p>Tutaj wkrótce pojawią się narzędzia administracyjne.</p>
                </div>
            )}

            {activeTab === 'settings' && (
                <div className="dashboard-placeholder">
                    <h2 className="dashboard-panel-heading">Ustawienia konta</h2>
                    <p>Tutaj wkrótce będziesz mógł zarządzać danymi swojego konta.</p>
                </div>
            )}
        </section>
    )
}

export default DashboardPanel