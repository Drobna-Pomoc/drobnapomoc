import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import { SERVICE_REQUEST_STATUS_LABELS } from '../../utils/serviceRequests';

export interface ClientFilterOption {
	key: string;
	label: string;
}

interface ClientRequestFiltersProps {
	allowedStatuses: readonly ServiceRequestStatus[];
	statusFilter: 'ALL' | ServiceRequestStatus;
	onStatusFilterChange: (status: 'ALL' | ServiceRequestStatus) => void;
	clientOptions: readonly ClientFilterOption[];
	clientFilter: string;
	onClientFilterChange: (clientKey: string) => void;
}

function ClientRequestFilters({
	allowedStatuses,
	statusFilter,
	onStatusFilterChange,
	clientOptions,
	clientFilter,
	onClientFilterChange,
}: ClientRequestFiltersProps) {
	return (
		<div className="client-filters" role="region" aria-label="Filtry zleceń">
			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="client-status-filter">
					Status zlecenia:
				</label>
				<select
					id="client-status-filter"
					className="client-filter-select"
					value={statusFilter}
					onChange={(e) =>
						onStatusFilterChange(e.target.value as 'ALL' | ServiceRequestStatus)
					}
				>
					<option value="ALL">Wszystkie statusy</option>
					{allowedStatuses.map((status) => (
						<option key={status} value={status}>
							{SERVICE_REQUEST_STATUS_LABELS[status]}
						</option>
					))}
				</select>
			</div>

			{clientOptions.length > 1 && (
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="client-person-filter">
						Dla kogo:
					</label>
					<select
						id="client-person-filter"
						className="client-filter-select"
						value={clientFilter}
						onChange={(e) => onClientFilterChange(e.target.value)}
					>
						<option value="ALL">Wszystkie osoby</option>
						{clientOptions.map((option) => (
							<option key={option.key} value={option.key}>
								{option.label}
							</option>
						))}
					</select>
				</div>
			)}
		</div>
	);
}

export default ClientRequestFilters;
