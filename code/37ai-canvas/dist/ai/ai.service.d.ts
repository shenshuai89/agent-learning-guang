import { ConfigService } from '@nestjs/config';
import { ImageDto } from './dto/image.dto';
import { ImageRecord } from './image-record.interface';
import { ImageStoreService } from './image-store.service';
import { OssService } from './oss.service';
export declare class AiService {
    private readonly config;
    private readonly ossService;
    private readonly imageStore;
    private readonly logger;
    private readonly client;
    constructor(config: ConfigService, ossService: OssService, imageStore: ImageStoreService);
    createImage(dto: ImageDto): Promise<ImageRecord>;
    listImages(): ImageRecord[];
    deleteImage(id: string): void;
    getUploadSignature(ext?: string): import("./oss.service").OssUploadSignature;
    private generateByEdit;
    private generateByText;
    private extractImageUrl;
    private assertSuccess;
    private wanCall;
}
