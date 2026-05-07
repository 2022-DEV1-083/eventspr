package org.eventapp.eventspr.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VendorNotificationService {
    private final Map<UUID, List<SseEmitter>> emitterMap = new ConcurrentHashMap<>();
    private static final long DEFAULT_TIMEOUT = Duration.ofMinutes(30).toMillis();

    public SseEmitter subscribe(UUID vendorId) {
        SseEmitter emitter = new SseEmitter(DEFAULT_TIMEOUT);
        emitter.onCompletion(() -> removeEmitter(vendorId, emitter));
        emitter.onTimeout(() -> removeEmitter(vendorId, emitter));
        emitter.onError(e -> removeEmitter(vendorId, emitter));
        emitterMap.computeIfAbsent(vendorId, k -> new ArrayList<>()).add(emitter);
        trySend(emitter, SseEmitter.event().name("INIT").data("subscribed"));
        return emitter;
    }

    public void send(UUID vendorId, String type, Object payload) {
        List<SseEmitter> emitters = emitterMap.getOrDefault(vendorId, Collections.emptyList());
        List<SseEmitter> dead = new ArrayList<>();
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(type).data(payload));
            } catch (IOException e) {
                dead.add(emitter);
            }
        }
        if (!dead.isEmpty()) {
            emitters.removeAll(dead);
        }
    }

    private void trySend(SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException ignored) {
        }
    }

    private void removeEmitter(UUID vendorId, SseEmitter emitter) {
        List<SseEmitter> list = emitterMap.get(vendorId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitterMap.remove(vendorId);
            }
        }
    }
}
