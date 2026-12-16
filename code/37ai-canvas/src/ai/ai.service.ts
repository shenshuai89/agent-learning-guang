import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Configuration,
  GenerationResult,
  MultiModalConversation,
} from 'dashscope-sdk-official';
import { ImageDto } from './dto/image.dto';
import { ImageRecord } from './image-record.interface';
import { ImageStoreService } from './image-store.service';
import { OssService } from './oss.service';

interface QwenImageOptions {
  size?: string;
  promptExtend: boolean;
  watermark: boolean;
}

interface MultiModalConversationInternal {
  syncRequest(data: Record<string, unknown>): Promise<GenerationResult>;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: MultiModalConversation;

  constructor(
    private readonly config: ConfigService,
    private readonly ossService: OssService,
    private readonly imageStore: ImageStoreService,
  ) {
    this.client = new MultiModalConversation(
      new Configuration({
        apiKey: this.config.getOrThrow<string>('OPENAI_API_KEY'),
      }),
    );
  }

  async createImage(dto: ImageDto): Promise<ImageRecord> {
    const options: QwenImageOptions = {
      size: this.normalizeSize(dto.size),
      promptExtend: dto.promptExtend ?? true,
      watermark: dto.watermark ?? false,
    };
    const inputImageUrl = dto.imageUrl;
    const resultUrl = inputImageUrl
      ? // 有图走编辑模型
        await this.generateByEdit(
          [
            { image: this.ossService.resolveReadableUrl(inputImageUrl) }, // 换成带有签名的可读 URL，避免 DashScope 无法访问私有 OSS 文件
            { text: dto.prompt },
          ],
          options,
        )
      : // 没图走文生图模型
        await this.generateByText([{ text: dto.prompt }], options);

    const url = await this.ossService.uploadFromUrl(resultUrl);

    return this.imageStore.add({
      prompt: dto.prompt,
      url,
      inputImageUrl,
      mode: inputImageUrl ? 'edit' : 'text',
      size: options.size ?? 'auto',
    });
  }

  listImages(): ImageRecord[] {
    return this.imageStore.list();
  }

  deleteImage(id: string): void {
    this.imageStore.remove(id);
  }

  getUploadSignature(ext?: string) {
    // 生成前端直传OSS的签名
    return this.ossService.createUploadPolicy(ext);
  }

  private async generateByEdit(
    content: Array<{ text?: string; image?: string }>,
    options: QwenImageOptions,
  ): Promise<string> {
    const raw = await this.qwenCall({
      model: 'qwen-image-2.1-pro',
      messages: [{ role: 'user', content }],
      prompt_extend: options.promptExtend,
      watermark: options.watermark,
      n: 1,
      size: options.size, // 未指定时由模型自动推荐分辨率
    });

    const result = raw as GenerationResult;
    this.assertSuccess(result);

    const resultUrl = this.extractImageUrl(result);
    if (!resultUrl) {
      throw new BadRequestException(
        `No image URL in DashScope response: ${JSON.stringify(result)}`,
      );
    }

    return resultUrl;
  }

  private async generateByText(
    content: Array<{ text?: string; image?: string }>,
    options: QwenImageOptions,
  ): Promise<string> {
    const startedAt = Date.now();
    this.logger.log('text-to-image started (qwen-image-2.1-pro sync)');

    const raw = await this.qwenCall({
      model: 'qwen-image-2.1-pro',
      messages: [{ role: 'user', content }],
      prompt_extend: options.promptExtend,
      watermark: options.watermark,
      n: 1,
      size: options.size, // 未指定时由模型自动推荐分辨率
    });

    const result = raw as GenerationResult;
    this.assertSuccess(result);

    const resultUrl = this.extractImageUrl(result);
    if (!resultUrl) {
      throw new BadRequestException(
        `No image URL in DashScope response: ${JSON.stringify(result)}`,
      );
    }

    this.logger.log(`text-to-image finished in ${Date.now() - startedAt}ms`);

    return resultUrl;
  }

  /**
   * qwen-image-2.1-pro 的 size 格式为 "宽*高"（512*512 ~ 2048*2048），
   * 不传时由模型自动推荐分辨率；过滤 "1K" 等 wan 时代的旧格式取值。
   */
  private normalizeSize(size?: string): string | undefined {
    return size && /^\d+\*\d+$/.test(size) ? size : undefined;
  }

  private extractImageUrl(result: GenerationResult): string | undefined {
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

  private assertSuccess(result: GenerationResult): void {
    if (result.status_code !== 200 || result.code) {
      throw new BadRequestException(
        result.message ?? `DashScope request failed: ${result.status_code}`,
      );
    }
  }

  private qwenCall(options: {
    model: string;
    messages: Array<{
      role: 'user' | 'assistant' | 'system';
      content: Array<{ text?: string; image?: string }>;
    }>;
    [key: string]: unknown;
  }): Promise<GenerationResult> {
    const { model, messages, ...rest } = options;
    // 过滤 undefined 参数（如未指定 size），避免下发无效字段
    const parameters = Object.fromEntries(
      Object.entries(rest).filter(([, value]) => value !== undefined),
    );
    return (
      this.client as unknown as MultiModalConversationInternal
    ).syncRequest({
      model,
      input: { messages },
      parameters,
    });
  }
}
