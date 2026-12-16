import { ConfigService } from '@nestjs/config';
export interface OssUploadSignature {
    host: string;
    key: string;
    url: string;
    OSSAccessKeyId: string;
    policy: string;
    Signature: string;
    expire: string;
}
export declare class OssService {
    private readonly config;
    private readonly logger;
    private readonly client;
    private readonly postClient;
    private readonly bucket;
    private readonly region;
    constructor(config: ConfigService);
    createUploadPolicy(ext?: string): OssUploadSignature;
    resolveReadableUrl(imageUrl: string): string;
    uploadBuffer(buffer: Buffer, prefix: string, filename: string): Promise<{
        url: string;
        objectKey: string;
    }>;
    getSignedUrl(objectKey: string, expires?: number): string;
    uploadFromUrl(sourceUrl: string): Promise<string>;
    private trimEnv;
    private wrapOssError;
}
