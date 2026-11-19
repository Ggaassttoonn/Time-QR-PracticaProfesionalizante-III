import { Response } from 'express';
export declare function opcionesCookieSesion(res: Response, maxAgeMs: number): {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
};
