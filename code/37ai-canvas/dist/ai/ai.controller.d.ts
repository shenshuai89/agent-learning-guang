import { AiService } from './ai.service';
import { ImageDto } from './dto/image.dto';
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    getUploadSignature(ext?: string): import("./oss.service").OssUploadSignature;
    listImages(): import("./image-record.interface").ImageRecord[];
    createImage(dto: ImageDto): Promise<import("./image-record.interface").ImageRecord>;
    deleteImage(id: string): {
        ok: boolean;
    };
}
