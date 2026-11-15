"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeoService = void 0;
const common_1 = require("@nestjs/common");
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_INTERVAL_MS = 1100;
let GeoService = class GeoService {
    cache = new Map();
    lastRequestAt = 0;
    async search(query) {
        const q = query.trim();
        if (!q)
            return null;
        const cached = this.cache.get(q);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.value;
        }
        const value = await this.fetchFromNominatim(q);
        this.cache.set(q, { value, expiresAt: Date.now() + CACHE_TTL_MS });
        return value;
    }
    async fetchFromNominatim(q) {
        await this.throttle();
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
            const res = await fetch(url, {
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'TimeQR-EventApp/1.0',
                },
                signal: controller.signal,
            });
            if (!res.ok)
                return null;
            const data = (await res.json());
            const first = data?.[0];
            if (!first)
                return null;
            return { lat: Number(first.lat), lon: Number(first.lon) };
        }
        catch {
            return null;
        }
        finally {
            clearTimeout(timeout);
        }
    }
    async throttle() {
        const elapsed = Date.now() - this.lastRequestAt;
        if (elapsed < MIN_INTERVAL_MS) {
            await new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS - elapsed));
        }
        this.lastRequestAt = Date.now();
    }
};
exports.GeoService = GeoService;
exports.GeoService = GeoService = __decorate([
    (0, common_1.Injectable)()
], GeoService);
//# sourceMappingURL=geo.service.js.map