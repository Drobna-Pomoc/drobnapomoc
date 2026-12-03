import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import {
	SERVICE_REQUEST_PROGRESS_STEPS,
	getProgressStepperState,
} from '../../utils/serviceRequests';

interface ProgressStepperProps {
	status: ServiceRequestStatus;
	variant?: 'details' | 'link';
}

function ProgressStepper({ status, variant = 'details' }: ProgressStepperProps) {
	const stepperState = getProgressStepperState(status);
	if (!stepperState) {
		return null;
	}

	const isLink = variant === 'link';

	return (
		<ol
			className={isLink ? 'al-stepper' : 'sr-details-stepper'}
			aria-label="Postęp realizacji zlecenia"
		>
			{SERVICE_REQUEST_PROGRESS_STEPS.map((step, index) => {
				const isDone = index < stepperState.completedCount;
				const isCurrent = index === stepperState.currentIndex;

				const stepClass = isLink
					? `al-stepper-step${isDone ? ' al-stepper-step-done' : ''}${isCurrent ? ' al-stepper-step-current' : ''}`
					: `sr-details-step ${
							isDone
								? 'sr-details-step-done'
								: isCurrent
									? 'sr-details-step-current'
									: 'sr-details-step-upcoming'
						}`;

				return (
					<li
						key={step.status}
						className={stepClass}
						aria-current={isCurrent ? 'step' : undefined}
					>
						<span
							className={isLink ? 'al-stepper-dot' : 'sr-details-step-dot'}
							aria-hidden="true"
						>
							{isDone ? '✓' : index + 1}
						</span>
						<span className={isLink ? 'al-stepper-label' : 'sr-details-step-label'}>
							{step.label}
						</span>
					</li>
				);
			})}
		</ol>
	);
}

export default ProgressStepper;
