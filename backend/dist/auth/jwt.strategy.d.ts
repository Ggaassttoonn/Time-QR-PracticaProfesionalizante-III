import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../common/domain.types';
import { UsersRepository } from '../users/users.repository';
declare const JwtStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtStrategy extends JwtStrategy_base {
    private readonly configService;
    private readonly usersRepository;
    constructor(configService: ConfigService, usersRepository: UsersRepository);
    validate(payload: JwtPayload): Promise<import("../common/domain.types").Usuario>;
}
export {};
