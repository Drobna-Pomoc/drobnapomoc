package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.ConsentPolicyRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentSourceRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentPolicy;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface ConsentWebMapper {

    ConsentPolicyRest toRest(ConsentPolicy policy);

    ConsentRest toRest(Consent consent);

    List<ConsentRest> toRestConsents(List<Consent> consents);

    ConsentTypeRest toRest(ConsentType type);

    ConsentSourceRest toRest(ConsentSource source);

    @Nullable
    ConsentType toDomain(@Nullable ConsentTypeRest type);

    @Nullable
    ConsentSource toDomain(@Nullable ConsentSourceRest source);
}
