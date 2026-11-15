import type { Request } from 'express';
export declare function getPublicOrigin(req?: Pick<Request, 'protocol' | 'get'>): string;
