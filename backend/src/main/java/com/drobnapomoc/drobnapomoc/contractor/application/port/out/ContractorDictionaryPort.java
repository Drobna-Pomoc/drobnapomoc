package com.drobnapomoc.drobnapomoc.contractor.application.port.out;

public interface ContractorDictionaryPort {

    boolean activeCategoryExists(long categoryId);

    boolean districtExists(long districtId);
}
