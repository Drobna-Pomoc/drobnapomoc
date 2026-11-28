package com.drobnapomoc.drobnapomoc.contractor.adapter.out.dictionary;

import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorDictionaryPort;
import com.drobnapomoc.drobnapomoc.dictionary.application.port.in.DictionaryLookupUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ContractorDictionaryAdapter implements ContractorDictionaryPort {

    private final DictionaryLookupUseCase dictionaryLookup;

    @Override
    public boolean activeCategoryExists(final long categoryId) {
        return dictionaryLookup.findActiveCategory(categoryId).isPresent();
    }

    @Override
    public boolean districtExists(final long districtId) {
        return dictionaryLookup.districtExists(districtId);
    }
}
