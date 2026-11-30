import { forwardRef, Module } from '@nestjs/common';
import { JobService } from './job.service';
import { JobAgentService } from 'src/ai/job-agent.service';
import { ToolModule } from 'src/tool/tool.module';

@Module({
  // forwardRef 解决循环依赖：JobModule 依赖 ToolModule（agent 需要 tool token），
  // 而 ToolModule 也依赖 JobModule（cron_job 工具需要 JobService）
  imports: [forwardRef(() => ToolModule)],
  providers: [JobService, JobAgentService],
  exports: [JobService],
})
export class JobModule {}
