import type { ServiceRequest } from '../../api/generated/service-requests-model';
import {
	NOTIFY_TARGET_LABELS,
	REQUEST_CHANNEL_LABELS,
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
} from '../../utils/serviceRequests';

interface ServiceRequestInfoSectionsProps {
	request: ServiceRequest;
	locationName?: string;
}

function formatPreferredWindow(preferredFrom?: string, preferredTo?: string): string {
	if (preferredFrom && preferredTo) {
		return `${formatDateTime(preferredFrom)} – ${formatDateTime(preferredTo)}`;
	}
	if (preferredFrom) {
		return `Od ${formatDateTime(preferredFrom)}`;
	}
	if (preferredTo) {
		return `Do ${formatDateTime(preferredTo)}`;
	}
	return 'Nie określono';
}

function ServiceRequestInfoSections({
	request,
	locationName,
}: ServiceRequestInfoSectionsProps) {
	const hasEstimate =
		request.estimateMinMinor != null && request.estimateMaxMinor != null;

	return (
		<>
			<section className="sr-details-section" aria-labelledby="sr-details-info-heading">
				<h3 id="sr-details-info-heading" className="sr-details-section-heading">
					Szczegóły zgłoszenia
				</h3>
				<p className="sr-details-description">{request.description}</p>
				<dl className="sr-details-grid">
					<div className="sr-details-item">
						<dt>Szacunkowy koszt</dt>
						<dd>
							{hasEstimate
								? `${formatPln(request.estimateMinMinor!)} – ${formatPln(request.estimateMaxMinor!)}`
								: 'Oczekuje na wycenę'}
						</dd>
					</div>
					<div className="sr-details-item">
						<dt>Preferowany termin</dt>
						<dd>
							{formatPreferredWindow(request.preferredFrom, request.preferredTo)}
						</dd>
					</div>
					<div className="sr-details-item">
						<dt>Kanał zgłoszenia</dt>
						<dd>{REQUEST_CHANNEL_LABELS[request.channel]}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Powiadomienia o ofertach</dt>
						<dd>{NOTIFY_TARGET_LABELS[request.notifyTarget]}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Data zgłoszenia</dt>
						<dd>{formatDateTime(request.createdAt)}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Ostatnia aktualizacja</dt>
						<dd>{formatDateTime(request.updatedAt)}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Ważne do</dt>
						<dd>{formatDateTime(request.expiresAt)}</dd>
					</div>
				</dl>
			</section>

			<section className="sr-details-section" aria-labelledby="sr-details-client-heading">
				<h3 id="sr-details-client-heading" className="sr-details-section-heading">
					Osoba i adres wykonania usługi
				</h3>
				<dl className="sr-details-grid">
					<div className="sr-details-item">
						<dt>Osoba</dt>
						<dd>{formatClientName(request.client)}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Telefon kontaktowy</dt>
						<dd>
							<a
								href={`tel:${request.client.phone}`}
								className="sr-assignment-phone-link"
							>
								{request.client.phone}
							</a>
						</dd>
					</div>
					<div className="sr-details-item sr-details-item-full">
						<dt>Adres</dt>
						<dd>{formatClientAddress(request.client, locationName)}</dd>
					</div>
				</dl>
			</section>
		</>
	);
}

export default ServiceRequestInfoSections;
