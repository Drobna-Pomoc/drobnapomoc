package com.drobnapomoc.drobnapomoc.caregiver.application.port.out;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.NewCaregiverClient;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface CaregiverLinkRepository {

    boolean hasLiveLinkByCaregiverAndPhone(long caregiverId, String normalizedPhone);

    CaregiverClientLink createPending(long caregiverId, NewCaregiverClient client, Instant now);

    Optional<CaregiverClientLink> findById(long linkId);

    Optional<CaregiverClientLink> findByIdAndCaregiver(long linkId, long caregiverId);

    List<CaregiverClientLink> findByCaregiver(long caregiverId, @Nullable CaregiverLinkStatus status);

    Optional<ClientCaregiverLink> findClientViewById(long linkId);

    Optional<ClientCaregiverLink> findClientViewByIdForAccount(long linkId, long accountId, String accountPhone);

    List<ClientCaregiverLink> findForClientAccount(long accountId, String accountPhone, @Nullable CaregiverLinkStatus status);

    boolean updateActiveClient(
            long linkId,
            long caregiverId,
            String firstName,
            String lastName,
            String street,
            String houseNumber,
            @Nullable String apartmentNumber,
            String postalCode,
            long districtId
    );

    Optional<Long> prepareClientForActivation(long linkId, @Nullable Long seniorAccountId);

    boolean activate(long linkId, long consentId, Instant decidedAt);

    boolean rejectPending(long linkId, Instant now);

    RevokedLinkResult revokeByCaregiver(long linkId, long caregiverId, Instant now);

    RevokedLinkResult revokeActiveByClientAccount(long linkId, long accountId, Instant now);

    boolean canUseClientForRequest(long accountId, long clientId);
}
