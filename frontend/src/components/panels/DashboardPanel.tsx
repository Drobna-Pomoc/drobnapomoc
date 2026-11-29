import ServiceRequestForm from "../forms/ServiceRequestForm"
import type { DashboardTabId } from "../../pages/DashboardPage"
import ContractorPanel from "./ContractorPanel";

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
                <ContractorPanel hasContractorRole={hasContractorRole} />
            )}

            {activeTab === 'consultant' && hasConsultantRole && (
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