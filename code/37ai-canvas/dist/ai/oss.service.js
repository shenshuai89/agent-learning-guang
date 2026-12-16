"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var OssService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OssService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ali_oss_1 = __importDefault(require("ali-oss"));
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
let OssService = OssService_1 = class OssService {
    constructor(config) {
        this.config = config;
        this.logger = new common_1.Logger(OssService_1.name);
        this.bucket = this.trimEnv('OSS_BUCKET');
        this.region = this.trimEnv('OSS_REGION');
        const accessKeyId = this.trimEnv('OSS_ACCESS_KEY_ID');
        const accessKeySecret = this.trimEnv('OSS_ACCESS_KEY_SECRET');
        this.client = new ali_oss_1.default({
            region: this.region,
            accessKeyId,
            accessKeySecret,
            authorizationV4: true,
            bucket: this.bucket,
        });
        this.postClient = new ali_oss_1.default({
            region: this.region,
            accessKeyId,
            accessKeySecret,
            bucket: this.bucket,
        });
    }
    createUploadPolicy(ext = '.jpg') {
        const prefix = this.config.get('OSS_UPLOAD_PREFIX', 'ai-canvas/uploads');
        const normalizedExt = ext.startsWith('.') ? ext : `.${ext}`;
        const key = `${prefix}/${Date.now()}-${(0, node_crypto_1.randomUUID)()}${normalizedExt}`;
        const expire = new Date();
        expire.setHours(expire.getHours() + 1);
        const policy = {
            expiration: expire.toISOString(),
            conditions: [
                ['content-length-range', 0, 1048576000],
                ['eq', '$key', key],
            ],
        };
        try {
            const signature = this.postClient.calculatePostSignature(policy);
            const host = `https://${this.bucket}.${this.region}.aliyuncs.com`;
            return {
                host,
                key,
                url: `${host}/${key}`,
                OSSAccessKeyId: signature.OSSAccessKeyId,
                policy: signature.policy,
                Signature: signature.Signature,
                expire: expire.toISOString(),
            };
        }
        catch (error) {
            throw this.wrapOssError(error, 'create upload signature');
        }
    }
    resolveReadableUrl(imageUrl) {
        const host = `${this.bucket}.${this.region}.aliyuncs.com`;
        if (!imageUrl.includes(host)) {
            return imageUrl;
        }
        const objectKey = decodeURIComponent(new URL(imageUrl).pathname.slice(1));
        return this.getSignedUrl(objectKey);
    }
    async uploadBuffer(buffer, prefix, filename) {
        const ext = (0, node_path_1.extname)(filename) || '.png';
        const objectKey = `${prefix}/${Date.now()}-${(0, node_crypto_1.randomUUID)()}${ext}`;
        try {
            const result = await this.client.put(objectKey, buffer);
            return { url: result.url, objectKey };
        }
        catch (error) {
            throw this.wrapOssError(error, 'upload to OSS');
        }
    }
    getSignedUrl(objectKey, expires = 3600) {
        return this.client.signatureUrl(objectKey, { expires });
    }
    async uploadFromUrl(sourceUrl) {
        const response = await fetch(sourceUrl);
        if (!response.ok) {
            throw new common_1.InternalServerErrorException(`Failed to fetch generated image: ${response.status}`);
        }
        const prefix = this.config.get('OSS_PREFIX', 'ai-canvas/edited');
        const buffer = Buffer.from(await response.arrayBuffer());
        const { url } = await this.uploadBuffer(buffer, prefix, 'result.png');
        return url;
    }
    trimEnv(key) {
        return this.config.getOrThrow(key).trim();
    }
    wrapOssError(error, action) {
        const ossError = error;
        this.logger.error(`OSS ${action} failed: ${ossError.code ?? 'UnknownError'} - ${ossError.message ?? error}`);
        if (ossError.code === 'InvalidAccessKeyId') {
            return new common_1.InternalServerErrorException('OSS AccessKeyId 无效，请检查 .env 中的 OSS_ACCESS_KEY_ID 是否为当前阿里云账号下有效的 RAM 密钥');
        }
        if (ossError.code === 'SignatureDoesNotMatch') {
            return new common_1.InternalServerErrorException('OSS AccessKeySecret 不正确，请检查 .env 中的 OSS_ACCESS_KEY_SECRET');
        }
        if (ossError.code === 'NoSuchBucket') {
            return new common_1.InternalServerErrorException('OSS Bucket 不存在，请检查 OSS_BUCKET 和 OSS_REGION 是否匹配');
        }
        return new common_1.InternalServerErrorException(`OSS ${action} failed: ${ossError.message ?? 'unknown error'}`);
    }
};
exports.OssService = OssService;
exports.OssService = OssService = OssService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], OssService);
//# sourceMappingURL=oss.service.js.map