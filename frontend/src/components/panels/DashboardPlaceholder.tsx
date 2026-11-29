interface DashboardPlaceholderProps {
    message: String;
}

const DashboardPlaceholder = ({ message }: DashboardPlaceholderProps) => {
    return (
        <div className="dashboard-placeholder">
            <h2 className="dashboard-panel-heading">Panel wykonawcy</h2>
            <p>{ message || 'Błąd generowania tekstu.' }</p>
        </div>
    );
}

export default DashboardPlaceholder;