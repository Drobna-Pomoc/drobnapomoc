import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ConsultantOverviewView } from '@/features/consultant/components/consultant-overview-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantOverviewRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ConsultantOverviewView
				onOpenServiceRequests={(status) =>
					navigate(
						paths.app.consultant.requests.getHref(
							status && status !== 'ALL' ? { status } : undefined
						)
					)
				}
				onOpenNewRequest={() => navigate(paths.app.consultant.newRequest.getHref())}
				onOpenOffers={() => navigate(paths.app.consultant.offers.getHref())}
				onOpenAssignments={(status) =>
					navigate(
						paths.app.consultant.assignments.getHref(
							status && status !== 'ALL' ? { status } : undefined
						)
					)
				}
				onOpenAssignmentDetail={(id) =>
					navigate(paths.app.consultant.assignments.getHref({ id }))
				}
				onOpenComplaints={(status) =>
					navigate(
						paths.app.consultant.complaints.getHref(
							status && status !== 'ALL' ? { status } : undefined
						)
					)
				}
				onOpenComplaintDetail={(id) =>
					navigate(paths.app.consultant.complaints.getHref({ id }))
				}
				onOpenContractors={(status) =>
					navigate(
						paths.app.consultant.contractors.getHref(
							status && status !== 'ALL' ? { status } : undefined
						)
					)
				}
				onOpenContractorDetail={(id) =>
					navigate(paths.app.consultant.contractors.getHref({ id }))
				}
				onOpenConsents={() => navigate(paths.app.consultant.consents.getHref())}
			/>
		</Authorization>
	);
}

export default ConsultantOverviewRoute;
