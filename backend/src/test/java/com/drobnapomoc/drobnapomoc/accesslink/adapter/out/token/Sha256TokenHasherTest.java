package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.token;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class Sha256TokenHasherTest {

    @Test
    void testHash_givenAbc_shouldReturnKnownDigest() {
        // when
        final var result = new Sha256TokenHasher().hash("abc");

        // then
        assertThat(result).isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }
}
