package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.CreateOfferInputRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferContractorRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferContractorRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.offer.application.command.SubmitOfferCommand;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface OfferWebMapper {

    SubmitOfferCommand toCommand(long serviceRequestId, CreateOfferInputRest rest);

    OfferRest toRest(Offer offer);

    OfferContractorRest toRest(OfferContractor contractor);

    OfferStatusRest toRest(OfferStatus status);

    @Nullable
    DecisionChannelRest toRest(@Nullable DecisionChannel channel);

    @Nullable
    OfferStatus toDomain(@Nullable OfferStatusRest status);

    List<OfferRest> toRestOffers(List<Offer> offers);

    LinkOfferRest toLinkRest(Offer offer);

    LinkOfferContractorRest toLinkRest(OfferContractor contractor);

    List<LinkOfferRest> toLinkRestOffers(List<Offer> offers);
}
