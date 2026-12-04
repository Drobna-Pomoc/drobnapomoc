interface DashboardPlaceholderProps {
    message: string;
}

const DashboardPlaceholder = ({ message }: DashboardPlaceholderProps) => {
    return (
        <div className="dashboard-placeholder">
            <p>{ message || 'Błąd generowania tekstu.' }</p>
        </div>
    );
}

export default DashboardPlaceholder;