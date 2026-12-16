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
var AiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const dashscope_sdk_official_1 = require("dashscope-sdk-official");
const image_store_service_1 = require("./image-store.service");
const oss_service_1 = require("./oss.service");
let AiService = AiService_1 = class AiService {
    constructor(config, ossService, imageStore) {
        this.config = config;
        this.ossService = ossService;
        this.imageStore = imageStore;
        this.logger = new common_1.Logger(AiService_1.name);
        this.client = new dashscope_sdk_official_1.MultiModalConversation(new dashscope_sdk_official_1.Configuration({
            apiKey: this.config.getOrThrow('OPENAI_API_KEY'),
        }));
    }
    async createImage(dto) {
        const options = {
            size: dto.size,
            promptExtend: dto.promptExtend ?? true,
            watermark: dto.watermark ?? false,
        };
        const inputImageUrl = dto.imageUrl;
        const resultUrl = inputImageUrl
            ?
                await this.generateByEdit([
                    { text: dto.prompt },
                    { image: this.ossService.resolveReadableUrl(inputImageUrl) },
                ], options)
            :
                await this.generateByText([{ text: dto.prompt }], options);
        const url = await this.ossService.uploadFromUrl(resultUrl);
        return this.imageStore.add({
            prompt: dto.prompt,
            url,
            inputImageUrl,
            mode: inputImageUrl ? 'edit' : 'text',
            size: options.size ?? (inputImageUrl ? '1K' : '1280*1280'),
        });
    }
    listImages() {
        return this.imageStore.list();
    }
    deleteImage(id) {
        this.imageStore.remove(id);
    }
    getUploadSignature(ext) {
        return this.ossService.createUploadPolicy(ext);
    }
    async generateByEdit(content, options) {
        const raw = await this.wanCall({
            model: 'wan2.6-image',
            messages: [{ role: 'user', content }],
            prompt_extend: options.promptExtend,
            watermark: options.watermark,
            n: 1,
            enable_interleave: false,
            size: options.size ?? '1K',
        });
        const result = raw;
        this.assertSuccess(result);
        const resultUrl = this.extractImageUrl(result);
        if (!resultUrl) {
            throw new common_1.BadRequestException(`No image URL in DashScope response: ${JSON.stringify(result)}`);
        }
        return resultUrl;
    }
    async generateByText(content, options) {
        const startedAt = Date.now();
        this.logger.log('text-to-image started (wan2.6-t2i sync)');
        const raw = await this.wanCall({
            model: 'wan2.6-t2i',
            messages: [{ role: 'user', content }],
            prompt_extend: options.promptExtend,
            watermark: options.watermark,
            n: 1,
            size: options.size ?? '1280*1280',
        });
        const result = raw;
        this.assertSuccess(result);
        const resultUrl = this.extractImageUrl(result);
        if (!resultUrl) {
            throw new common_1.BadRequestException(`No image URL in DashScope response: ${JSON.stringify(result)}`);
        }
        this.logger.log(`text-to-image finished in ${Date.now() - startedAt}ms`);
        return resultUrl;
    }
    extractImageUrl(result) {
        const content = result.output?.choices?.[0]?.message?.content;
        if (!Array.isArray(content)) {
            return undefined;
        }
        for (const item of content) {
            if (item.image) {
                return item.image;
            }
        }
        return undefined;
    }
    assertSuccess(result) {
        if (result.status_code !== 200 || result.code) {
            throw new common_1.BadRequestException(result.message ?? `DashScope request failed: ${result.status_code}`);
        }
    }
    wanCall(options) {
        const { model, messages, ...rest } = options;
        return this.client.syncRequest({
            model,
            input: { messages },
            parameters: { ...rest, stream: false },
        });
    }
};
exports.AiService = AiService;
exports.AiService = AiService = AiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        oss_service_1.OssService,
        image_store_service_1.ImageStoreService])
], AiService);
//# sourceMappingURL=ai.service.js.map