import type { Assignment } from "../../api/generated/assignments-model";

interface AssignmentCardProps {
    request: Assignment
}

const AssignmentCard = ({ request }: AssignmentCardProps) => {
    return (
        <div>
            AssignmentCard
            { request.id }
        </div>
    )
}

export default AssignmentCard;