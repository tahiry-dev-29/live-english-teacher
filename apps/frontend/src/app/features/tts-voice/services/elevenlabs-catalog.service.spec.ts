import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { untracked } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ElevenLabsCatalogService } from './elevenlabs-catalog.service';
import { ApiKeyService } from '@features/settings/services/api-key.service';
import { API_URLS } from '@shared/constants/api-config';
import { KNOWN_TTS_PROVIDERS } from './elevenlabs-audio.util';

/**
 * Lets a resource settle after an HttpTestingController flush: rxResource /
 * httpResource resolve on a real timer, and their computeds only re-run on the
 * next tick — a macrotask has to elapse between the flush and the read.
 */
async function settle(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
  TestBed.tick();
}

/**
 * Regression coverage for the dev-loop crash: when the backend is briefly
 * unreachable (NX restarts it on rebuild, so every in-flight request dies with
 * status 0 / NS_ERROR_CONNECTION_REFUSED) the httpResources go to `error`.
 *
 * `Resource.value()` THROWS a `ResourceValueError` in that state, so reading it
 * from a `computed()` aborted change detection and surfaced as
 * "Unhandled application error ... Resource is currently in an error state".
 */
describe('ElevenLabsCatalogService (backend unreachable)', () => {
  let service: ElevenLabsCatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ElevenLabsCatalogService,
        {
          provide: ApiKeyService,
          useValue: {
            getTtsHeaders: vi
              .fn()
              .mockReturnValue({ 'x-tts-provider': 'elevenlabs' }),
            customKeys: vi.fn().mockReturnValue({}),
            getKey: vi.fn().mockReturnValue(''),
          },
        },
      ],
    });
    service = TestBed.inject(ElevenLabsCatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    http.verify();
  });

  it('falls back to defaults instead of throwing when every request fails', async () => {
    service.ensureProvidersLoaded();
    service.loadVoicesForProvider('elevenlabs', true);
    service.loadTtsModelsForProvider('elevenlabs', true);
    await settle();

    // status 0 === connection refused (Firefox: NS_ERROR_CONNECTION_REFUSED).
    http
      .expectOne(API_URLS.ttsProviders)
      .flush('boom', { status: 0, statusText: 'Unknown Error' });
    http
      .expectOne(API_URLS.voices)
      .flush('boom', { status: 0, statusText: 'Unknown Error' });
    http
      .expectOne(API_URLS.ttsModels)
      .flush('boom', { status: 0, statusText: 'Unknown Error' });
    await settle();

    // The three signals templates read must never throw in the error state.
    expect(() => service.providers()).not.toThrow();
    expect(() => service.voices()).not.toThrow();
    expect(() => service.ttsModels()).not.toThrow();

    expect(service.providers()).toEqual(KNOWN_TTS_PROVIDERS);
    expect(service.voices()).toEqual([]);
    expect(service.ttsModels()).toEqual([]);
    // status 0 must not be reported as "Catalog unavailable (0)": the request
    // never reached the server, so name the real cause.
    expect(untracked(() => service.liveError())).toMatch(/unreachable/i);
  });

  it('degrades to empty lists on a failed reload, then recovers', async () => {
    service.ensureProvidersLoaded();
    service.loadVoicesForProvider('elevenlabs', true);
    service.loadTtsModelsForProvider('elevenlabs', true);
    await settle();

    http
      .expectOne(API_URLS.ttsProviders)
      .flush(KNOWN_TTS_PROVIDERS.slice(0, 1));
    http.expectOne(API_URLS.voices).flush([{ id: 'v1', name: 'Ada' }]);
    http.expectOne(API_URLS.ttsModels).flush([{ id: 'm1', name: 'Turbo' }]);
    await settle();

    expect(service.voices()).toEqual([{ id: 'v1', name: 'Ada' }]);
    expect(service.ttsModels()).toEqual([{ id: 'm1', name: 'Turbo' }]);

    // Reload while the backend is restarting: httpResource does NOT keep the
    // last-good value in the error state, so the signals must fall back to the
    // empty defaults — and, above all, must not throw into change detection.
    service.loadVoicesForProvider('elevenlabs', true);
    service.loadTtsModelsForProvider('elevenlabs', true);
    await settle();
    http
      .expectOne(API_URLS.voices)
      .flush('boom', { status: 0, statusText: 'Unknown Error' });
    http
      .expectOne(API_URLS.ttsModels)
      .flush('boom', { status: 0, statusText: 'Unknown Error' });
    await settle();

    expect(() => service.voices()).not.toThrow();
    expect(() => service.ttsModels()).not.toThrow();
    expect(service.voices()).toEqual([]);
    expect(service.ttsModels()).toEqual([]);

    // Backend back up → the next load repopulates the catalog.
    service.loadVoicesForProvider('elevenlabs', true);
    service.loadTtsModelsForProvider('elevenlabs', true);
    await settle();
    http.expectOne(API_URLS.voices).flush([{ id: 'v2', name: 'Grace' }]);
    http.expectOne(API_URLS.ttsModels).flush([{ id: 'm2', name: 'Flash' }]);
    await settle();

    expect(service.voices()).toEqual([{ id: 'v2', name: 'Grace' }]);
    expect(service.ttsModels()).toEqual([{ id: 'm2', name: 'Flash' }]);
    expect(untracked(() => service.liveError())).toBeNull();
  });
});
