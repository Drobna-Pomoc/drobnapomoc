package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorAccountSummaryRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorApplicationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorVerificationStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateContractorProfileInputRest;
import com.drobnapomoc.drobnapomoc.contractor.application.command.SubmitContractorApplicationCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.command.UpdateContractorProfileCommand;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorAccount;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
        componentModel = "spring",
        unmappedTargetPolicy = ReportingPolicy.ERROR,
        uses = MappingTool.class
)
interface ContractorWebMapper {

    SubmitContractorApplicationCommand toCommand(ContractorApplicationInputRest rest);

    UpdateContractorProfileCommand toCommand(UpdateContractorProfileInputRest rest);

    @Nullable ContractorVerificationStatus toDomain(@Nullable ContractorVerificationStatusRest status);

    ContractorVerificationStatusRest toRest(ContractorVerificationStatus status);

    ContractorAccountSummaryRest toRest(ContractorAccount account);

    ContractorProfileRest toRest(ContractorProfile profile);

    @Mapping(target = "verificationStatus", source = "profile.verificationStatus")
    @Mapping(target = "bio", source = "profile.bio")
    @Mapping(target = "applicationNote", source = "profile.applicationNote")
    @Mapping(target = "rejectionReason", source = "profile.rejectionReason")
    @Mapping(target = "verifiedBy", source = "profile.verifiedBy")
    @Mapping(target = "verifiedAt", source = "profile.verifiedAt")
    @Mapping(target = "submittedAt", source = "profile.submittedAt")
    @Mapping(target = "categoryIds", source = "profile.categoryIds")
    @Mapping(target = "districtIds", source = "profile.districtIds")
    AdminContractorProfileRest toRest(AdminContractorProfile adminProfile);

    List<AdminContractorProfileRest> toAdminListRest(List<AdminContractorProfile> profiles);
}
