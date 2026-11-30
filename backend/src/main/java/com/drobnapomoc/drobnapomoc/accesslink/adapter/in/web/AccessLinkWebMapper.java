package com.drobnapomoc.drobnapomoc.accesslink.adapter.in.web;

import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.api.model.LinkRest;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface AccessLinkWebMapper {

    LinkRest toRest(AccessGrant grant);
}
