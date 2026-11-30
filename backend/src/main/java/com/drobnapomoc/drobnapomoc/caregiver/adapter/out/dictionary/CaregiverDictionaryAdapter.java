package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.dictionary;

import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverDictionaryPort;
import com.drobnapomoc.drobnapomoc.dictionary.application.port.in.DictionaryLookupUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class CaregiverDictionaryAdapter implements CaregiverDictionaryPort {

    private final DictionaryLookupUseCase dictionaryLookup;

    @Override
    public boolean districtExists(final long districtId) {
        return dictionaryLookup.districtExists(districtId);
    }
}
