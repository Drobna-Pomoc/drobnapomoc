package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestLinksApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestLinksApiController;
import com.drobnapomoc.drobnapomoc.api.model.LinkServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetLinkServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(ServiceRequestLinksApiController.class)
@Import({ServiceRequestLinksApiDelegateImpl.class, ServiceRequestWebMapperImpl.class,
        ServiceRequestExceptionHandler.class})
class ServiceRequestLinksControllerTest extends BaseControllerTest {

    private static final String PATH = BASE_PATH + ServiceRequestLinksApi.PATH_GET_LINK_SERVICE_REQUEST;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final Instant NOW = Instant.parse("2026-11-23T11:00:00Z");

    @MockitoBean
    private GetLinkServiceRequestUseCase getUseCase;

    @Test
    void testGetLinkServiceRequest_givenTrackingLinkWithoutSession_shouldReturnRequestWithoutClientData(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(getUseCase.getForLink(TOKEN)).willReturn(request());

        // when
        final var result = getAnonymous(PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(json(result)).doesNotContain("Kowalska").doesNotContain("+48600000001");
        final var body = body(result, LinkServiceRequestRest.class);
        softly.assertThat(body.getStatus()).isEqualTo(ServiceRequestStatusRest.PRICED);
        softly.assertThat(body.getDescription()).isEqualTo("Cieknie kran.");
    }

    @Test
    void testGetLinkServiceRequest_givenExpiredLink_shouldReturnGone() {
        // given
        given(getUseCase.getForLink(TOKEN)).willThrow(new AccessLinkExpiredException());

        // when
        final var result = getAnonymous(PATH, TOKEN);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.GONE);
    }

    private static ServiceRequest request() {
        return new ServiceRequest(
                1024L, 15L, ServiceRequestStatus.PRICED, RequestChannel.WEB_FORM, 3L, "Cieknie kran.", null, null,
                NotifyTarget.CAREGIVER,
                new ServiceRequestClient("Anna", "Kowalska", "+48600000001", "Polna", "1", null, "00-001", 7L),
                8000L, 15000L, NOW, NOW.plusSeconds(86_400), 5L, null, NOW, NOW
        );
    }
}
