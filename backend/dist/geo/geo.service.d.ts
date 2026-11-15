export interface GeoPoint {
    lat: number;
    lon: number;
}
export declare class GeoService {
    private readonly cache;
    private lastRequestAt;
    search(query: string): Promise<GeoPoint | null>;
    private fetchFromNominatim;
    private throttle;
}
