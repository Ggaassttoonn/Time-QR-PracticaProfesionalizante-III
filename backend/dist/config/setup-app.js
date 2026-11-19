"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupApp = setupApp;
const common_1 = require("@nestjs/common");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const jwt = __importStar(require("jsonwebtoken"));
const node_fs_1 = require("node:fs");
const node_path_1 = __importDefault(require("node:path"));
const http_exception_filter_1 = require("../common/filters/http-exception.filter");
const api_error_1 = require("../common/exceptions/api.error");
const API_PREFIX = '/api';
const HASHED_ASSETS_RE = /[/\\]assets[/\\]/;
const NEVER_CACHE_RE = /[/\\](?:sw\.js|index\.html|manifest\.webmanifest)$/;
function resolveFrontendDist() {
    const candidates = [
        process.env.FRONTEND_DIST,
        node_path_1.default.join(process.cwd(), '..', 'frontend', 'dist'),
        node_path_1.default.join(process.cwd(), 'frontend', 'dist'),
    ].filter((dir) => Boolean(dir));
    for (const dir of candidates) {
        const resolved = node_path_1.default.resolve(dir);
        if ((0, node_fs_1.existsSync)(node_path_1.default.join(resolved, 'index.html')))
            return resolved;
    }
    return null;
}
function serveFrontend(app) {
    const dist = resolveFrontendDist();
    if (!dist) {
        console.warn('[frontend] No se encontro frontend/dist: solo se responde la API. ' +
            'Corre "npm run build -w frontend" o define FRONTEND_DIST.');
        return;
    }
    app.useStaticAssets(dist, {
        index: 'index.html',
        redirect: false,
        setHeaders: (res, filePath) => {
            if (NEVER_CACHE_RE.test(filePath)) {
                res.setHeader('Cache-Control', 'no-cache');
            }
            else if (HASHED_ASSETS_RE.test(filePath)) {
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
            else {
                res.setHeader('Cache-Control', 'public, max-age=3600');
            }
        },
    });
    app.use((req, res, next) => {
        const isApi = req.path === API_PREFIX || req.path.startsWith(`${API_PREFIX}/`);
        const isGet = req.method === 'GET' || req.method === 'HEAD';
        const looksLikeFile = node_path_1.default.extname(req.path) !== '';
        if (!isGet || isApi || looksLikeFile)
            return next();
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(node_path_1.default.join(dist, 'index.html'), (err) => {
            if (err)
                next(err);
        });
    });
}
function resolveCorsOrigin() {
    const raw = process.env.CORS_ORIGIN ?? process.env.FRONTEND_URL;
    if (raw && raw.trim()) {
        const allowed = raw
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean);
        return (origin, callback) => {
            if (!origin || allowed.includes(origin))
                return callback(null, true);
            return callback(null, false);
        };
    }
    return (origin, callback) => {
        return callback(null, true);
    };
}
function uploadsAuth(req, res, next) {
    const secret = process.env.JWT_SECRET;
    const header = req.headers.authorization;
    const bearer = typeof header === 'string' && header.startsWith('Bearer ')
        ? header.slice('Bearer '.length)
        : null;
    const cookies = req.cookies;
    const fromCookie = cookies?.token;
    const fromQuery = typeof req.query?.token === 'string' ? req.query.token : null;
    const token = bearer ?? (typeof fromCookie === 'string' ? fromCookie : null) ?? fromQuery;
    if (!secret || !token) {
        res.status(401).json({ error: 'No autenticado' });
        return;
    }
    try {
        jwt.verify(token, secret);
        next();
    }
    catch {
        res.status(401).json({ error: 'No autenticado' });
    }
}
function setupApp(app) {
    app.set('trust proxy', 1);
    app.useBodyParser('json', { limit: '10mb' });
    app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });
    app.use((0, cookie_parser_1.default)());
    app.enableCors({
        origin: resolveCorsOrigin(),
        credentials: true,
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        exceptionFactory: (errors) => {
            const message = errors
                .map((e) => Object.values(e.constraints ?? {}).join(', '))
                .filter(Boolean)
                .join('; ');
            return new api_error_1.ApiError(message || 'Datos invalidos', 400);
        },
    }));
    app.useGlobalFilters(new http_exception_filter_1.HttpExceptionFilter());
    app.setGlobalPrefix('api');
    const uploadsDir = node_path_1.default.join(process.cwd(), 'uploads');
    if (!(0, node_fs_1.existsSync)(uploadsDir)) {
        (0, node_fs_1.mkdirSync)(uploadsDir, { recursive: true });
    }
    app.use('/api/uploads', uploadsAuth);
    app.useStaticAssets(uploadsDir, {
        prefix: '/api/uploads/',
        dotfiles: 'deny',
        index: false,
        maxAge: '1d',
    });
    serveFrontend(app);
    return app;
}
//# sourceMappingURL=setup-app.js.map