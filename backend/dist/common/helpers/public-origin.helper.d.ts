import type { Request } from 'express';
export declare function getPublicOrigin(req?: Pick<Request, 'protocol' | 'get'>): string;
export declare function isLocalOrigin(origin: string): boolean;
export declare function getRequestOrigin(req?: Pick<Request, 'protocol' | 'get'>): string;
export declare function getOAuthOrigin(req?: Pick<Request, 'protocol' | 'get'>): string;
