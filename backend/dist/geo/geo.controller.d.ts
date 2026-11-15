import { GeoService } from './geo.service';
export declare class GeoController {
    private readonly geoService;
    constructor(geoService: GeoService);
    search(q?: string): Promise<{
        point: import("./geo.service").GeoPoint | null;
    }>;
}
