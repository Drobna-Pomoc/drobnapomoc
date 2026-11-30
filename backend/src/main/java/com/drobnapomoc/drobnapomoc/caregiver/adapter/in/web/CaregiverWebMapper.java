package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverSummaryRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkCaregiverInvitationRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateCaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClient;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface CaregiverWebMapper {

    RequestCaregiverLinkCommand toCommand(CaregiverClientInputRest rest);

    UpdateCaregiverClientCommand toUpdateCommand(long linkId, UpdateCaregiverClientInputRest rest);

    @Mapping(target = "hasAccount", expression = "java(client.hasAccount())")
    CaregiverClientRest toRest(CaregiverClient client);

    CaregiverSummaryRest toRest(CaregiverSummary summary);

    CaregiverLinkStatusRest toRest(CaregiverLinkStatus status);

    @Nullable
    CaregiverLinkStatus toDomain(@Nullable CaregiverLinkStatusRest status);

    CaregiverClientLinkRest toRest(CaregiverClientLink link);

    ClientCaregiverLinkRest toRest(ClientCaregiverLink link);

    @Mapping(target = "caregiverFirstName", source = "caregiver.firstName")
    @Mapping(target = "caregiverLastName", source = "caregiver.lastName")
    LinkCaregiverInvitationRest toLinkRest(ClientCaregiverLink link);

    List<CaregiverClientLinkRest> toRestCaregiverLinks(List<CaregiverClientLink> links);

    List<ClientCaregiverLinkRest> toRestClientLinks(List<ClientCaregiverLink> links);
}
