import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiModule } from './ai/ai.module';
import { SpeechModule } from './speech/speech.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [
    // 配置模块
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../.env.local'],
    }),
    AiModule,
    SpeechModule,
    // 静态文件
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
    }),
    EventEmitterModule.forRoot({
      maxListeners: 200,
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
