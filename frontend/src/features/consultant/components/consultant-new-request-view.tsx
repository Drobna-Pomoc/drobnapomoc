import { useState } from 'react';
import type { ReactNode } from 'react';
import type { ServiceRequest } from '@/api/generated/service-requests-model';

export interface ConsultantNewRequestViewProps {
	onOpenCreatedRequest: (serviceRequestId: number) => void;
	renderForm: (onCreated: (request: ServiceRequest) => void) => ReactNode;
}

export function ConsultantNewRequestView({
	onOpenCreatedRequest,
	renderForm,
}: ConsultantNewRequestViewProps) {
	const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Nowe zgłoszenie dla klienta</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Zarejestruj zgłoszenie na podstawie rozmowy z klientem lub opiekunem. Po
						zapisaniu możesz od razu przejść do jego obsługi.
					</p>
				</div>
			</div>

			{createdRequest && (
				<div className="role-highlight-box" role="status">
					<strong>Utworzono zgłoszenie #{createdRequest.id}.</strong>
					<div className="consultant-quick-actions">
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => onOpenCreatedRequest(createdRequest.id)}
						>
							Otwórz zgłoszenie #{createdRequest.id} w panelu
						</button>
					</div>
				</div>
			)}

			{renderForm(setCreatedRequest)}
		</div>
	);
}
