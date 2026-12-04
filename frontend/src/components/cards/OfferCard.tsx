import type { Offer } from "../../api/generated/offers-model";

interface OfferCardProps {
    request: Offer
}

const OfferCard = ({ request }: OfferCardProps) => {
    return (
        <div>
            OfferCard
            {request.id}
        </div>
    )
}

export default OfferCard;