import { Injectable } from '@nestjs/common';
import { tool } from '@langchain/core/tools';

@Injectable()
export class TimeNowToolService {
  readonly tool;

  constructor() {
    this.tool = tool(
      async () => {
        const now = new Date();
        // toISOString() 永远返回 UTC（Z 结尾），比北京时间早 8 小时，
        // 直接把它当北京时间给大模型会导致显示的时间差 8 小时。
        // 北京是固定 UTC+8、无夏令时，所以可以用加 8 小时的方式得到北京墙上时间。
        const beijing = new Date(now.getTime() + 8 * 60 * 60 * 1000)
          .toISOString()
          .replace('Z', '+08:00');
        return {
          beijing, // 北京时间，ISO 8601 带 +08:00 时区
          iso: now.toISOString(), // UTC 时间
          timestamp: now.getTime(),
        };
      },
      {
        name: 'time_now',
        description:
          '获取当前时间。beijing 是北京时间（ISO 8601，+08:00 时区），iso 是 UTC 时间（Z 结尾，比北京时间早 8 小时），timestamp 是毫秒级 Unix 时间戳。回答“现在几点/北京时间”时使用 beijing 字段。',
      },
    );
  }
}
